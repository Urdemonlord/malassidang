// SidangAI free-mode engine. Node stdlib only, no external dependencies.
// Public route (nginx): https://api.meowlabs.id/sidang/chat -> POST /chat here.
// Upstream: 9Router on the same host. The server key never leaves this process.

import { createServer } from 'node:http';
import { createHash, randomUUID } from 'node:crypto';
import { pathToFileURL } from 'node:url';

export const MAX_MESSAGES = 40;
export const MAX_TOTAL_CHARS = 24000;
export const RATE_LIMIT_PER_HOUR = 40;
export const ALLOWED_ORIGINS = new Set([
  'https://sidangah.meowlabs.id',
  'http://localhost:3000',
]);
const ROLES = new Set(['system', 'user', 'assistant']);
const UPSTREAM_URL = 'http://127.0.0.1:20129/v1/chat/completions';
const STT_UPSTREAM_URL = 'http://127.0.0.1:20129/v1/audio/transcriptions';
export const STT_MODEL = 'groq/whisper-large-v3-turbo';
const UPSTREAM_TIMEOUT_MS = 90000;
const MAX_BODY_BYTES = 256 * 1024;
export const MAX_TTS_CHARS = 1000;
const TTS_CHUNK_CHARS = 180;
const TTS_TIMEOUT_MS = 30000;
const TTS_CACHE_MAX = 50;
const TTS_CACHE_MAX_BYTES = 16 * 1024 * 1024;
// Hasil Edge stabil, boleh lama. Fallback Google hanya sebentar,
// agar Edge dicoba lagi dan tidak terkunci di suara cadangan.
const TTS_CACHE_TTL_MS = { edge: 3600000, google: 300000 };
export const MAX_STT_AUDIO_BYTES = 8 * 1024 * 1024;
// Base64 membengkak sepertiga, tambah ruang untuk JSON pembungkus.
const MAX_STT_BODY_BYTES = Math.ceil(MAX_STT_AUDIO_BYTES * 1.4) + 4096;
const STT_TIMEOUT_MS = 60000;
const STT_MIME_TYPES = new Map([
  ['audio/webm', 'webm'],
  ['audio/mp4', 'mp4'],
  ['audio/mpeg', 'mp3'],
  ['audio/wav', 'wav'],
  ['audio/x-wav', 'wav'],
  ['audio/ogg', 'ogg'],
]);

/**
 * Pure validation of the request payload.
 * Returns { ok: true, messages } or { ok: false, error } with an
 * Indonesian message safe to show to the user.
 */
export function validateMessages(body) {
  if (!body || typeof body !== 'object' || !Array.isArray(body.messages)) {
    return { ok: false, error: 'Format permintaan tidak valid.' };
  }
  const { messages } = body;
  if (messages.length === 0) {
    return { ok: false, error: 'Pesan kosong. Tulis pertanyaan atau jawaban dulu.' };
  }
  if (messages.length > MAX_MESSAGES) {
    return {
      ok: false,
      error: `Sesi terlalu panjang untuk mode gratis. Maksimal ${MAX_MESSAGES} pesan per permintaan.`,
    };
  }
  let totalChars = 0;
  for (const message of messages) {
    if (!message || typeof message !== 'object') {
      return { ok: false, error: 'Format pesan tidak valid.' };
    }
    if (!ROLES.has(message.role)) {
      return { ok: false, error: 'Peran pesan tidak dikenal.' };
    }
    if (typeof message.content !== 'string' || message.content.trim() === '') {
      return { ok: false, error: 'Isi pesan tidak boleh kosong.' };
    }
    totalChars += message.content.length;
  }
  if (totalChars > MAX_TOTAL_CHARS) {
    return {
      ok: false,
      error: `Teks terlalu panjang untuk mode gratis. Maksimal ${MAX_TOTAL_CHARS} karakter per permintaan. Persingkat abstrak atau dokumen, atau pakai API key sendiri.`,
    };
  }
  return {
    ok: true,
    messages: messages.map((m) => ({ role: m.role, content: m.content })),
  };
}

/**
 * Fixed-window per-IP rate limiter. Pure enough to unit test with a
 * fake clock.
 */
export function createRateLimiter(limit = RATE_LIMIT_PER_HOUR, windowMs = 3600000) {
  const hits = new Map();
  return {
    allow(ip, now = Date.now()) {
      const entry = hits.get(ip);
      if (!entry || now - entry.start >= windowMs) {
        hits.set(ip, { start: now, count: 1 });
        return true;
      }
      if (entry.count >= limit) return false;
      entry.count += 1;
      return true;
    },
  };
}

