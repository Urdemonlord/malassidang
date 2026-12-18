import { describe, it, expect, vi, afterEach } from 'vitest';
import {
  SILENCE_MS,
  autoSendDecision,
  autoSendRemainingMs,
  cancelAutoSend,
  createAutoSendState,
  recordTranscript,
  shouldAutoListen,
  type AutoListenContext,
} from './auto-voice';
import { speakIndonesian, startListening, stopListening } from './voice';

describe('keputusan auto-kirim jeda hening', () => {
  it('jawaban kosong tidak pernah terkirim', () => {
    const state = createAutoSendState();
    expect(autoSendDecision(state, 100000)).toBe('none');
    const blank = recordTranscript(state, '   ', true, 0);
    expect(autoSendDecision(blank, 100000)).toBe('none');
  });

  it('interim saja menunggu, final masuk hitung mundur, hening penuh terkirim', () => {
    let state = createAutoSendState();
    state = recordTranscript(state, 'penelitian saya', false, 0);
    expect(autoSendDecision(state, 10000)).toBe('waiting');
    state = recordTranscript(state, 'penelitian saya tentang perpustakaan', true, 1000);
    expect(autoSendDecision(state, 1000)).toBe('countdown');
    expect(autoSendRemainingMs(state, 2000)).toBe(SILENCE_MS - 1000);
    expect(autoSendDecision(state, 1000 + SILENCE_MS - 1)).toBe('countdown');
    expect(autoSendDecision(state, 1000 + SILENCE_MS)).toBe('send');
  });

  it('jeda napas tidak mengirim potongan pendek, suara baru menggeser jeda', () => {
    let state = createAutoSendState();
    state = recordTranscript(state, 'metodenya kualitatif', true, 0);
    // User lanjut bicara sebelum jeda penuh.
    state = recordTranscript(state, 'metodenya kualitatif dengan wawancara', false, 2000);
    expect(autoSendDecision(state, 2000 + SILENCE_MS - 1)).toBe('countdown');
    expect(autoSendDecision(state, 2000 + SILENCE_MS)).toBe('send');
  });

  it('event berulang teks sama tidak menunda auto-kirim selamanya', () => {
    let state = createAutoSendState();
    state = recordTranscript(state, 'jawaban final', true, 0);
    state = recordTranscript(state, 'jawaban final', true, 2000);
    expect(autoSendDecision(state, SILENCE_MS)).toBe('send');
  });

  it('Batal kirim menekan teks ini, lanjut bicara menghidupkan lagi', () => {
    let state = createAutoSendState();
    state = recordTranscript(state, 'jawaban pertama', true, 0);
    state = cancelAutoSend(state);
    expect(autoSendDecision(state, 100000)).toBe('none');
    state = recordTranscript(state, 'jawaban pertama ditambah penjelasan', true, 5000);
    expect(autoSendDecision(state, 5000)).toBe('countdown');
    expect(autoSendDecision(state, 5000 + SILENCE_MS)).toBe('send');
  });
});

describe('shouldAutoListen', () => {
  const base: AutoListenContext = {
    autoEnabled: true,
    muted: false,
    paused: false,
    blocked: false,
    speaking: false,
    loading: false,
    hasQuestion: true,
    sttSupported: true,
  };

  it('semua aman berarti mic menyala sendiri', () => {
    expect(shouldAutoListen(base)).toBe(true);
  });

  it('mic tidak menyala saat penguji bicara, mute, jeda, ditolak, atau otomatis mati', () => {
    expect(shouldAutoListen({ ...base, speaking: true })).toBe(false);
    expect(shouldAutoListen({ ...base, muted: true })).toBe(false);
    expect(shouldAutoListen({ ...base, paused: true })).toBe(false);
    expect(shouldAutoListen({ ...base, blocked: true })).toBe(false);
    expect(shouldAutoListen({ ...base, autoEnabled: false })).toBe(false);
    expect(shouldAutoListen({ ...base, loading: true })).toBe(false);
    expect(shouldAutoListen({ ...base, hasQuestion: false })).toBe(false);
    expect(shouldAutoListen({ ...base, sttSupported: false })).toBe(false);
  });
});

// --- Siklus penuh dengan mock TTS dan recognition ---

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

describe('siklus otomatis penuh, mock TTS dan recognition', () => {
  afterEach(() => {
    stopListening();
    vi.useRealTimers();
  });

  it('pertanyaan selesai, mic menyala, interim, hening, terkirim', async () => {
    class MockAudio {
      static instances: MockAudio[] = [];
      src = ''; preload = ''; currentTime = 0; paused = true; ended = false;
      onplaying: (() => void) | null = null;
      onended: (() => void) | null = null;
      onerror: (() => void) | null = null;
      play = vi.fn(async () => { this.paused = false; this.onplaying?.(); });
      pause = vi.fn(); load = vi.fn(); removeAttribute = vi.fn();
      constructor() { MockAudio.instances.push(this); }
    }
    const okFetch = vi.fn(async () => ({
      ok: true,
      blob: async () => new Blob(['mp3'], { type: 'audio/mpeg' }),
    })) as unknown as typeof fetch;
    MockRecognition.instances = [];
    Object.defineProperty(globalThis, 'window', {
      value: { webkitSpeechRecognition: MockRecognition },
      writable: true,
      configurable: true,
    });
    Object.defineProperty(globalThis, 'Audio', {
      value: MockAudio, writable: true, configurable: true,
    });
    URL.createObjectURL = vi.fn(() => 'blob:mock-audio');
    URL.revokeObjectURL = vi.fn();

    const sent: string[] = [];
    let autoState = createAutoSendState();
    let now = 0;

    // Penguji bertanya dan dibacakan otomatis.
    const speaking = speakIndonesian('Apa novelty penelitianmu?', {
      onEnd: () => {
        // Begitu penguji selesai, mic menyala sendiri tanpa ditekan.
        if (
          shouldAutoListen({
            autoEnabled: true,
            muted: false,
            paused: false,
            blocked: false,
            speaking: false,
            loading: false,
            hasQuestion: true,
            sttSupported: true,
          })
        ) {
          startListening({
            onResult: (text, isFinal) => {
              autoState = recordTranscript(autoState, text, isFinal, now);
            },
            onError: vi.fn(),
          });
        }
      },
    }, okFetch);
    expect(MockRecognition.instances).toHaveLength(0);
    await vi.waitFor(() => expect(MockAudio.instances[0].play).toHaveBeenCalled());
    expect(MockRecognition.instances).toHaveLength(0);
    MockAudio.instances[0].onended?.();
    await expect(speaking).resolves.toBe(true);
    expect(MockRecognition.instances).toHaveLength(1);
    const rec = MockRecognition.instances[0];
    expect(rec.start).toHaveBeenCalled();

    const result = (transcript: string, isFinal: boolean) =>
      Object.assign([{ transcript }], { isFinal });
    now = 1000;
    rec.onresult?.({ resultIndex: 0, results: [result('novelty saya', false)] });
    expect(autoSendDecision(autoState, now)).toBe('waiting');
    now = 2000;
    rec.onresult?.({
      resultIndex: 0,
      results: [result('novelty saya adalah konteks perpustakaan desa', true)],
    });
    expect(autoSendDecision(autoState, now)).toBe('countdown');
    // Hening penuh, jawaban terkirim sendiri.
    now = 2000 + SILENCE_MS;
    if (autoSendDecision(autoState, now) === 'send') sent.push(autoState.text);
    expect(sent).toEqual(['novelty saya adalah konteks perpustakaan desa']);
  });
});
