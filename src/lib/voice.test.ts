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

describe('speakIndonesian dengan mock speechSynthesis', () => {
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
    const done = speakIndonesian('Pertanyaan pertama? Pertanyaan kedua.', { onStart, onEnd });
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
    const done = speakIndonesian('Halo.', {});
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
    const done = speakIndonesian('Halo.', { onError, onEnd });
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