/**
 * Pure validation for POST /tts. Returns { ok: true, text, gender }
 * or an Indonesian error safe to show to the user. Gender menentukan
 * suara penguji: laki-laki suara laki-laki, perempuan suara
 * perempuan. Tanpa gender, bawaan perempuan seperti mesin lama.
 */
export function validateTts(body) {
  if (!body || typeof body !== 'object' || typeof body.text !== 'string') {
    return { ok: false, error: 'Format permintaan suara tidak valid.' };
  }
  const text = body.text.replace(/\s+/g, ' ').trim();
  if (!text) return { ok: false, error: 'Teks suara kosong.' };
  if (text.length > MAX_TTS_CHARS) {
    return {
      ok: false,
      error: `Teks terlalu panjang untuk dibuatkan suara. Maksimal ${MAX_TTS_CHARS} karakter.`,
    };
  }
  const gender = body.gender === undefined ? 'female' : body.gender;
  if (gender !== 'male' && gender !== 'female') {
    return { ok: false, error: 'Gender suara tidak dikenal.' };
  }
  return { ok: true, text, gender };
}

/**
 * Pure validation for POST /stt. Frontend mengirim rekaman
 * MediaRecorder sebagai base64 JSON: webm/opus di Android, mp4 di
 * Safari. Batas 8 MB cukup untuk jawaban lisan beberapa menit opus.
 * Audio dan transkrip tidak pernah dicatat di log.
 */
export function validateStt(body) {
  if (!body || typeof body !== 'object' || typeof body.audio !== 'string') {
    return { ok: false, error: 'Format rekaman tidak valid.' };
  }
  const mimeType = typeof body.mimeType === 'string'
    ? body.mimeType.split(';')[0].trim().toLowerCase()
    : '';
  const extension = STT_MIME_TYPES.get(mimeType);
  if (!extension) {
    return { ok: false, error: 'Format rekaman tidak didukung. Jawab dengan teks, atau coba browser lain.' };
  }
  const base64 = body.audio.replace(/\s/g, '');
  if (!base64 || !/^[A-Za-z0-9+/]+={0,2}$/.test(base64) || base64.length % 4 !== 0) {
    return { ok: false, error: 'Rekaman rusak. Coba bicara lagi, atau jawab dengan teks.' };
  }
  const audio = Buffer.from(base64, 'base64');
  if (audio.length === 0) {
    return { ok: false, error: 'Rekaman kosong. Coba bicara lagi, atau jawab dengan teks.' };
  }
  if (audio.length > MAX_STT_AUDIO_BYTES) {
    return { ok: false, error: 'Rekaman terlalu panjang. Jawab lebih singkat, atau jawab dengan teks.' };
  }
  return { ok: true, audio, mimeType, extension };
}

/**
 * Split text into chunks the upstream TTS accepts (it rejects long
 * input). Sentence first, then comma, then word boundary. Never cuts
 * a word in half unless a single word exceeds the limit.
 */
