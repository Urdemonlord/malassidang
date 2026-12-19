import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import {
  splitSentences,
  micErrorMessage,
  isFatalMicError,
  pickIndonesianVoice,
  speakIndonesian,
  startListening,
  stopListening,
} from './voice';

describe('splitSentences', () => {
  it('memecah per kalimat', () => {
    expect(splitSentences('Apa novelty penelitianmu? Jelaskan metodenya. Mengapa sampelnya kecil!')).toEqual([
      'Apa novelty penelitianmu?',
      'Jelaskan metodenya.',
      'Mengapa sampelnya kecil!',
    ]);
  });

  it('teks kosong menghasilkan array kosong', () => {
    expect(splitSentences('   ')).toEqual([]);
  });

  it('kalimat sangat panjang dipotong di batas kata di bawah batas', () => {
    const long = `Penelitian ini ${'menggunakan metode campuran dengan wawancara mendalam dan observasi lapangan '.repeat(6)}selesai.`;
    const chunks = splitSentences(long, 120);
    expect(chunks.length).toBeGreaterThan(1);
    for (const chunk of chunks) expect(chunk.length).toBeLessThanOrEqual(121);
    expect(chunks.join(' ')).toContain('selesai.');
  });
});

describe('micErrorMessage', () => {
  it('tiap kode error punya pesan Indonesia yang mengarahkan tindakan', () => {
    for (const code of ['not-allowed', 'no-speech', 'network', 'aborted', 'audio-capture']) {
      const message = micErrorMessage(code);
      expect(message.length).toBeGreaterThan(20);
      expect(message).toContain('teks');
    }
    expect(micErrorMessage('not-allowed')).toContain('Izin mikrofon ditolak');
    expect(micErrorMessage('network')).toContain('internet');
  });

  it('error fatal dan tidak fatal dibedakan', () => {
    expect(isFatalMicError('not-allowed')).toBe(true);
    expect(isFatalMicError('network')).toBe(true);
    expect(isFatalMicError('no-speech')).toBe(false);
    expect(isFatalMicError('aborted')).toBe(false);
  });
});

describe('pickIndonesianVoice', () => {
  const voice = (lang: string, name = lang, localService = true) =>
    ({ lang, name, localService }) as SpeechSynthesisVoice;

  it('memilih id-ID, fallback lang lain kosong', () => {
    expect(pickIndonesianVoice([voice('en-US'), voice('id-ID')])?.lang).toBe('id-ID');
    expect(pickIndonesianVoice([voice('en-US')])).toBeNull();
    expect(pickIndonesianVoice([])).toBeNull();
  });
});

// --- Mock browser untuk alur speak dan recognition ---

class MockUtterance {
  text: string;
  lang = '';
  rate = 1;
  pitch = 1;
  volume = 1;
  voice: SpeechSynthesisVoice | null = null;
  onstart: (() => void) | null = null;
  onend: (() => void) | null = null;
  onerror: ((e: { error: string }) => void) | null = null;
  constructor(text: string) {
    this.text = text;
  }
}

