import { describe, expect, it } from 'vitest';
import { validateMessages, createRateLimiter, MAX_MESSAGES, MAX_TOTAL_CHARS, validateTts, splitTtsChunks, MAX_TTS_CHARS, validateStt, MAX_STT_AUDIO_BYTES, edgeVoiceForGender, buildEdgeSsml, generateSecMsGec, synthesizeTts, synthesizeEdgeTts, createTtsCache, encodeClientWsFrame, createWsFrameDecoder, buildEdgeHeaders } from '../../server/server.mjs';

describe('validateMessages', () => {
  it('menerima pesan valid', () => {
    const result = validateMessages({
      messages: [
        { role: 'system', content: 'Kamu dosen penguji.' },
        { role: 'user', content: 'Judul saya tentang X.' },
      ],
    });
    expect(result.ok).toBe(true);
    // Pesan system dari klien dibuang, server membangun sendiri.
    expect(result.messages).toHaveLength(1);
    expect(result.messages?.[0].role).toBe('user');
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
  // Fixture struktur minimal: header EBML DocType webm plus
  // Segment, dan ftyp brand M4A plus kotak free. Tes struktur
  // lengkap per format ada di server/server.test.mjs.
  const webmBytes = Buffer.from([
    0x1a, 0x45, 0xdf, 0xa3, 0x9f,
    0x42, 0x86, 0x81, 0x01, 0x42, 0xf7, 0x81, 0x01,
    0x42, 0xf2, 0x81, 0x04, 0x42, 0xf3, 0x81, 0x08,
    0x42, 0x82, 0x84, 0x77, 0x65, 0x62, 0x6d,
    0x42, 0x87, 0x81, 0x02, 0x42, 0x85, 0x81, 0x02,
    0x18, 0x53, 0x80, 0x67, 0x01, 0xff, 0xff, 0xff, 0xff, 0xff, 0xff, 0xff,
  ]);
  const mp4Bytes = Buffer.alloc(32);
  mp4Bytes.writeUInt32BE(24, 0);
  mp4Bytes.write('ftypM4A ', 4, 'latin1');
  mp4Bytes.write('M4A isom', 16, 'latin1');
  mp4Bytes.writeUInt32BE(8, 24);
  mp4Bytes.write('free', 28, 'latin1');
  const audio = webmBytes.toString('base64');
  it('menerima webm opus Android dan mp4 Safari', () => {
    const webm = validateStt({ audio, mimeType: 'audio/webm;codecs=opus' });
    expect(webm.ok).toBe(true);
    expect(webm.mimeType).toBe('audio/webm');
    expect(webm.extension).toBe('webm');
    expect(webm.audio?.equals(webmBytes)).toBe(true);
    const mp4 = validateStt({ audio: mp4Bytes.toString('base64'), mimeType: 'audio/x-m4a' });
    expect(mp4.ok).toBe(true);
    expect(mp4.mimeType).toBe('audio/mp4');
    expect(mp4.extension).toBe('mp4');
    expect(validateStt({ audio, mimeType: 'audio/mp4' }).ok).toBe(false);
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
  it('token Sec-MS-GEC v2 sama persis dengan edge-tts 7.4.2', () => {
    // Vektor dari edge_tts.drm.generate_sec_ms_gec_v2 Python,
    // TRUSTED_CLIENT_TOKEN diganti token uji yang sama.
    const vectors: Array<[number, string, string]> = [
      [1700000000000, 'token-uji', 'F0ADF1BED10BBD18-2B0F2ABD146F8DCC3E5CA15ED18BBC5CAE21B1C635065F62AF8108FFA3F8CFD2'],
      [1700003600000, 'token-uji', 'A5889C5A8DBA09A6-6C8603EE940DDE8CAE7726D25EFF849026602250B1537E554FF3DC84CB55BB24'],
      [0, 'token-uji', 'BD039BC7674DB6C0-2724307F7C5A2FFC233C61D9930429BA118541E8D6F03090339238969CA60F66'],
      [1767225600000, 'token-uji', '90B9D01CEC064BF1-A3E78F6C46329ACD1FF97F8F2114213F746486FDB60E6F6D3BC6F991E72BA1C9'],
      [1700000000000, 'token-lain', 'C361E274253405F0-E5033E0F433AC7D3B33EC895DFA6092318C26F3511375B00F8D370EC339B1FFF'],
      [1700000000000, 'A'.repeat(32), 'BBE0CAA171C6CDA2-2626CDC342699DE861EE3498CF401B13FC56092ECDBF2996DFF7FFA0E1308BBA'],
    ];
    for (const [nowMs, token, expected] of vectors) {
      expect(generateSecMsGec(nowMs, token)).toBe(expected);
    }
    const a = generateSecMsGec(1700000000000, 'token-uji');
    expect(a).toMatch(/^[0-9A-F]{16}-[0-9A-F]{64}$/);
    expect(generateSecMsGec(1700000000000 + 60000, 'token-uji')).toBe(a);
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
    listeners = new Map<string, ((e: unknown) => void)[]>();
    sent: string[] = [];
    constructor(public url: string, public headers: Record<string, string>) { MockWs.instances.push(this); }
    static connect = (url: string, headers: Record<string, string>) => new MockWs(url, headers);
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
      return frame;
    }
  }

  it('token Edge kosong ditolak, jatuh ke fallback, bukan secret di repo', async () => {
    await expect(
      synthesizeEdgeTts('Halo.', 'male', MockWs.connect as never, '')
    ).rejects.toThrow('edge-token-not-configured');
  });

  it('close sebelum turn.end dengan audio sebagian ditolak sebagai terpotong', async () => {
    const promise = synthesizeEdgeTts('Halo penguji.', 'male', MockWs.connect as never, 'token-uji');
    const ws = MockWs.instances[MockWs.instances.length - 1];
    ws.emit('open');
    ws.emit('message', { data: ws.audioFrame('mp3-sebagian') });
    ws.emit('close');
    await expect(promise).rejects.toThrow('edge-closed-truncated');
  });

  it('turn.end menyelesaikan MP3 utuh, header browser terkirim', async () => {
    const promise = synthesizeEdgeTts('Halo penguji.', 'female', MockWs.connect as never, 'token-uji');
    const ws = MockWs.instances[MockWs.instances.length - 1];
    expect(ws.headers['User-Agent']).toContain('Edg/');
    expect(ws.headers.Origin).toContain('chrome-extension://');
    expect(ws.url).toContain('Sec-MS-GEC-Version=2-143.0.3650.75');
    expect(ws.headers['User-Agent']).toContain('Edg/143.0.0.0');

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

describe('framing WebSocket mentah Edge', () => {
  // Frame server tidak ter-mask, FIN bisa dimatikan untuk fragmen.
  function serverFrame(opcode: number, payload: Buffer, fin = true) {
    let header: Buffer;
    if (payload.length >= 65536) {
      header = Buffer.alloc(10);
      header[1] = 127;
      header.writeBigUInt64BE(BigInt(payload.length), 2);
    } else if (payload.length >= 126) {
      header = Buffer.alloc(4);
      header[1] = 126;
      header.writeUInt16BE(payload.length, 2);
    } else {
      header = Buffer.alloc(2);
      header[1] = payload.length;
    }
    header[0] = (fin ? 0x80 : 0) | opcode;
    return Buffer.concat([header, payload]);
  }

  it('encode frame klien ter-mask dan bisa di-unmask balik', () => {
    const mask = Buffer.from([1, 2, 3, 4]);
    const frame = encodeClientWsFrame(1, 'Halo', mask);
    expect(frame[0]).toBe(0x81);
    expect(frame[1]).toBe(0x80 | 4);
    expect(frame.subarray(2, 6)).toEqual(mask);
    const unmasked = Buffer.from(frame.subarray(6)).map((b, i) => b ^ mask[i % 4]);
    expect(unmasked.toString()).toBe('Halo');
    const big = encodeClientWsFrame(2, Buffer.alloc(70000), mask);
    expect(big[1]).toBe(0x80 | 127);
    expect(Number(big.readBigUInt64BE(2))).toBe(70000);
  });

  it('decode teks dan biner terfragmentasi, chunk TCP terpotong, ping', () => {
    const messages: [number, string][] = [];
    const pings: string[] = [];
    let closed = false;
    const decoder = createWsFrameDecoder({
      onMessage: (opcode: number, payload: Buffer) => messages.push([opcode, payload.toString()]),
      onPing: (payload: Buffer) => pings.push(payload.toString()),
      onClose: () => { closed = true; },
      onError: (e: Error) => { throw e; },
    });
    const wire = Buffer.concat([
      serverFrame(1, Buffer.from('Path:turn'), false),
      serverFrame(9, Buffer.from('cek')),
      serverFrame(0, Buffer.from('.end')),
      serverFrame(2, Buffer.alloc(300, 65)),
      serverFrame(8, Buffer.alloc(0)),
    ]);
    // Potong di tengah header dan payload, decoder harus menunggu.
    decoder.push(wire.subarray(0, 3));
    decoder.push(wire.subarray(3, 40));
    decoder.push(wire.subarray(40));
    expect(messages[0]).toEqual([1, 'Path:turn.end']);
    expect(messages[1][0]).toBe(2);
    expect(messages[1][1]).toHaveLength(300);
    expect(pings).toEqual(['cek']);
    expect(closed).toBe(true);
  });

  it('header Edge lengkap dan konsisten versi', () => {
    const headers = buildEdgeHeaders();
    expect(headers['User-Agent']).toContain('Windows NT 10.0');
    expect(headers.Origin).toBe('chrome-extension://jdiccldimpdaibmpdkjnbmckianbfold');
    expect(headers['Accept-Language']).toBeTruthy();
    expect(headers.Cookie).toMatch(/^muid=[0-9A-F]{32};$/);
  });
});