export function splitTtsChunks(text, maxLength = TTS_CHUNK_CHARS) {
  const clean = text.replace(/\s+/g, ' ').trim();
  if (!clean) return [];
  const sentences = clean.match(/[^.!?…]+[.!?…]+["'”’)\]]*\s*|[^.!?…]+$/g) ?? [clean];
  const chunks = [];
  let current = '';
  const push = () => { if (current) { chunks.push(current); current = ''; } };
  for (const raw of sentences) {
    let rest = raw.trim();
    while (rest.length > maxLength) {
      let cut = rest.lastIndexOf(', ', maxLength);
      if (cut < maxLength * 0.4) cut = rest.lastIndexOf(' ', maxLength);
      if (cut <= 0) cut = maxLength;
      push();
      chunks.push(rest.slice(0, cut + 1).trim());
      rest = rest.slice(cut + 1).trim();
    }
    if (!rest) continue;
    if (current && current.length + 1 + rest.length > maxLength) push();
    current = current ? `${current} ${rest}` : rest;
  }
  push();
  return chunks.filter(Boolean);
}

/**
 * Suara Edge TTS per gender persona. Ardi laki-laki, Gadis
 * perempuan. Google TTS hanya punya satu suara perempuan dan
 * terdengar sangat Google, jadi Edge mesin utama dan Google
 * cadangan bila Edge gagal.
 */
export function edgeVoiceForGender(gender) {
  return gender === 'male' ? 'id-ID-ArdiNeural' : 'id-ID-GadisNeural';
}

// Token client publik Microsoft Edge readaloud, sama di semua
// implementasi open source (edge-tts dan kawan-kawan), bukan
// rahasia dan bukan kredensial Arya. Tetap tidak ditulis di repo
// agar pemindai secret tidak gagal: isi lewat env saat deploy,
// contohnya dari dokumentasi edge-tts. Kosong berarti Edge
// dilewati dan suara jatuh ke fallback Google.
function edgeTrustedClientToken() {
  return process.env.EDGE_TRUSTED_CLIENT_TOKEN || '';
}
const EDGE_GEC_VERSION = '1-130.0.2849.68';
const EDGE_TIMEOUT_MS = 15000;

/**
 * Token DRM Sec-MS-GEC yang sekarang diwajibkan Edge TTS: SHA-256
 * dari ticks Windows yang dibulatkan ke 5 menit digabung trusted
 * client token. Algoritma yang sama dipakai edge-tts.
 */
export function generateSecMsGec(nowMs = Date.now(), token = edgeTrustedClientToken()) {
  let ticks = Math.floor(nowMs / 1000) + 11644473600;
  ticks -= ticks % 300;
  ticks *= 10000000;
  return createHash('sha256')
    .update(`${ticks}${token}`, 'ascii')
    .digest('hex')
    .toUpperCase();
}

function escapeXml(text) {
  return text
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

export function buildEdgeSsml(text, gender) {
  return (
    "<speak version='1.0' xmlns='http://www.w3.org/2001/10/synthesis' xml:lang='id-ID'>" +
    `<voice name='${edgeVoiceForGender(gender)}'>` +
    `<prosody pitch='+0Hz' rate='+0%' volume='+0%'>${escapeXml(text)}</prosody>` +
    '</voice></speak>'
  );
}

/**
 * Edge TTS lewat WebSocket bawaan Node, tanpa dependensi baru.
 * Protokol readaloud: kirim speech.config lalu SSML, terima frame
 * biner Path:audio berisi MP3, selesai di Path:turn.end.
 * BELUM TERBUKTI dari sandbox: proxy sandbox merusak upgrade
 * WebSocket ke speech.platform.bing.com. Bukti baru ada setelah
 * deploy VPS. Kegagalan apa pun jatuh ke Google di synthesizeTts.
 */
export function synthesizeEdgeTts(text, gender, WebSocketImpl = globalThis.WebSocket, token = edgeTrustedClientToken()) {
  return new Promise((resolve, reject) => {
    if (!token) {
      reject(new Error('edge-token-not-configured'));
      return;
    }
    if (typeof WebSocketImpl !== 'function') {
      reject(new Error('edge-websocket-unavailable'));
      return;
    }
    const connectionId = randomUUID().replace(/-/g, '');
    const url =
      'wss://speech.platform.bing.com/consumer/speech/synthesize/readaloud/edge/v1' +
      `?TrustedClientToken=${token}` +
      `&Sec-MS-GEC=${generateSecMsGec(Date.now(), token)}` +
      `&Sec-MS-GEC-Version=${EDGE_GEC_VERSION}` +
      `&ConnectionId=${connectionId}`;
    let ws;
    try {
      ws = new WebSocketImpl(url);
    } catch (error) {
      reject(error);
      return;
    }
    ws.binaryType = 'arraybuffer';
    const parts = [];
    let settled = false;
    const finish = (fn, value) => {
      if (settled) return;
      settled = true;
      clearTimeout(timeoutId);
      try { ws.close(); } catch { /* sudah tertutup */ }
      fn(value);
    };
    const timeoutId = setTimeout(
      () => finish(reject, new Error('edge-timeout')),
      EDGE_TIMEOUT_MS
    );
    ws.addEventListener('open', () => {
      const timestamp = new Date().toISOString();
      ws.send(
        `X-Timestamp:${timestamp}\r\nContent-Type:application/json; charset=utf-8\r\nPath:speech.config\r\n\r\n` +
          JSON.stringify({
            context: {
              synthesis: {
                audio: {
                  metadataoptions: { sentenceBoundaryEnabled: false, wordBoundaryEnabled: false },
                  outputFormat: 'audio-24khz-48kbitrate-mono-mp3',
                },
              },
            },
          })
      );
      ws.send(
        `X-RequestId:${connectionId}\r\nContent-Type:application/ssml+xml\r\n` +
          `X-Timestamp:${timestamp}Z\r\nPath:ssml\r\n\r\n${buildEdgeSsml(text, gender)}`
      );
    });
    ws.addEventListener('message', (event) => {
      if (typeof event.data === 'string') {
        if (event.data.includes('Path:turn.end')) {
          if (parts.length === 0) finish(reject, new Error('edge-empty'));
          else finish(resolve, Buffer.concat(parts));
        }
        return;
      }
      const buf = Buffer.from(event.data);
      if (buf.length < 2) return;
      const headerLength = buf.readUInt16BE(0);
      const header = buf.subarray(2, 2 + headerLength).toString('utf8');
      if (header.includes('Path:audio')) {
        parts.push(buf.subarray(2 + headerLength));
      }
    });
    ws.addEventListener('error', () => finish(reject, new Error('edge-websocket-error')));
    ws.addEventListener('close', () => {
      // Tutup sebelum Path:turn.end berarti MP3 terpotong, walau
      // sebagian frame audio sudah datang. Jangan resolve sukses,
      // jangan masuk cache. Jatuh ke fallback Google.
      finish(reject, new Error(parts.length > 0 ? 'edge-closed-truncated' : 'edge-closed-empty'));
    });
  });
}

/**
 * Cadangan Google Translate TTS, chunked. Satu suara perempuan.
 * Untuk persona laki-laki frontend menurunkan pitch pemutaran
 * bila header X-Tts-Engine bilang google.
 */
export async function synthesizeGoogleTts(text, fetchImpl = fetch) {
  const parts = [];
  for (const chunk of splitTtsChunks(text)) {
    const url =
      'https://translate.google.com/translate_tts?ie=UTF-8&client=tw-ob&tl=id&q=' +
      encodeURIComponent(chunk);
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), TTS_TIMEOUT_MS);
    try {
      const upstream = await fetchImpl(url, {
        headers: { 'User-Agent': 'Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36' },
        signal: controller.signal,
      });
      if (!upstream.ok) throw new Error(`tts-upstream-${upstream.status}`);
      const buf = Buffer.from(await upstream.arrayBuffer());
      // MP3 frame sync or ID3 tag. Anything else is an error page.
      const isMp3 = buf.length > 100 &&
        (buf.subarray(0, 3).toString('latin1') === 'ID3' ||
          (buf[0] === 0xff && (buf[1] & 0xe0) === 0xe0));
      if (!isMp3) throw new Error('tts-not-mp3');
      parts.push(buf);
    } finally {
      clearTimeout(timeoutId);
    }
  }
  if (parts.length === 0) throw new Error('tts-empty');
  return Buffer.concat(parts);
}

/**
 * Sintesis suara penguji sesuai gender. Edge dulu, Google bila
 * Edge gagal. Mengembalikan { audio, engine } agar frontend tahu
 * perlu menurunkan pitch atau tidak.
 */
export async function synthesizeTts(text, gender = 'female', deps = {}) {
  const edgeImpl = deps.edgeImpl ?? ((t, g) => synthesizeEdgeTts(t, g, deps.WebSocketImpl));
  const fetchImpl = deps.fetchImpl ?? fetch;
  try {
    const audio = await edgeImpl(text, gender);
    if (!audio || audio.length === 0) throw new Error('edge-empty');
    return { audio, engine: 'edge' };
  } catch {
    const audio = await synthesizeGoogleTts(text, fetchImpl);
    return { audio, engine: 'google' };
  }
}

/**
 * Transkrip rekaman jawaban lewat 9Router STT, model Whisper
 * Groq, bahasa Indonesia. Terbukti jalan dari VPS dengan key
 * sidang yang sama dengan chat. Audio dan transkrip tidak
 * disimpan dan tidak dicatat.
 */
export async function transcribeStt(validated, apiKey, fetchImpl = fetch) {
  const form = new FormData();
  form.append(
    'file',
    new Blob([validated.audio], { type: validated.mimeType }),
    `jawaban.${validated.extension}`
  );
  form.append('model', STT_MODEL);
  form.append('language', 'id');
  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), STT_TIMEOUT_MS);
  try {
    const upstream = await fetchImpl(STT_UPSTREAM_URL, {
      method: 'POST',
      headers: { Authorization: `Bearer ${apiKey}` },
      body: form,
      signal: controller.signal,
    });
    const data = await upstream.json().catch(() => null);
    if (!upstream.ok || typeof data?.text !== 'string') {
      throw new Error(`stt-upstream-${upstream.status}`);
    }
    return data.text.trim();
  } finally {
    clearTimeout(timeoutId);
  }
}