describe('speakIndonesian cadangan browser bila server TTS gagal', () => {
  const failingFetch = vi.fn(async () => { throw new Error('offline'); }) as unknown as typeof fetch;
  const utterances: MockUtterance[] = [];
  const synth = {
    speaking: false,
    pending: false,
    speak: vi.fn((u: MockUtterance) => utterances.push(u)),
    cancel: vi.fn(),
    resume: vi.fn(),
    getVoices: vi.fn(() => []),
  };

  beforeEach(() => {
    utterances.length = 0;
    vi.clearAllMocks();
    synth.speaking = false;
    synth.pending = false;
    Object.defineProperty(globalThis, 'window', {
      value: { speechSynthesis: synth },
      writable: true,
      configurable: true,
    });
    Object.defineProperty(globalThis, 'SpeechSynthesisUtterance', {
      value: MockUtterance,
      writable: true,
      configurable: true,
    });
  });

  afterEach(() => vi.useRealTimers());

  it('mengantrekan potongan kalimat, status dari onstart dan onend asli', async () => {
    const onStart = vi.fn();
    const onEnd = vi.fn();
    const done = speakIndonesian('Pertanyaan pertama? Pertanyaan kedua.', { onStart, onEnd }, failingFetch);
    await vi.waitFor(() => expect(utterances).toHaveLength(2));
    // Sinkron dalam gesture, tanpa menunggu voiceschanged.
    expect(utterances.map((u) => u.text)).toEqual(['Pertanyaan pertama?', 'Pertanyaan kedua.']);
    expect(utterances[0].lang).toBe('id-ID');
    expect(onStart).not.toHaveBeenCalled();
    utterances[0].onstart?.();
    expect(onStart).toHaveBeenCalledTimes(1);
    utterances[0].onend?.();
    expect(onEnd).not.toHaveBeenCalled();
    utterances[1].onend?.();
    await expect(done).resolves.toBe(true);
    expect(onEnd).toHaveBeenCalledTimes(1);
  });

  it('cancel dulu diberi jeda sebelum speak berikutnya', async () => {
    vi.useFakeTimers();
    synth.speaking = true;
    const done = speakIndonesian('Halo.', {}, failingFetch);
    await vi.waitFor(() => expect(synth.cancel).toHaveBeenCalled());
    expect(synth.cancel).toHaveBeenCalled();
    expect(utterances).toHaveLength(0);
    await vi.advanceTimersByTimeAsync(150);
    expect(utterances).toHaveLength(1);
    utterances[0].onstart?.();
    utterances[0].onend?.();
    await expect(done).resolves.toBe(true);
  });

  it('utterance diblokir memicu watchdog, bukan diam selamanya', async () => {
    vi.useFakeTimers();
    const onError = vi.fn();
    const onEnd = vi.fn();
    const done = speakIndonesian('Halo.', { onError, onEnd }, failingFetch);
    await vi.waitFor(() => expect(utterances).toHaveLength(1));
    await vi.advanceTimersByTimeAsync(2000);
    await expect(done).resolves.toBe(false);
    expect(onError.mock.calls[0][0]).toContain('Dengarkan');
    expect(onEnd).toHaveBeenCalled();
  });
});

describe('startListening dengan mock SpeechRecognition', () => {
  class MockRecognition {
    static instances: MockRecognition[] = [];
    continuous = false;
    interimResults = false;
    lang = '';
    maxAlternatives = 0;
    onresult: ((e: unknown) => void) | null = null;
    onerror: ((e: { error: string }) => void) | null = null;
    onend: (() => void) | null = null;
    onstart: (() => void) | null = null;
    start = vi.fn();
    stop = vi.fn();
    abort = vi.fn();
    constructor() {
      MockRecognition.instances.push(this);
    }
  }

  beforeEach(() => {
    MockRecognition.instances = [];
    Object.defineProperty(globalThis, 'window', {
      value: { webkitSpeechRecognition: MockRecognition },
      writable: true,
      configurable: true,
    });
  });

  afterEach(() => {
    stopListening();
    vi.useRealTimers();
  });

  it('interim dan final masuk, lang id-ID, instance baru tiap sesi', () => {
    const onResult = vi.fn();
    const onStart = vi.fn();
    startListening({ onResult, onError: vi.fn(), onStart });
    const rec = MockRecognition.instances[0];
    expect(rec.lang).toBe('id-ID');
    expect(rec.interimResults).toBe(true);
    expect(rec.start).toHaveBeenCalled();
    rec.onstart?.();
    expect(onStart).toHaveBeenCalled();
    const result = (transcript: string, isFinal: boolean) =>
      Object.assign([{ transcript }], { isFinal });
    rec.onresult?.({ resultIndex: 0, results: [result('penelitian saya', false)] });
    expect(onResult).toHaveBeenLastCalledWith('penelitian saya', false);
    rec.onresult?.({ resultIndex: 0, results: [result('penelitian saya tentang perpustakaan', true)] });
    expect(onResult).toHaveBeenLastCalledWith('penelitian saya tentang perpustakaan', true);
  });

  it('error not-allowed jadi pesan jelas dan sesi berakhir', () => {
    const onError = vi.fn();
    const onEnd = vi.fn();
    startListening({ onResult: vi.fn(), onError, onEnd });
    const rec = MockRecognition.instances[0];
    rec.onerror?.({ error: 'not-allowed' });
    expect(onError.mock.calls[0][0].message).toContain('Izin mikrofon ditolak');
    rec.onend?.();
    expect(onEnd).toHaveBeenCalled();
  });

  it('recognition berhenti sendiri dimulai lagi selama belum Berhenti', async () => {
    vi.useFakeTimers();
    startListening({ onResult: vi.fn(), onError: vi.fn() });
    const rec = MockRecognition.instances[0];
    expect(rec.start).toHaveBeenCalledTimes(1);
    rec.onend?.();
    await vi.advanceTimersByTimeAsync(250);
    expect(rec.start).toHaveBeenCalledTimes(2);
    stopListening();
    expect(rec.stop).toHaveBeenCalled();
  });
});

