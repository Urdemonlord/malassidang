// Logika murni alur suara otomatis: penguji selesai bicara, mic
// menyala sendiri, jawaban terkirim setelah jeda hening. Dipisah dari
// UI agar keputusan auto-kirim bisa dites tanpa browser.

/** Jeda hening setelah hasil final sebelum jawaban terkirim otomatis. */
export const SILENCE_MS = 2500;

export interface AutoSendState {
  /** Teks gabungan terakhir dari recognition, final plus interim. */
  text: string;
  /** Sudah ada hasil final, bukan hanya interim yang masih berubah. */
  hasFinal: boolean;
  /** Waktu aktivitas suara terakhir, hasil final atau interim baru. */
  lastActivityAt: number | null;
  /** Teks yang auto-kirimnya dibatalkan user. Teks baru membatalkan penekanan ini. */
  suppressedText: string | null;
}

export function createAutoSendState(): AutoSendState {
  return { text: '', hasFinal: false, lastActivityAt: null, suppressedText: null };
}

/**
 * Catat hasil recognition. Aktivitas hanya bergerak bila teks berubah
 * atau hasil final baru tiba, agar event berulang dengan teks sama
 * tidak menunda auto-kirim selamanya.
 */
export function recordTranscript(
  state: AutoSendState,
  text: string,
  isFinal: boolean,
  now: number
): AutoSendState {
  const clean = text.trim();
  const changed = clean !== state.text;
  // Final pertama menggerakkan aktivitas. Final berulang dengan teks
  // sama tidak, agar auto-kirim tidak tertunda selamanya.
  const finalArrived = isFinal && clean !== '' && !state.hasFinal;
  return {
    text: clean,
    hasFinal: state.hasFinal || finalArrived,
    lastActivityAt: changed || finalArrived ? now : state.lastActivityAt,
    // User lanjut bicara setelah menekan Batal kirim: teks berubah,
    // auto-kirim hidup lagi untuk jawaban yang baru.
    suppressedText: changed ? null : state.suppressedText,
  };
}

/** Batalkan auto-kirim untuk teks saat ini. Mic tetap menyala. */
export function cancelAutoSend(state: AutoSendState): AutoSendState {
  return { ...state, suppressedText: state.text };
}

export type AutoSendDecision = 'none' | 'waiting' | 'countdown' | 'send';

/**
 * Keputusan pada waktu now:
 * - none: tidak ada yang akan dikirim, jawaban kosong, belum final,
 *   atau user membatalkan.
 * - waiting: ada interim, user masih bicara.
 * - countdown: hasil final masuk, jeda hening berjalan, tampilkan
 *   hitung mundur dan tombol Batal kirim.
 * - send: jeda hening penuh lewat tanpa suara baru, kirim sekarang.
 */
export function autoSendDecision(state: AutoSendState, now: number): AutoSendDecision {
  if (!state.text || state.suppressedText === state.text) return 'none';
  if (!state.hasFinal || state.lastActivityAt === null) return 'waiting';
  return now - state.lastActivityAt >= SILENCE_MS ? 'send' : 'countdown';
}

/** Sisa jeda hening dalam milidetik, null bila tidak sedang hitung mundur. */
export function autoSendRemainingMs(state: AutoSendState, now: number): number | null {
  if (autoSendDecision(state, now) !== 'countdown' || state.lastActivityAt === null) return null;
  return Math.max(0, SILENCE_MS - (now - state.lastActivityAt));
}

export interface AutoListenContext {
  autoEnabled: boolean;
  muted: boolean;
  paused: boolean;
  /** Izin mic ditolak atau error fatal, alur otomatis berhenti. */
  blocked: boolean;
  speaking: boolean;
  loading: boolean;
  hasQuestion: boolean;
  sttSupported: boolean;
}

/**
 * Mic boleh menyala otomatis hanya bila semua syarat aman. Terutama
 * tidak saat penguji bicara, agar suara penguji tidak tertangkap
 * sebagai jawaban, dan tidak saat mute, jeda, atau izin ditolak.
 */
export function shouldAutoListen(ctx: AutoListenContext): boolean {
  return (
    ctx.autoEnabled &&
    !ctx.muted &&
    !ctx.paused &&
    !ctx.blocked &&
    !ctx.speaking &&
    !ctx.loading &&
    ctx.hasQuestion &&
    ctx.sttSupported
  );
}

// ---------------------------------------------------------------------------
// Deteksi hening dari level audio asli, untuk rekaman MediaRecorder.
// SpeechRecognition browser tidak memasukkan suara di HP Arya, jadi
// jalur utama sekarang: rekam, berhenti setelah hening, transkrip
// di server.
// ---------------------------------------------------------------------------

/** Ambang RMS level audio yang dianggap suara. Di bawah ini hening. */
export const VOICE_LEVEL_THRESHOLD = 0.02;
/** Rekaman maksimal, jaga-jaga mic lupa dimatikan. */
export const MAX_RECORDING_MS = 120000;
/** Tanpa suara sama sekali selama ini, rekaman berhenti sebagai kosong. */
export const NO_SPEECH_MS = 30000;

export interface SilenceState {
  startedAt: number;
  hasSpoken: boolean;
  lastVoiceAt: number | null;
}

export function createSilenceState(now: number): SilenceState {
  return { startedAt: now, hasSpoken: false, lastVoiceAt: null };
}

export type SilenceDecision = 'continue' | 'stop' | 'no-speech' | 'max-duration';

/**
 * Satu sampel level audio pada waktu now. Berhenti hanya setelah
 * ada suara lalu hening penuh SILENCE_MS, agar jeda napas dan
 * mikir sebentar tidak memotong jawaban.
 */
export function recordAudioLevel(
  state: SilenceState,
  level: number,
  now: number
): { state: SilenceState; decision: SilenceDecision } {
  const isVoice = level >= VOICE_LEVEL_THRESHOLD;
  const next: SilenceState = isVoice
    ? { ...state, hasSpoken: true, lastVoiceAt: now }
    : state;
  if (now - state.startedAt >= MAX_RECORDING_MS) {
    return { state: next, decision: next.hasSpoken ? 'max-duration' : 'no-speech' };
  }
  if (!next.hasSpoken) {
    return { state: next, decision: now - state.startedAt >= NO_SPEECH_MS ? 'no-speech' : 'continue' };
  }
  if (!isVoice && next.lastVoiceAt !== null && now - next.lastVoiceAt >= SILENCE_MS) {
    return { state: next, decision: 'stop' };
  }
  return { state: next, decision: 'continue' };
}

/** RMS dari sampel time-domain AnalyserNode, 0 sampai kira-kira 1. */
export function audioLevelRms(samples: Uint8Array): number {
  if (samples.length === 0) return 0;
  let sum = 0;
  for (const sample of samples) {
    const centered = (sample - 128) / 128;
    sum += centered * centered;
  }
  return Math.sqrt(sum / samples.length);
}