/**
 * Cache TTS berbatas: TTL per engine, batas entri, batas total
 * byte. Fallback Google TTL pendek agar Edge dicoba lagi, hasil
 * Edge TTL panjang. Entri kedaluwarsa dibuang saat dibaca.
 */
export function createTtsCache({
  maxEntries = TTS_CACHE_MAX,
  maxBytes = TTS_CACHE_MAX_BYTES,
  ttlMs = TTS_CACHE_TTL_MS,
  now = Date.now,
} = {}) {
  const entries = new Map();
  let totalBytes = 0;
  const drop = (key) => {
    const entry = entries.get(key);
    if (!entry) return;
    totalBytes -= entry.result.audio.length;
    entries.delete(key);
  };
  return {
    get(key) {
      const entry = entries.get(key);
      if (!entry) return undefined;
      if (now() - entry.storedAt >= (ttlMs[entry.result.engine] ?? ttlMs.google)) {
        drop(key);
        return undefined;
      }
      // Segarkan urutan LRU.
      entries.delete(key);
      entries.set(key, entry);
      return entry.result;
    },
    set(key, result) {
      drop(key);
      if (result.audio.length > maxBytes) return;
      entries.set(key, { result, storedAt: now() });
      totalBytes += result.audio.length;
      while (entries.size > maxEntries || totalBytes > maxBytes) {
        drop(entries.keys().next().value);
      }
    },
    get size() { return entries.size; },
    get bytes() { return totalBytes; },
  };
}