describe('speakIndonesian utama MP3 server dengan mock Audio', () => {
  class MockAudio {
    static instances: MockAudio[] = [];
    src = '';
    preload = '';
    currentTime = 0;
    paused = true;
    ended = false;
    onplaying: (() => void) | null = null;
    onended: (() => void) | null = null;
    onerror: (() => void) | null = null;
    play = vi.fn(async () => { this.paused = false; this.onplaying?.(); });
    pause = vi.fn();
    load = vi.fn();
    removeAttribute = vi.fn();
    constructor() { MockAudio.instances.push(this); }
  }
  const okFetch = vi.fn(async () => ({
    ok: true,
    blob: async () => new Blob(['mp3'], { type: 'audio/mpeg' }),
  })) as unknown as typeof fetch;

  beforeEach(() => {
    // Instances tidak direset: elemen Audio bersama dipakai ulang antar tes.
    Object.defineProperty(globalThis, 'window', { value: {}, writable: true, configurable: true });
    Object.defineProperty(globalThis, 'Audio', { value: MockAudio, writable: true, configurable: true });
    URL.createObjectURL = vi.fn(() => 'blob:mock-audio');
    URL.revokeObjectURL = vi.fn();
  });

  it('memutar MP3 server, onEnd hanya setelah ended asli, lalu mic boleh menyala', async () => {
    const onStart = vi.fn();
    const onEnd = vi.fn();
    const done = speakIndonesian('Pertanyaan dari server?', { onStart, onEnd }, okFetch);
    await vi.waitFor(() => expect(onStart).toHaveBeenCalledTimes(1));
    expect(onEnd).not.toHaveBeenCalled();
    MockAudio.instances[0].onended?.();
    await expect(done).resolves.toBe(true);
    expect(onEnd).toHaveBeenCalledTimes(1);
    expect(okFetch).toHaveBeenCalledWith(
      'https://api.meowlabs.id/sidang/tts',
      expect.objectContaining({ method: 'POST' })
    );
  });

  it('Dengarkan ulang memakai cache, tidak generate lagi', async () => {
    const callsBefore = (okFetch as unknown as ReturnType<typeof vi.fn>).mock.calls.length;
    const audio = MockAudio.instances[0] ?? null;
    const playsBefore = (audio?.play as unknown as ReturnType<typeof vi.fn> | undefined)?.mock.calls.length ?? 0;
    const done = speakIndonesian('Pertanyaan dari server?', {}, okFetch);
    // Elemen Audio bersama dipakai ulang antar tes, instance bisa dari tes sebelumnya.
    // Tunggu putaran baru benar-benar mulai, handler lama masih menempel.
    await vi.waitFor(() => expect((audio?.play as unknown as ReturnType<typeof vi.fn>).mock.calls.length).toBeGreaterThan(playsBefore));
    (audio ?? MockAudio.instances[0]).onended?.();
    await expect(done).resolves.toBe(true);
    expect((okFetch as unknown as ReturnType<typeof vi.fn>).mock.calls.length).toBe(callsBefore);
  });
});

