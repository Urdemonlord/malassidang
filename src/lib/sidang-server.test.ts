import { describe, expect, it } from 'vitest';
import { validateMessages, createRateLimiter, MAX_MESSAGES, MAX_TOTAL_CHARS, validateTts, splitTtsChunks, MAX_TTS_CHARS } from '../../server/server.mjs';

describe('validateMessages', () => {
  it('menerima pesan valid', () => {
    const result = validateMessages({
      messages: [
        { role: 'system', content: 'Kamu dosen penguji.' },
        { role: 'user', content: 'Judul saya tentang X.' },
      ],
    });
    expect(result.ok).toBe(true);
    expect(result.messages).toHaveLength(2);
  });

  it('menolak payload bukan objek messages', () => {
    expect(validateMessages(null).ok).toBe(false);
    expect(validateMessages({}).ok).toBe(false);
    expect(validateMessages({ messages: 'halo' }).ok).toBe(false);
    expect(validateMessages({ messages: [] }).ok).toBe(false);
  });

  it('menolak role di luar daftar', () => {
    const result = validateMessages({ messages: [{ role: 'tool', content: 'x' }] });
    expect(result.ok).toBe(false);
  });

  it('menolak isi kosong atau bukan string', () => {
    expect(validateMessages({ messages: [{ role: 'user', content: '  ' }] }).ok).toBe(false);
    expect(validateMessages({ messages: [{ role: 'user', content: 42 }] }).ok).toBe(false);
  });

  it(`menolak lebih dari ${MAX_MESSAGES} pesan`, () => {
    const messages = Array.from({ length: MAX_MESSAGES + 1 }, () => ({
      role: 'user',
      content: 'halo',
    }));
    expect(validateMessages({ messages }).ok).toBe(false);
  });

  it(`menolak total lebih dari ${MAX_TOTAL_CHARS} karakter`, () => {
    const messages = [{ role: 'user', content: 'a'.repeat(MAX_TOTAL_CHARS + 1) }];
    expect(validateMessages({ messages }).ok).toBe(false);
  });

  it('membuang field ekstra dari pesan', () => {
    const result = validateMessages({
      messages: [{ role: 'user', content: 'halo', admin: true }],
    });
    expect(result.ok).toBe(true);
    expect(result.messages[0]).toEqual({ role: 'user', content: 'halo' });
  });
});

describe('createRateLimiter', () => {
  it('mengizinkan sampai batas lalu menolak, per IP', () => {
    const limiter = createRateLimiter(3, 3600000);
    const now = 1000000;
    expect(limiter.allow('1.2.3.4', now)).toBe(true);
    expect(limiter.allow('1.2.3.4', now)).toBe(true);
    expect(limiter.allow('1.2.3.4', now)).toBe(true);
    expect(limiter.allow('1.2.3.4', now)).toBe(false);
    expect(limiter.allow('5.6.7.8', now)).toBe(true);
  });

  it('reset setelah jendela lewat', () => {
    const limiter = createRateLimiter(1, 3600000);
    expect(limiter.allow('1.2.3.4', 0)).toBe(true);
    expect(limiter.allow('1.2.3.4', 1000)).toBe(false);
    expect(limiter.allow('1.2.3.4', 3600000)).toBe(true);
  });
});

describe('validateTts dan splitTtsChunks', () => {
  it('menerima teks valid dan merapikan spasi', () => {
    expect(validateTts({ text: '  Halo   penguji. ' })).toEqual({ ok: true, text: 'Halo penguji.' });
  });
  it('menolak kosong, bukan string, dan di atas batas', () => {
    expect(validateTts({ text: ' ' }).ok).toBe(false);
    expect(validateTts({ text: 42 }).ok).toBe(false);
    expect(validateTts({ text: 'a'.repeat(MAX_TTS_CHARS + 1) }).ok).toBe(false);
    expect(validateTts(null).ok).toBe(false);
  });
  it('memecah di bawah batas upstream tanpa memotong kata', () => {
    const text = `Jelaskan metode Anda. ${'Bagaimana Anda menjamin validitas data dan reliabilitas instrumen penelitian ini, '.repeat(8)}Jawab singkat.`;
    const chunks = splitTtsChunks(text);
    expect(chunks.length).toBeGreaterThan(1);
    for (const chunk of chunks) expect(chunk.length).toBeLessThanOrEqual(181);
    expect(chunks.join(' ')).toContain('Jawab singkat.');
  });
  it('teks pendek satu potongan, kosong tidak ada potongan', () => {
    expect(splitTtsChunks('Halo.')).toEqual(['Halo.']);
    expect(splitTtsChunks('   ')).toEqual([]);
  });
});
