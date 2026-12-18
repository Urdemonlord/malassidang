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

export function createSidangServer({ apiKey, model, fetchImpl = fetch }) {
  const limiter = createRateLimiter();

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

    if (req.method !== 'POST' || url.pathname !== '/chat') {
      sendJson(res, 404, { error: 'Rute tidak ditemukan.' }, origin);
      return;
    }

    // Behind nginx the real client IP arrives in X-Forwarded-For.
    const forwarded = req.headers['x-forwarded-for'];
    const ip =
      (typeof forwarded === 'string' && forwarded.split(',')[0].trim()) ||
      req.socket.remoteAddress ||
      'unknown';

    if (!limiter.allow(ip)) {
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