describe('rekaman MediaRecorder + transkrip server, siklus penuh', () => {
  class MockRecorder {
    static instances: MockRecorder[] = [];
    static isTypeSupported = (mime: string) => mime.startsWith('audio/webm');
    state = 'inactive';
    mimeType: string;
    ondataavailable: ((e: { data: Blob }) => void) | null = null;
    onstop: (() => void) | null = null;
    onerror: (() => void) | null = null;
    constructor(_stream: unknown, options?: { mimeType?: string }) {
      this.mimeType = options?.mimeType || 'audio/webm';
      MockRecorder.instances.push(this);
    }
    start = vi.fn(() => { this.state = 'recording'; });
    stop = vi.fn(() => {
      this.state = 'inactive';
      this.ondataavailable?.({ data: new Blob(['audio-jawaban'], { type: this.mimeType }) });
      this.onstop?.();
    });
  }

  it('suara lalu hening: berhenti sendiri, transkrip masuk', async () => {
    const { startRecording } = await import('./voice');
    vi.useFakeTimers();
    let level = 0.5;
    const analyser = {
      fftSize: 4,
      getByteTimeDomainData: (samples: Uint8Array) => {
        // level 0.5 berarti sampel jauh dari tengah, 0 berarti hening.
        samples.fill(level > 0.1 ? 220 : 128);
      },
    };
    class MockAudioContext {
      createMediaStreamSource = () => ({ connect: vi.fn() });
      createAnalyser = () => analyser;
      close = vi.fn(async () => undefined);
    }
    const track = { stop: vi.fn() };
    const stream = { getTracks: () => [track] } as unknown as MediaStream;
    const sttFetch = vi.fn(async () => ({
      ok: true,
      json: async () => ({ text: 'Penelitian saya tentang perpustakaan desa.' }),
    })) as unknown as typeof fetch;
    const onResult = vi.fn();
    const onLevel = vi.fn();
    const onTranscribing = vi.fn();
    const onEnd = vi.fn();
    Object.defineProperty(globalThis, 'window', { value: {}, writable: true, configurable: true });

    await startRecording(
      { onResult, onLevel, onTranscribing, onError: vi.fn(), onEnd },
      {
        fetchImpl: sttFetch,
        getUserMedia: async () => stream,
        MediaRecorderCtor: MockRecorder as unknown as typeof MediaRecorder,
        AudioContextCtor: MockAudioContext as unknown as typeof AudioContext,
      }
    );
    const recorder = MockRecorder.instances[MockRecorder.instances.length - 1];
    expect(recorder.start).toHaveBeenCalled();
    expect(recorder.mimeType).toContain('audio/webm');

    // Bicara 1 detik, level asli bergerak.
    await vi.advanceTimersByTimeAsync(1000);
    expect(onLevel.mock.calls.some(([l]) => l > 0.1)).toBe(true);
    expect(onResult).not.toHaveBeenCalled();

    // Hening 2,5 detik, rekaman berhenti dan ditranskrip sendiri.
    level = 0;
    await vi.advanceTimersByTimeAsync(2600);
    expect(recorder.stop).toHaveBeenCalled();
    expect(onTranscribing).toHaveBeenCalled();
    await vi.waitFor(() => expect(onResult).toHaveBeenCalledWith('Penelitian saya tentang perpustakaan desa.'));
    expect(onEnd).toHaveBeenCalled();
    expect(track.stop).toHaveBeenCalled();
    const [url, init] = (sttFetch as unknown as ReturnType<typeof vi.fn>).mock.calls[0];
    expect(url).toBe('https://api.meowlabs.id/sidang/stt');
    const body = JSON.parse((init as { body: string }).body);
    expect(body.mimeType).toContain('audio/webm');
    expect(atob(body.audio)).toBe('audio-jawaban');
    vi.useRealTimers();
  });

  it('izin ditolak jadi pesan jelas, tidak merekam', async () => {
    const { startRecording } = await import('./voice');
    const onError = vi.fn();
    const onEnd = vi.fn();
    await startRecording(
      { onResult: vi.fn(), onError, onEnd },
      {
        getUserMedia: async () => { throw new Error('denied'); },
        MediaRecorderCtor: MockRecorder as unknown as typeof MediaRecorder,
      }
    );
    expect(onError.mock.calls[0][0].type).toBe('PERMISSION_DENIED');
    expect(onError.mock.calls[0][0].message).toContain('Izin mikrofon ditolak');
    expect(onEnd).toHaveBeenCalled();
  });
});