function corsHeaders(origin) {
  if (!origin || !ALLOWED_ORIGINS.has(origin)) return {};
  return {
    'Access-Control-Allow-Origin': origin,
    'Access-Control-Allow-Methods': 'POST, GET, OPTIONS',
    'Access-Control-Allow-Headers': 'Content-Type',
    // Frontend perlu tahu mesin suara untuk pitch persona laki-laki.
    'Access-Control-Expose-Headers': 'X-Tts-Engine',
    Vary: 'Origin',
  };
}

function sendJson(res, status, payload, origin) {
  res.writeHead(status, {
    'Content-Type': 'application/json; charset=utf-8',
    ...corsHeaders(origin),
  });
  res.end(JSON.stringify(payload));
}

function readBody(req, maxBytes = MAX_BODY_BYTES) {
  return new Promise((resolve, reject) => {
    const chunks = [];
    let size = 0;
    req.on('data', (chunk) => {
      size += chunk.length;
      if (size > maxBytes) {
        reject(new Error('body-too-large'));
        req.destroy();
        return;
      }
      chunks.push(chunk);
    });
    req.on('end', () => resolve(Buffer.concat(chunks).toString('utf8')));
    req.on('error', reject);
  });
}

export function createSidangServer({ apiKey, model, fetchImpl = fetch, ttsImpl = synthesizeTts, sttImpl = null }) {
  const limiter = createRateLimiter();
  // Same limit as chat, separate bucket so voice does not eat chat quota.
  const ttsLimiter = createRateLimiter();
  const sttLimiter = createRateLimiter();
  const ttsCache = createTtsCache();
  const transcribe = sttImpl ?? ((validated) => transcribeStt(validated, apiKey, fetchImpl));

  return createServer(async (req, res) => {
    const origin = req.headers.origin;
    const url = new URL(req.url || '/', 'http://127.0.0.1');

    if (req.method === 'OPTIONS') {
      res.writeHead(204, corsHeaders(origin));
      res.end();
      return;
    }

    if (req.method === 'GET' && url.pathname === '/health') {
      sendJson(res, 200, { ok: true }, origin);
      return;
    }

    if (req.method !== 'POST' || (url.pathname !== '/chat' && url.pathname !== '/tts' && url.pathname !== '/stt')) {
      sendJson(res, 404, { error: 'Rute tidak ditemukan.' }, origin);
      return;
    }

    // Behind nginx the real client IP arrives in X-Forwarded-For.
    const forwarded = req.headers['x-forwarded-for'];
    const ip =
      (typeof forwarded === 'string' && forwarded.split(',')[0].trim()) ||
      req.socket.remoteAddress ||
      'unknown';

    const activeLimiter = url.pathname === '/tts' ? ttsLimiter : url.pathname === '/stt' ? sttLimiter : limiter;
    if (!activeLimiter.allow(ip)) {
      sendJson(
        res,
        429,
        {
          error:
            'Batas mode gratis tercapai untuk jam ini. Tunggu sebentar, atau pakai API key OpenRouter kamu sendiri.',
        },
        origin
      );
      return;
    }

    let body;
    try {
      body = JSON.parse(await readBody(req, url.pathname === '/stt' ? MAX_STT_BODY_BYTES : MAX_BODY_BYTES));
    } catch {
      sendJson(res, 400, { error: 'Format permintaan tidak valid.' }, origin);
      return;
    }

    if (url.pathname === '/tts') {
      const validatedTts = validateTts(body);
      if (!validatedTts.ok) {
        sendJson(res, 400, { error: validatedTts.error }, origin);
        return;
      }
      try {
        const cacheKey = `${validatedTts.gender}:${validatedTts.text}`;
        let result = ttsCache.get(cacheKey);
        if (!result) {
          result = await ttsImpl(validatedTts.text, validatedTts.gender);
          ttsCache.set(cacheKey, result);
        }
        res.writeHead(200, {
          'Content-Type': 'audio/mpeg',
          'Content-Length': result.audio.length,
          'Cache-Control': 'private, max-age=3600',
          'X-Tts-Engine': result.engine,
          ...corsHeaders(origin),
        });
        res.end(result.audio);
      } catch {
        sendJson(
          res,
          502,
          { error: 'Suara penguji gagal dibuat. Baca pertanyaan di kartu, atau coba lagi.' },
          origin
        );
      }
      return;
    }

    if (url.pathname === '/stt') {
      const validatedStt = validateStt(body);
      if (!validatedStt.ok) {
        sendJson(res, 400, { error: validatedStt.error }, origin);
        return;
      }
      try {
        const text = await transcribe(validatedStt);
        if (!text) {
          sendJson(
            res,
            422,
            { error: 'Suara tidak terdengar jelas. Dekatkan HP, bicara lebih keras, atau jawab dengan teks.' },
            origin
          );
          return;
        }
        sendJson(res, 200, { text }, origin);
      } catch (error) {
        const timedOut = error && error.name === 'AbortError';
        sendJson(
          res,
          timedOut ? 504 : 502,
          {
            error: timedOut
              ? 'Transkrip terlalu lama. Coba lagi, atau jawab dengan teks.'
              : 'Transkrip jawaban gagal. Coba lagi, atau jawab dengan teks.',
          },
          origin
        );
      }
      return;
    }

    const validated = validateMessages(body);
    if (!validated.ok) {
      sendJson(res, 400, { error: validated.error }, origin);
      return;
    }

    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), UPSTREAM_TIMEOUT_MS);
    try {
      const upstream = await fetchImpl(UPSTREAM_URL, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${apiKey}`,
        },
        body: JSON.stringify({
          model,
          messages: validated.messages,
          max_tokens: 900,
        }),
        signal: controller.signal,
      });
      const data = await upstream.json().catch(() => null);
      const content = data?.choices?.[0]?.message?.content;
      if (!upstream.ok || typeof content !== 'string' || content.trim() === '') {
        sendJson(
          res,
          502,
          { error: 'Mesin AI sedang tidak bisa menjawab. Coba lagi sebentar lagi.' },
          origin
        );
        return;
      }
      sendJson(res, 200, { content }, origin);
    } catch (error) {
      const timedOut = error && error.name === 'AbortError';
      sendJson(
        res,
        timedOut ? 504 : 502,
        {
          error: timedOut
            ? 'Mesin AI terlalu lama menjawab. Coba lagi.'
            : 'Mesin AI sedang tidak bisa dihubungi. Coba lagi sebentar lagi.',
        },
        origin
      );
    } finally {
      clearTimeout(timeoutId);
    }
  });
}

function main() {
  const apiKey = process.env.NINEROUTER_KEY;
  if (!apiKey) {
    console.error('NINEROUTER_KEY wajib diisi. Server tidak dijalankan.');
    process.exit(1);
  }
  const model = process.env.SIDANG_MODEL || 'oc/deepseek-v4.1-flash-free';
  const port = Number(process.env.PORT || 3140);
  if (!Number.isInteger(port) || port < 1 || port > 65535) {
    console.error('PORT tidak valid. Server tidak dijalankan.');
    process.exit(1);
  }
  const server = createSidangServer({ apiKey, model });
  server.listen(port, '127.0.0.1', () => {
    console.log(`sidang server listening on 127.0.0.1:${port} model=${model}`);
  });
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  main();
}
