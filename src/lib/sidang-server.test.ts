import { describe, expect, it } from 'vitest';
import { validateMessages, createRateLimiter, MAX_MESSAGES, MAX_TOTAL_CHARS, validateTts, splitTtsChunks, MAX_TTS_CHARS, validateStt, MAX_STT_AUDIO_BYTES, edgeVoiceForGender, buildEdgeSsml, generateSecMsGec, synthesizeTts, synthesizeEdgeTts, createTtsCache } from '../../server/server.mjs';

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
    expect(validateTts({ text: '  Halo   penguji. ' })).toEqual({ ok: true, text: 'Halo penguji.', gender: 'female' });
  });
  it('gender persona diteruskan, gender asing ditolak', () => {
    expect(validateTts({ text: 'Halo.', gender: 'male' })).toEqual({ ok: true, text: 'Halo.', gender: 'male' });
    expect(validateTts({ text: 'Halo.', gender: 'female' }).gender).toBe('female');
    expect(validateTts({ text: 'Halo.', gender: 'robot' }).ok).toBe(false);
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

describe('validateStt', () => {
  const audio = Buffer.from('rekaman-jawaban').toString('base64');
  it('menerima webm opus Android dan mp4 Safari', () => {
    const webm = validateStt({ audio, mimeType: 'audio/webm;codecs=opus' });
    expect(webm.ok).toBe(true);
    expect(webm.mimeType).toBe('audio/webm');
    expect(webm.extension).toBe('webm');
    expect(webm.audio?.toString()).toBe('rekaman-jawaban');
    expect(validateStt({ audio, mimeType: 'audio/mp4' }).extension).toBe('mp4');
  });
  it('menolak format asing, base64 rusak, dan kosong', () => {
    expect(validateStt({ audio, mimeType: 'video/mp4' }).ok).toBe(false);
    expect(validateStt({ audio: 'bukan base64!!', mimeType: 'audio/webm' }).ok).toBe(false);
    expect(validateStt({ audio: '', mimeType: 'audio/webm' }).ok).toBe(false);
    expect(validateStt(null).ok).toBe(false);
    expect(validateStt({ mimeType: 'audio/webm' }).ok).toBe(false);
  });
  it('menolak rekaman di atas batas ukuran', () => {
    const big = Buffer.alloc(MAX_STT_AUDIO_BYTES + 1).toString('base64');
    expect(validateStt({ audio: big, mimeType: 'audio/webm' }).ok).toBe(false);
  });
});

describe('Edge TTS gender dan fallback Google', () => {
  it('laki-laki Ardi, perempuan Gadis', () => {
    expect(edgeVoiceForGender('male')).toBe('id-ID-ArdiNeural');
    expect(edgeVoiceForGender('female')).toBe('id-ID-GadisNeural');
    expect(buildEdgeSsml('Halo <penguji> & "kawan"', 'male')).toContain('id-ID-ArdiNeural');
    expect(buildEdgeSsml('Halo <penguji> & "kawan"', 'male')).toContain('&lt;penguji&gt; &amp; &quot;kawan&quot;');
    expect(buildEdgeSsml('Halo.', 'female')).toContain('id-ID-GadisNeural');
  });
  it('token Sec-MS-GEC deterministik dalam jendela 5 menit', () => {
    const a = generateSecMsGec(1700000000000, 'token-uji');
    const b = generateSecMsGec(1700000000000 + 60000, 'token-uji');
    expect(a).toMatch(/^[0-9A-F]{64}$/);
    expect(b).toBe(a);
    expect(generateSecMsGec(1700000000000 + 3600000, 'token-uji')).not.toBe(a);
    expect(generateSecMsGec(1700000000000, 'token-lain')).not.toBe(a);
  });
  it('Edge gagal jatuh ke Google, engine dilaporkan jujur', async () => {
    const mp3 = Buffer.concat([Buffer.from([0xff, 0xfb]), Buffer.alloc(200)]);
    const fetchImpl = async () => ({
      ok: true,
      arrayBuffer: async () => mp3.buffer.slice(mp3.byteOffset, mp3.byteOffset + mp3.byteLength),
    });
    const result = await synthesizeTts('Halo penguji.', 'male', {
      edgeImpl: async () => { throw new Error('edge-down'); },
      fetchImpl,
    });
    expect(result.engine).toBe('google');
    expect(result.audio.length).toBeGreaterThan(100);
  });
  it('Edge berhasil dipakai, Google tidak dipanggil', async () => {
    let googleCalled = false;
    const result = await synthesizeTts('Halo penguji.', 'female', {
      edgeImpl: async (text: string, gender: string) => Buffer.from(`${gender}:${text}`),
      fetchImpl: async () => { googleCalled = true; throw new Error('tidak boleh'); },
    });
    expect(result.engine).toBe('edge');
    expect(result.audio.toString()).toBe('female:Halo penguji.');
    expect(googleCalled).toBe(false);
  });
});

describe('temuan pakem PR #15: Edge dan cache TTS', () => {
  class MockWs {
    static instances: MockWs[] = [];
    binaryType = '';
    listeners = new Map<string, ((e: unknown) => void)[]>();
    sent: string[] = [];
    constructor(public url: string) { MockWs.instances.push(this); }
    addEventListener(name: string, fn: (e: unknown) => void) {
      this.listeners.set(name, [...(this.listeners.get(name) ?? []), fn]);
    }
    emit(name: string, event: unknown = {}) {
      (this.listeners.get(name) ?? []).forEach((fn) => fn(event));
    }
    send(data: string) { this.sent.push(data); }
    close() { /* mock */ }
    audioFrame(payload: string) {
      const header = Buffer.from('Path:audio\r\n');
      const body = Buffer.from(payload);
      const frame = Buffer.alloc(2 + header.length + body.length);
      frame.writeUInt16BE(header.length, 0);
      header.copy(frame, 2);
      body.copy(frame, 2 + header.length);
      return frame.buffer.slice(frame.byteOffset, frame.byteOffset + frame.byteLength);
    }
  }

  it('token Edge kosong ditolak, jatuh ke fallback, bukan secret di repo', async () => {
    await expect(
      synthesizeEdgeTts('Halo.', 'male', MockWs as never, '')
    ).rejects.toThrow('edge-token-not-configured');
  });

  it('close sebelum turn.end dengan audio sebagian ditolak sebagai terpotong', async () => {
    const promise = synthesizeEdgeTts('Halo penguji.', 'male', MockWs as never, 'token-uji');
    const ws = MockWs.instances[MockWs.instances.length - 1];
    ws.emit('open');
    ws.emit('message', { data: ws.audioFrame('mp3-sebagian') });
    ws.emit('close');
    await expect(promise).rejects.toThrow('edge-closed-truncated');
  });

  it('turn.end menyelesaikan MP3 utuh', async () => {
    const promise = synthesizeEdgeTts('Halo penguji.', 'female', MockWs as never, 'token-uji');
    const ws = MockWs.instances[MockWs.instances.length - 1];
    ws.emit('open');
    ws.emit('message', { data: ws.audioFrame('mp3-utuh') });
    ws.emit('message', { data: 'Path:turn.end\r\n\r\n' });
    await expect(promise).resolves.toEqual(Buffer.from('mp3-utuh'));
  });

  it('cache: fallback Google kedaluwarsa cepat, Edge lama, batas byte dan entri', () => {
    let now = 1000000;
    const cache = createTtsCache({ maxEntries: 2, maxBytes: 10, now: () => now });
    cache.set('g', { audio: Buffer.alloc(4), engine: 'google' });
    cache.set('e', { audio: Buffer.alloc(4), engine: 'edge' });
    now += 300001; // lewat TTL Google 5 menit
    expect(cache.get('g')).toBeUndefined();
    expect(cache.get('e')).toBeTruthy();
    cache.set('a', { audio: Buffer.alloc(6), engine: 'edge' });
    cache.set('b', { audio: Buffer.alloc(6), engine: 'edge' });
    expect(cache.bytes).toBeLessThanOrEqual(10);
    expect(cache.size).toBeLessThanOrEqual(2);
    cache.set('raksasa', { audio: Buffer.alloc(11), engine: 'edge' });
    expect(cache.get('raksasa')).toBeUndefined();
  });
});
