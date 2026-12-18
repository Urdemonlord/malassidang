// SidangAI free-mode engine. Node stdlib only, no external dependencies.
// Public route (nginx): https://api.meowlabs.id/sidang/chat -> POST /chat here.
// Upstream: 9Router on the same host. The server key never leaves this process.

import { createServer } from 'node:http';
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
const UPSTREAM_TIMEOUT_MS = 90000;
const MAX_BODY_BYTES = 256 * 1024;
export const MAX_TTS_CHARS = 1000;
const TTS_CHUNK_CHARS = 180;
const TTS_TIMEOUT_MS = 30000;
const TTS_CACHE_MAX = 50;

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
 * Pure validation for POST /tts. Returns { ok: true, text } or an
 * Indonesian error safe to show to the user.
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
  return { ok: true, text };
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
 * Synthesize Indonesian MP3. Engine: Google Translate TTS endpoint,
 * chunked. Proven to return playable MP3 from this host with zero
 * install. It is an unofficial endpoint, so failures surface as a
 * clean 502 and the browser falls back to speechSynthesis.
 * MP3 frames from the same encoder concatenate into one stream.
 */
export async function synthesizeTts(text, fetchImpl = fetch) {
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

function corsHeaders(origin) {
  if (!origin || !ALLOWED_ORIGINS.has(origin)) return {};
  return {
    'Access-Control-Allow-Origin': origin,
    'Access-Control-Allow-Methods': 'POST, GET, OPTIONS',
    'Access-Control-Allow-Headers': 'Content-Type',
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

function readBody(req) {
  return new Promise((resolve, reject) => {
    const chunks = [];
    let size = 0;
    req.on('data', (chunk) => {
      size += chunk.length;
      if (size > MAX_BODY_BYTES) {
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

export function createSidangServer({ apiKey, model, fetchImpl = fetch, ttsImpl = synthesizeTts }) {
  const limiter = createRateLimiter();
  // Same limit as chat, separate bucket so voice does not eat chat quota.
  const ttsLimiter = createRateLimiter();
  const ttsCache = new Map();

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

    if (req.method !== 'POST' || (url.pathname !== '/chat' && url.pathname !== '/tts')) {
      sendJson(res, 404, { error: 'Rute tidak ditemukan.' }, origin);
      return;
    }

    // Behind nginx the real client IP arrives in X-Forwarded-For.
    const forwarded = req.headers['x-forwarded-for'];
    const ip =
      (typeof forwarded === 'string' && forwarded.split(',')[0].trim()) ||
      req.socket.remoteAddress ||
      'unknown';

    const activeLimiter = url.pathname === '/tts' ? ttsLimiter : limiter;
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
      body = JSON.parse(await readBody(req));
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
        let audio = ttsCache.get(validatedTts.text);
        if (!audio) {
          audio = await ttsImpl(validatedTts.text);
          if (ttsCache.size >= TTS_CACHE_MAX) {
            ttsCache.delete(ttsCache.keys().next().value);
          }
          ttsCache.set(validatedTts.text, audio);
        }
        res.writeHead(200, {
          'Content-Type': 'audio/mpeg',
          'Content-Length': audio.length,
          'Cache-Control': 'private, max-age=3600',
          ...corsHeaders(origin),
        });
        res.end(audio);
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