describe('temuan pakem PR #15: race mic, batal transkrip, AudioContext, no-speech', () => {
  class MockRecorder2 {
    static instances: MockRecorder2[] = [];
    static isTypeSupported = (mime: string) => mime.startsWith('audio/webm');
    state = 'inactive';
    mimeType: string;
    ondataavailable: ((e: { data: Blob }) => void) | null = null;
    onstop: (() => void) | null = null;
    onerror: (() => void) | null = null;
    constructor(_stream: unknown, options?: { mimeType?: string }) {
      this.mimeType = options?.mimeType || 'audio/webm';
      MockRecorder2.instances.push(this);
    }
    start = vi.fn(() => { this.state = 'recording'; });
    stop = vi.fn(() => {
      this.state = 'inactive';
      this.ondataavailable?.({ data: new Blob(['audio-jawaban'], { type: this.mimeType }) });
      this.onstop?.();
    });
  }
  const makeStream = () => {
    const track = { stop: vi.fn() };
    return { track, stream: { getTracks: () => [track] } as unknown as MediaStream };
  };
  class RunningCtx {
    state = 'running';
    resume = vi.fn(async () => undefined);
    createMediaStreamSource = () => ({ connect: vi.fn() });
    createAnalyser = () => ({
      fftSize: 4,
      getByteTimeDomainData: (samples: Uint8Array) => samples.fill(128),
    });
    close = vi.fn(async () => undefined);
  }

  it('cancel saat izin pending membatalkan start, stream terlambat dihentikan', async () => {
    const { startRecording, cancelRecording } = await import('./voice');
    const { track, stream } = makeStream();
    let resolveGum: (s: MediaStream) => void = () => undefined;
    const onStart = vi.fn();
    const before = MockRecorder2.instances.length;
    const pending = startRecording(
      { onStart, onResult: vi.fn(), onError: vi.fn(), onEnd: vi.fn() },
      {
        getUserMedia: () => new Promise<MediaStream>((r) => { resolveGum = r; }),
        MediaRecorderCtor: MockRecorder2 as unknown as typeof MediaRecorder,
      }
    );
    cancelRecording();
    resolveGum(stream);
    await pending;
    expect(track.stop).toHaveBeenCalled();
    expect(onStart).not.toHaveBeenCalled();
    expect(MockRecorder2.instances.length).toBe(before);
  });

  it('dua start bersamaan: yang pertama dihentikan, hanya satu merekam', async () => {
    const { startRecording, cancelRecording } = await import('./voice');
    const a = makeStream();
    const b = makeStream();
    const resolvers: ((s: MediaStream) => void)[] = [];
    const gum = () => new Promise<MediaStream>((r) => resolvers.push(r));
    const deps = {
      getUserMedia: gum,
      MediaRecorderCtor: MockRecorder2 as unknown as typeof MediaRecorder,
      AudioContextCtor: RunningCtx as unknown as typeof AudioContext,
    };
    const first = startRecording({ onResult: vi.fn(), onError: vi.fn() }, deps);
    const second = startRecording({ onResult: vi.fn(), onError: vi.fn() }, deps);
    resolvers[0](a.stream);
    resolvers[1](b.stream);
    await Promise.all([first, second]);
    expect(a.track.stop).toHaveBeenCalled();
    expect(b.track.stop).not.toHaveBeenCalled();
    cancelRecording();
    expect(b.track.stop).toHaveBeenCalled();
  });

  it('cancel saat transkrip berjalan membatalkan fetch dan membuang hasil', async () => {
    const { startRecording, finishRecording, cancelRecording } = await import('./voice');
    const { stream } = makeStream();
    let resolveFetch: (v: unknown) => void = () => undefined;
    let seenSignal: AbortSignal | undefined;
    const sttFetch = vi.fn((_url: string, init: { signal?: AbortSignal }) => {
      seenSignal = init.signal;
      return new Promise((r) => { resolveFetch = r; });
    }) as unknown as typeof fetch;
    const onResult = vi.fn();
    const onError = vi.fn();
    const onEnd = vi.fn();
    await startRecording(
      { onResult, onError, onEnd },
      {
        fetchImpl: sttFetch,
        getUserMedia: async () => stream,
        MediaRecorderCtor: MockRecorder2 as unknown as typeof MediaRecorder,
        AudioContextCtor: RunningCtx as unknown as typeof AudioContext,
      }
    );
    finishRecording();
    await vi.waitFor(() => expect(sttFetch).toHaveBeenCalled());
    cancelRecording();
    expect(seenSignal?.aborted).toBe(true);
    resolveFetch({ ok: true, json: async () => ({ text: 'jawaban terlambat' }) });
    await new Promise((r) => setTimeout(r, 20));
    expect(onResult).not.toHaveBeenCalled();
    expect(onError).not.toHaveBeenCalled();
    expect(onEnd).toHaveBeenCalledTimes(1);
  });

  it('AudioContext suspended yang gagal resume: tanpa deteksi hening palsu, Berhenti manual jalan', async () => {
    const { startRecording, finishRecording } = await import('./voice');
    vi.useFakeTimers();
    class SuspendedCtx {
      state = 'suspended';
      resume = vi.fn(async () => undefined); // tetap suspended
      createMediaStreamSource = () => ({ connect: vi.fn() });
      createAnalyser = () => ({
        fftSize: 4,
        getByteTimeDomainData: (samples: Uint8Array) => samples.fill(128),
      });
      close = vi.fn(async () => undefined);
    }
    const { stream } = makeStream();
    const sttFetch = vi.fn(async () => ({
      ok: true,
      json: async () => ({ text: 'jawaban manual' }),
    })) as unknown as typeof fetch;
    const onResult = vi.fn();
    const onError = vi.fn();
    const onLevel = vi.fn();
    await startRecording(
      { onResult, onError, onLevel, onEnd: vi.fn() },
      {
        fetchImpl: sttFetch,
        getUserMedia: async () => stream,
        MediaRecorderCtor: MockRecorder2 as unknown as typeof MediaRecorder,
        AudioContextCtor: SuspendedCtx as unknown as typeof AudioContext,
      }
    );
    // Lewat batas no-speech 30 detik: tidak ada error hening palsu,
    // rekaman tidak berhenti sendiri.
    await vi.advanceTimersByTimeAsync(31000);
    expect(onError).not.toHaveBeenCalled();
    expect(onLevel).not.toHaveBeenCalled();
    finishRecording();
    await vi.waitFor(() => expect(onResult).toHaveBeenCalledWith('jawaban manual'));
    vi.useRealTimers();
  });

  it('no-speech 30 detik: pesan jelas dan mic menyala lagi sekali, lalu berhenti', async () => {
    const { startRecording } = await import('./voice');
    vi.useFakeTimers();
    const streams = [makeStream(), makeStream()];
    let gumCalls = 0;
    const onError = vi.fn();
    const onEnd = vi.fn();
    const onStart = vi.fn();
    await startRecording(
      { onStart, onResult: vi.fn(), onError, onEnd },
      {
        getUserMedia: async () => streams[Math.min(gumCalls++, 1)].stream,
        MediaRecorderCtor: MockRecorder2 as unknown as typeof MediaRecorder,
        AudioContextCtor: RunningCtx as unknown as typeof AudioContext,
      }
    );
    expect(onStart).toHaveBeenCalledTimes(1);
    await vi.advanceTimersByTimeAsync(30100);
    // Restart sekali dengan pesan jelas, sesi belum berakhir.
    expect(onError.mock.calls[0][0].message).toContain('dinyalakan lagi sekali');
    expect(onStart).toHaveBeenCalledTimes(2);
    expect(onEnd).not.toHaveBeenCalled();
    await vi.advanceTimersByTimeAsync(30100);
    expect(onError.mock.calls[1][0].message).toContain('tetap tidak terdengar');
    expect(onEnd).toHaveBeenCalledTimes(1);
    expect(onStart).toHaveBeenCalledTimes(2);
    vi.useRealTimers();
  });
});
