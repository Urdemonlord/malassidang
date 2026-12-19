import type { PersonaGender, VoiceError } from './types';
import { audioLevelRms, createSilenceState, MAX_RECORDING_MS, recordAudioLevel } from './auto-voice';

// ---------------------------------------------------------------------------
// Logika murni, bisa dites tanpa browser
// ---------------------------------------------------------------------------

/**
 * Pecah teks jadi potongan pendek per kalimat untuk TTS.
 * Chrome memotong utterance panjang dan berhenti di tengah pada teks
 * di atas kira-kira 15 detik. Potongan pendek yang diantrekan aman.
 */
export function splitSentences(text: string, maxLength = 180): string[] {
  const clean = text.replace(/\s+/g, ' ').trim();
  if (!clean) return [];

  const sentences = clean.match(/[^.!?…]+[.!?…]+["'”’)\]]*\s*|[^.!?…]+$/g) ?? [clean];
  const chunks: string[] = [];

  for (const raw of sentences) {
    let rest = raw.trim();
    while (rest.length > maxLength) {
      // Potong di koma atau spasi terakhir sebelum batas, jangan di tengah kata.
      let cut = rest.lastIndexOf(', ', maxLength);
      if (cut < maxLength * 0.4) cut = rest.lastIndexOf(' ', maxLength);
      if (cut <= 0) cut = maxLength;
      chunks.push(rest.slice(0, cut + 1).trim());
      rest = rest.slice(cut + 1).trim();
    }
    if (rest) chunks.push(rest);
  }
  return chunks.filter(Boolean);
}

/**
 * Potongan TTS untuk generate paralel. Sintesis Edge sebanding
 * panjang teks, teks utuh 380 karakter terukur 12 detik. Kalimat
 * pertama diputar begitu siap, sisanya digenerate bersamaan.
 * Potongan pertama dibuat pendek agar suara cepat mulai.
 */
export function splitTtsChunks(text: string): string[] {
  const sentences = splitSentences(text, 160);
  if (sentences.length === 0) return [];
  const first = sentences[0];
  if (first.length > 70) {
    const cut = first.indexOf(', ', 20);
    if (cut > 0 && cut < 70) {
      return [first.slice(0, cut + 1), first.slice(cut + 2), ...sentences.slice(1)].filter(Boolean);
    }
  }
  return sentences;
}

/** Pilih voice Indonesia terbaik dari daftar yang sudah termuat. */
export function pickIndonesianVoice(
  voices: SpeechSynthesisVoice[]
): SpeechSynthesisVoice | null {
  const priorities: ((v: SpeechSynthesisVoice) => boolean)[] = [
    (v) => v.lang === 'id-ID' && !v.localService,
    (v) => v.lang === 'id-ID',
    (v) => v.lang.toLowerCase().startsWith('id'),
    (v) => v.lang === 'in-ID',
    (v) => v.lang.toLowerCase().startsWith('in'),
    (v) => v.name.toLowerCase().includes('indonesia'),
  ];
  for (const check of priorities) {
    const voice = voices.find(check);
    if (voice) return voice;
  }
  return null;
}

/** Pesan Indonesia yang jelas untuk tiap error SpeechRecognition. */
export function micErrorMessage(code: string): string {
  switch (code) {
    case 'not-allowed':
    case 'service-not-allowed':
      return 'Izin mikrofon ditolak. Ketuk ikon gembok di alamat browser, izinkan mikrofon untuk situs ini, lalu tekan Mic lagi. Atau jawab dengan teks.';
    case 'no-speech':
      return 'Suara tidak terdengar. Dekatkan HP, bicara lebih keras, atau jawab dengan teks.';
    case 'network':
      return 'Pengenalan suara butuh internet dan koneksinya gagal. Periksa koneksi, lalu tekan Mic lagi, atau jawab dengan teks.';
    case 'audio-capture':
      return 'Mikrofon tidak ditemukan atau sedang dipakai aplikasi lain. Tutup aplikasi lain itu, lalu tekan Mic lagi, atau jawab dengan teks.';
    case 'language-not-supported':
      return 'Browser ini tidak mendukung pengenalan suara Bahasa Indonesia. Jawab dengan teks.';
    case 'aborted':
      return 'Pengenalan suara terhenti. Tekan Mic untuk mencoba lagi, atau jawab dengan teks.';
    default:
      return `Pengenalan suara gagal (${code}). Tekan Mic untuk mencoba lagi, atau jawab dengan teks.`;
  }
}

/** Error mic yang menghentikan sesi, bukan sekadar peringatan. */
export function isFatalMicError(code: string): boolean {
  return ['not-allowed', 'service-not-allowed', 'network', 'audio-capture', 'language-not-supported'].includes(code);
}

// ---------------------------------------------------------------------------
// Dukungan browser
// ---------------------------------------------------------------------------

export function isVoiceSupported(): { tts: boolean; stt: boolean; recorder: boolean } {
  if (typeof window === 'undefined') return { tts: false, stt: false, recorder: false };
  return {
    tts: 'speechSynthesis' in window,
    stt: 'SpeechRecognition' in window || 'webkitSpeechRecognition' in window,
    // Jalur utama input suara: rekaman + transkrip server.
    // SpeechRecognition hanya cadangan bila MediaRecorder tidak ada.
    recorder:
      typeof MediaRecorder !== 'undefined' &&
      Boolean(navigator.mediaDevices?.getUserMedia),
  };
}

// ---------------------------------------------------------------------------
// TTS
// ---------------------------------------------------------------------------

export interface SpeakCallbacks {
  onStart?: () => void;
  onEnd?: () => void;
  onError?: (message: string) => void;
}

let speakGeneration = 0;
let audioContext: AudioContext | null = null;

/**
 * Buka kunci audio di dalam gesture pengguna, misalnya tap
 * "Mulai Simulasi". Chrome Android memblokir speechSynthesis yang
 * dipanggil setelah fetch async tanpa gesture. Utterance kosong di
 * gesture yang sama membuat speak berikutnya, walau setelah fetch,
 * diizinkan. Sekalian muat daftar voice agar speak tidak menunggu.
 */
const TTS_ENDPOINT = 'https://api.meowlabs.id/sidang/tts';
const audioCache = new Map<string, { url: string; engine: string }>();
let sharedAudio: HTMLAudioElement | null = null;
let audioGeneration = 0;

function getSharedAudio(): HTMLAudioElement {
  if (!sharedAudio) {
    sharedAudio = new Audio();
    sharedAudio.preload = 'auto';
  }
  return sharedAudio;
}

export function unlockAudio(): void {
  if (typeof window === 'undefined') return;
  // Prime the shared Audio element inside the gesture so later
  // server MP3 playback, after fetch, is allowed on Android Chrome.
  try {
    const audio = getSharedAudio();
    audio.src =
      'data:audio/wav;base64,UklGRiQAAABXQVZFZm10IBAAAAABAAEAQB8AAIA+AAACABAAZGF0YQAAAAA=';
    void audio.play().catch(() => undefined);
  } catch {
    // Priming is best effort.
  }
  try {
    const Ctx = window.AudioContext || (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (Ctx) {
      audioContext = audioContext ?? new Ctx();
      if (audioContext.state === 'suspended') void audioContext.resume();
    }
  } catch {
    // AudioContext hanya pengaman tambahan, bukan syarat.
  }
  if (!('speechSynthesis' in window)) return;
  window.speechSynthesis.getVoices();
  const unlock = new SpeechSynthesisUtterance(' ');
  unlock.volume = 0;
  unlock.lang = 'id-ID';
  window.speechSynthesis.speak(unlock);
}

/**
 * Bacakan teks Bahasa Indonesia. Status berbicara mengikuti event
 * onstart/onend/onerror asli utterance, bukan tebakan.
 * Mengembalikan true bila suara benar-benar mulai.
 */
function speakWithBrowser(text: string, callbacks: SpeakCallbacks = {}, gender: PersonaGender = 'female'): Promise<boolean> {
  const chunks = splitSentences(text);
  if (typeof window === 'undefined' || !('speechSynthesis' in window)) {
    callbacks.onError?.('Browser ini tidak mendukung suara penguji. Baca pertanyaan di kartu, atau coba Chrome.');
    return Promise.resolve(false);
  }
  if (chunks.length === 0) return Promise.resolve(false);

  const generation = ++speakGeneration;
  const synth = window.speechSynthesis;
  const wasSpeaking = synth.speaking || synth.pending;
  if (wasSpeaking) synth.cancel();

  return new Promise<boolean>((resolve) => {
    let started = false;
    let finished = 0;
    let settled = false;
    const settle = (ok: boolean) => {
      if (settled) return;
      settled = true;
      resolve(ok);
    };

    const queueChunks = () => {
      if (generation !== speakGeneration) {
        settle(false);
        return;
      }
      // Voice dipilih sinkron dari yang sudah termuat. Menunggu
      // voiceschanged di sini membunuh gesture dan menunda suara.
      const voice = pickIndonesianVoice(synth.getVoices());
      synth.resume();

      // Watchdog: utterance yang diblokir tidak pernah memicu onstart
      // maupun onerror. Tanpa ini UI mengira penguji berbicara selamanya.
      const watchdog = setTimeout(() => {
        if (!started && generation === speakGeneration) {
          callbacks.onError?.('Suara penguji tidak mulai. Tekan tombol Dengarkan pada kartu pertanyaan.');
          callbacks.onEnd?.();
          settle(false);
        }
      }, 2000);

      chunks.forEach((chunk, index) => {
        const utterance = new SpeechSynthesisUtterance(chunk);
        utterance.lang = 'id-ID';
        utterance.rate = 0.95;
        utterance.pitch = gender === 'male' ? 0.7 : 1;
        utterance.volume = 1;
        if (voice) utterance.voice = voice;

        utterance.onstart = () => {
          if (generation !== speakGeneration || started) return;
          started = true;
          clearTimeout(watchdog);
          callbacks.onStart?.();
        };
        utterance.onend = () => {
          if (generation !== speakGeneration) return;
          finished += 1;
          if (finished >= chunks.length) {
            callbacks.onEnd?.();
            settle(started);
          }
        };
        utterance.onerror = (event) => {
          if (generation !== speakGeneration) return;
          clearTimeout(watchdog);
          if (event.error === 'interrupted' || event.error === 'canceled') {
            callbacks.onEnd?.();
            settle(started);
            return;
          }
          callbacks.onError?.(`Suara penguji gagal (${event.error}). Tekan tombol Dengarkan untuk mencoba lagi.`);
          callbacks.onEnd?.();
          settle(false);
        };
        void index;
        synth.speak(utterance);
      });
    };

    // cancel() lalu speak() dalam tick yang sama membatalkan utterance
    // baru di Chrome. Beri jeda aman hanya bila memang ada yang dibatalkan,
    // agar tap manual Dengarkan tetap sinkron dengan gesture.
    if (wasSpeaking) setTimeout(queueChunks, 150);
    else queueChunks();
  });
}

/**
 * Bacakan teks Bahasa Indonesia. Utama: MP3 dari server Meow Labs,
 * diputar lewat elemen Audio. speechSynthesis browser di HP asli
 * Arya tidak pernah mulai, jadi itu hanya cadangan bila server gagal.
 * Status mengikuti event playing/ended/error asli elemen Audio,
 * auto-listen menunggu ended. Audio per teks di-cache di memori,
 * Dengarkan ulang tidak generate lagi.
 */
export async function speakIndonesian(
  text: string,
  callbacks: SpeakCallbacks = {},
  fetchImpl: typeof fetch = fetch,
  gender: PersonaGender = 'female'
): Promise<boolean> {
  const clean = text.replace(/\s+/g, ' ').trim();
  if (!clean || typeof window === 'undefined') return false;
  const generation = ++audioGeneration;
  stopBrowserSpeech();

  // Generate semua potongan kalimat paralel, putar berurutan.
  // Suara pertama mulai sesudah potongan pertama siap, bukan
  // menunggu seluruh pertanyaan selesai disintesis.
  const chunks = splitTtsChunks(clean.slice(0, 1000));
  const fetchChunk = async (chunk: string) => {
    const cacheKey = `${gender}:${chunk}`;
    const hit = audioCache.get(cacheKey);
    if (hit) return hit;
    const response = await fetchImpl(TTS_ENDPOINT, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ text: chunk, gender }),
    });
    if (!response.ok) throw new Error(`tts-${response.status}`);
    const blob = await response.blob();
    if (blob.size === 0) throw new Error('tts-empty');
    const entry = {
      url: URL.createObjectURL(blob),
      engine: response.headers?.get?.('x-tts-engine') || 'google',
    };
    if (audioCache.size >= 60) {
      const oldest = audioCache.keys().next().value;
      if (oldest) {
        URL.revokeObjectURL(audioCache.get(oldest)?.url as string);
        audioCache.delete(oldest);
      }
    }
    audioCache.set(cacheKey, entry);
    return entry;
  };
  const pending = chunks.map((chunk) => fetchChunk(chunk).catch(() => null));

  let started = false;
  for (let i = 0; i < pending.length; i += 1) {
    const entry = await pending[i];
    if (generation !== audioGeneration) return started;
    if (!entry) {
      if (!started) return speakWithBrowser(clean, callbacks, gender);
      continue;
    }
    const audio = getSharedAudio();
    const ok = await new Promise<boolean>((resolve) => {
      let settled = false;
      const settle = (v: boolean) => { if (!settled) { settled = true; resolve(v); } };
      audio.onplaying = () => {
        if (generation !== audioGeneration || started) return;
        started = true;
        callbacks.onStart?.();
      };
      audio.onended = () => settle(true);
      audio.onerror = () => settle(false);
      audio.src = entry.url;
      audio.currentTime = 0;
      const pitchDown = gender === 'male' && entry.engine !== 'edge';
      audio.playbackRate = pitchDown ? 0.78 : 1;
      const pitchAudio = audio as HTMLAudioElement & {
        preservesPitch?: boolean;
        webkitPreservesPitch?: boolean;
      };
      pitchAudio.preservesPitch = !pitchDown;
      pitchAudio.webkitPreservesPitch = !pitchDown;
      void audio.play().catch(() => settle(false));
      const guard = setInterval(() => {
        if (generation !== audioGeneration) { clearInterval(guard); settle(false); }
        if (settled) clearInterval(guard);
      }, 200);
    });
    if (generation !== audioGeneration) return started;
    if (!ok && !started) return speakWithBrowser(clean, callbacks, gender);
  }
  if (generation === audioGeneration) callbacks.onEnd?.();
  return started;
}

function stopBrowserSpeech(): void {
  speakGeneration += 1;
  if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
    window.speechSynthesis.cancel();
  }
}

/** Alias lama, tetap ada untuk pemakai lain. */
export function speak(text: string, _lang: string = 'id-ID'): Promise<void> {
  void _lang;
  return speakIndonesian(text).then(() => undefined);
}

export function stopAudio(): void {
  audioGeneration += 1;
  if (sharedAudio) {
    sharedAudio.pause();
    sharedAudio.removeAttribute('src');
    sharedAudio.load();
  }
  stopBrowserSpeech();
}

export function stopSpeaking(): void {
  stopAudio();
}

export function isSpeaking(): boolean {
  if (sharedAudio && !sharedAudio.paused && !sharedAudio.ended) return true;
  return typeof window !== 'undefined' && 'speechSynthesis' in window
    ? window.speechSynthesis.speaking
    : false;
}

export function isAudioPlaying(): boolean {
  return isSpeaking();
}

// ---------------------------------------------------------------------------
// Speech recognition
// ---------------------------------------------------------------------------

interface SpeechRecognitionInstance {
  continuous: boolean;
  interimResults: boolean;
  lang: string;
  maxAlternatives: number;
  onresult: ((event: SpeechRecognitionEventCustom) => void) | null;
  onerror: ((event: { error: string }) => void) | null;
  onend: (() => void) | null;
  onstart: (() => void) | null;
  start: () => void;
  stop: () => void;
  abort: () => void;
}

interface SpeechRecognitionEventCustom {
  results: {
    length: number;
    [index: number]: { isFinal: boolean; [index: number]: { transcript: string } };
  };
  resultIndex: number;
}

interface SpeechRecognitionConstructor {
  new (): SpeechRecognitionInstance;
}

declare global {
  interface Window {
    webkitSpeechRecognition: SpeechRecognitionConstructor;
    SpeechRecognition: SpeechRecognitionConstructor;
  }
}

export interface ListenCallbacks {
  /** Teks gabungan final + interim, tampil live di kotak jawaban. */
  onResult: (transcript: string, isFinal: boolean) => void;
  onError: (error: VoiceError) => void;
  onStart?: () => void;
  onEnd?: () => void;
}

interface ListenSession {
  recognition: SpeechRecognitionInstance;
  wantListening: boolean;
  finalTranscript: string;
  restarts: number;
}

let session: ListenSession | null = null;

/**
 * Minta izin mikrofon eksplisit sekali, agar prompt izin jelas muncul
 * saat pengguna menekan Mic, bukan gagal diam-diam di recognition.
 * Track langsung dihentikan, recognition yang merekam sesudahnya.
 */
export async function requestMicPermission(): Promise<void> {
  if (!navigator.mediaDevices?.getUserMedia) return;
  const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
  stream.getTracks().forEach((track) => track.stop());
}

export function startListening(callbacks: ListenCallbacks): void {
  if (typeof window === 'undefined') return;
  const Ctor = window.SpeechRecognition || window.webkitSpeechRecognition;
  if (!Ctor) {
    callbacks.onError({
      type: 'NOT_SUPPORTED',
      message: 'Browser ini tidak mendukung input suara. Jawab dengan teks, atau buka di Chrome.',
      fallbackAvailable: true,
    });
    callbacks.onEnd?.();
    return;
  }

  // Instance baru tiap sesi. Instance lama yang dipakai ulang melempar
  // InvalidStateError di Chrome Android setelah sesi sebelumnya.
  stopListening();

  const recognition = new Ctor();
  recognition.continuous = true;
  recognition.interimResults = true;
  recognition.lang = 'id-ID';
  recognition.maxAlternatives = 1;

  const current: ListenSession = {
    recognition,
    wantListening: true,
    finalTranscript: '',
    restarts: 0,
  };
  session = current;

  recognition.onstart = () => {
    if (session === current) callbacks.onStart?.();
  };

  recognition.onresult = (event) => {
    if (session !== current) return;
    let interim = '';
    for (let i = event.resultIndex; i < event.results.length; i++) {
      const result = event.results[i];
      if (result.isFinal) current.finalTranscript += result[0].transcript;
      else interim += result[0].transcript;
    }
    const text = (current.finalTranscript + interim).trim();
    callbacks.onResult(text, interim === '' && current.finalTranscript !== '');
  };

  recognition.onerror = (event) => {
    if (session !== current) return;
    // aborted karena pengguna menekan Berhenti bukan error.
    if (event.error === 'aborted' && !current.wantListening) return;
    callbacks.onError({
      type: event.error === 'not-allowed' || event.error === 'service-not-allowed'
        ? 'PERMISSION_DENIED'
        : 'RECOGNITION_ERROR',
      message: micErrorMessage(event.error),
      fallbackAvailable: true,
    });
    if (isFatalMicError(event.error)) current.wantListening = false;
  };

  recognition.onend = () => {
    if (session !== current) return;
    // Chrome Android menghentikan recognition sendiri setelah jeda.
    // Selama pengguna belum menekan Berhenti, mulai lagi agar jawaban
    // panjang tidak terpotong dan status UI tetap jujur.
    if (current.wantListening && current.restarts < 20) {
      current.restarts += 1;
      setTimeout(() => {
        if (session !== current || !current.wantListening) return;
        try {
          recognition.start();
        } catch {
          current.wantListening = false;
          session = null;
          callbacks.onEnd?.();
        }
      }, 250);
      return;
    }
    session = null;
    callbacks.onEnd?.();
  };

  try {
    recognition.start();
  } catch {
    session = null;
    callbacks.onError({
      type: 'RECOGNITION_ERROR',
      message: 'Mikrofon gagal dimulai. Tekan Mic untuk mencoba lagi, atau jawab dengan teks.',
      fallbackAvailable: true,
    });
    callbacks.onEnd?.();
  }
}

export function stopListening(): void {
  if (!session) return;
  const current = session;
  session = null;
  current.wantListening = false;
  try {
    current.recognition.stop();
  } catch {
    // Sudah berhenti, tidak apa-apa.
  }
}

export function abortListening(): void {
  if (!session) return;
  const current = session;
  session = null;
  current.wantListening = false;
  try {
    current.recognition.abort();
  } catch {
    // Sudah berhenti, tidak apa-apa.
  }
}

// ---------------------------------------------------------------------------
// Rekaman + transkrip server, jalur utama input suara.
// SpeechRecognition browser tidak memasukkan suara Arya di HP-nya,
// jadi jawaban direkam MediaRecorder lalu ditranskrip Whisper di
// server Meow Labs. Rekaman tidak disimpan.
// ---------------------------------------------------------------------------

const STT_ENDPOINT = 'https://api.meowlabs.id/sidang/stt';

export interface RecordCallbacks {
  onStart?: () => void;
  /** Level suara asli 0..1 dari AnalyserNode, untuk waveform. */
  onLevel?: (level: number) => void;
  onTranscribing?: () => void;
  onResult: (transcript: string) => void;
  onError: (error: VoiceError) => void;
  onEnd?: () => void;
}

export interface RecordDeps {
  fetchImpl?: typeof fetch;
  getUserMedia?: (constraints: MediaStreamConstraints) => Promise<MediaStream>;
  MediaRecorderCtor?: typeof MediaRecorder;
  AudioContextCtor?: typeof AudioContext;
  now?: () => number;
}

interface RecordSession {
  stream: MediaStream;
  recorder: MediaRecorder;
  chunks: Blob[];
  mimeType: string;
  callbacks: RecordCallbacks;
  fetchImpl: typeof fetch;
  analyser: AnalyserNode | null;
  audioCtx: AudioContext | null;
  levelTimer: ReturnType<typeof setInterval> | null;
  silence: ReturnType<typeof createSilenceState>;
  now: () => number;
  finishing: boolean;
  cancelled: boolean;
  deps: RecordDeps;
  noSpeechRestarts: number;
  abortController: AbortController | null;
  manualTimer: ReturnType<typeof setTimeout> | null;
  ended: boolean;
}

let recordSession: RecordSession | null = null;
// Generation token: cancel atau start baru membatalkan start yang
// izin mic-nya masih pending. Stream yang datang terlambat
// langsung dihentikan, tidak bocor dan tidak merekam diam-diam.
let recordGeneration = 0;

export function isRecording(): boolean {
  return recordSession !== null && !recordSession.finishing;
}

function pickRecorderMimeType(Ctor: typeof MediaRecorder): string {
  const candidates = [
    'audio/webm;codecs=opus',
    'audio/webm',
    'audio/mp4',
    'audio/ogg;codecs=opus',
  ];
  for (const candidate of candidates) {
    try {
      if (Ctor.isTypeSupported?.(candidate)) return candidate;
    } catch {
      // Lanjut ke kandidat berikutnya.
    }
  }
  return '';
}

async function blobToBase64(blob: Blob): Promise<string> {
  const buffer = new Uint8Array(await blob.arrayBuffer());
  let binary = '';
  const step = 0x8000;
  for (let i = 0; i < buffer.length; i += step) {
    binary += String.fromCharCode(...buffer.subarray(i, i + step));
  }
  return btoa(binary);
}

function endRecordOnce(current: RecordSession): void {
  if (current.ended) return;
  current.ended = true;
  current.callbacks.onEnd?.();
}

function cleanupRecordSession(current: RecordSession, keepRef = false): void {
  if (current.levelTimer) clearInterval(current.levelTimer);
  current.levelTimer = null;
  if (current.manualTimer) clearTimeout(current.manualTimer);
  current.manualTimer = null;
  current.stream.getTracks().forEach((track) => track.stop());
  if (current.audioCtx) void current.audioCtx.close().catch(() => undefined);
  current.audioCtx = null;
  if (!keepRef && recordSession === current) recordSession = null;
}

async function transcribeRecording(current: RecordSession): Promise<void> {
  const { callbacks } = current;
  try {
    const blob = new Blob(current.chunks, { type: current.mimeType || 'audio/webm' });
    if (blob.size === 0) throw new Error('empty');
    if (current.cancelled) return;
    callbacks.onTranscribing?.();
    const audio = await blobToBase64(blob);
    if (current.cancelled) return;
    const controller = new AbortController();
    current.abortController = controller;
    const response = await current.fetchImpl(STT_ENDPOINT, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ audio, mimeType: current.mimeType || 'audio/webm' }),
      signal: controller.signal,
    });
    // Mute atau sesi berakhir saat transkrip berjalan: hasil yang
    // datang terlambat dibuang, tidak masuk kotak, tidak auto-send.
    if (current.cancelled) return;
    const data = (await response.json().catch(() => null)) as
      | { text?: string; error?: string }
      | null;
    if (current.cancelled) return;
    if (!response.ok || typeof data?.text !== 'string' || !data.text.trim()) {
      callbacks.onError({
        type: 'RECOGNITION_ERROR',
        message:
          data?.error ||
          'Transkrip jawaban gagal. Coba lagi, atau jawab dengan teks.',
        fallbackAvailable: true,
      });
      return;
    }
    if (!current.cancelled) callbacks.onResult(data.text.trim());
  } catch {
    if (current.cancelled) return;
    callbacks.onError({
      type: 'RECOGNITION_ERROR',
      message: 'Transkrip jawaban gagal. Periksa koneksi, coba lagi, atau jawab dengan teks.',
      fallbackAvailable: true,
    });
  } finally {
    current.abortController = null;
    if (recordSession === current) recordSession = null;
    endRecordOnce(current);
  }
}

/** Berhenti merekam dan transkrip. Dipakai tombol Berhenti dan deteksi hening. */
export function finishRecording(): void {
  const current = recordSession;
  if (!current || current.finishing) return;
  current.finishing = true;
  if (current.levelTimer) clearInterval(current.levelTimer);
  current.levelTimer = null;
  current.callbacks.onLevel?.(0);
  const done = () => {
    // Referensi sesi dipertahankan selama transkrip agar
    // cancelRecording bisa membatalkan fetch STT-nya.
    cleanupRecordSession(current, true);
    void transcribeRecording(current);
  };
  if (current.recorder.state === 'inactive') {
    done();
    return;
  }
  current.recorder.onstop = done;
  try {
    current.recorder.stop();
  } catch {
    done();
  }
}

/** Batalkan rekaman tanpa transkrip. Mute, jeda, mengetik, akhiri sesi. */
export function cancelRecording(): void {
  // Batalkan juga start yang izin mic-nya masih pending.
  recordGeneration += 1;
  const current = recordSession;
  if (!current) return;
  current.cancelled = true;
  current.abortController?.abort();
  current.finishing = true;
  if (current.levelTimer) clearInterval(current.levelTimer);
  current.levelTimer = null;
  current.recorder.onstop = null;
  try {
    if (current.recorder.state !== 'inactive') current.recorder.stop();
  } catch {
    // Sudah berhenti.
  }
  cleanupRecordSession(current);
  current.callbacks.onLevel?.(0);
  endRecordOnce(current);
}


/**
 * 30 detik tanpa suara: jangan berhenti total diam-diam. Beri
 * pesan jelas dan nyalakan mic sekali lagi. Kedua kalinya tetap
 * diam, berhenti dengan pesan dan arahan jawab teks.
 */
function handleNoSpeech(current: RecordSession): void {
  const { callbacks, deps, noSpeechRestarts } = current;
  current.cancelled = true;
  current.finishing = true;
  if (current.levelTimer) clearInterval(current.levelTimer);
  current.levelTimer = null;
  current.recorder.onstop = null;
  try {
    if (current.recorder.state !== 'inactive') current.recorder.stop();
  } catch {
    // Sudah berhenti.
  }
  cleanupRecordSession(current);
  callbacks.onLevel?.(0);
  if (noSpeechRestarts < 1) {
    callbacks.onError({
      type: 'RECOGNITION_ERROR',
      message: 'Mic belum menangkap suara. Mic dinyalakan lagi sekali, bicara sekarang, atau jawab dengan teks.',
      fallbackAvailable: true,
    });
    void startRecording(callbacks, deps, noSpeechRestarts + 1);
    return;
  }
  callbacks.onError({
    type: 'RECOGNITION_ERROR',
    message: 'Suara tetap tidak terdengar. Dekatkan HP, bicara lebih keras, tekan Mic untuk mencoba lagi, atau jawab dengan teks.',
    fallbackAvailable: true,
  });
  endRecordOnce(current);
}

export async function startRecording(
  callbacks: RecordCallbacks,
  deps: RecordDeps = {},
  noSpeechRestarts = 0
): Promise<void> {
  const Ctor = deps.MediaRecorderCtor ?? (typeof MediaRecorder !== 'undefined' ? MediaRecorder : undefined);
  const getUserMedia =
    deps.getUserMedia ??
    (navigator.mediaDevices?.getUserMedia
      ? navigator.mediaDevices.getUserMedia.bind(navigator.mediaDevices)
      : undefined);
  if (!Ctor || !getUserMedia) {
    callbacks.onError({
      type: 'NOT_SUPPORTED',
      message: 'Browser ini tidak mendukung rekaman suara. Jawab dengan teks, atau buka di Chrome.',
      fallbackAvailable: true,
    });
    callbacks.onEnd?.();
    return;
  }
  cancelRecording();
  const generation = ++recordGeneration;

  let stream: MediaStream;
  try {
    stream = await getUserMedia({
      audio: { echoCancellation: true, noiseSuppression: true },
    });
  } catch {
    if (generation !== recordGeneration) return;
    callbacks.onError({
      type: 'PERMISSION_DENIED',
      message:
        'Izin mikrofon ditolak. Ketuk ikon gembok di alamat browser, izinkan mikrofon untuk situs ini, lalu tekan Mic lagi. Atau jawab dengan teks.',
      fallbackAvailable: true,
    });
    callbacks.onEnd?.();
    return;
  }
  if (generation !== recordGeneration) {
    // Dibatalkan atau digantikan start lain saat izin pending.
    stream.getTracks().forEach((track) => track.stop());
    return;
  }

  const mimeType = pickRecorderMimeType(Ctor);
  const recorder = mimeType ? new Ctor(stream, { mimeType }) : new Ctor(stream);
  const now = deps.now ?? Date.now;
  const current: RecordSession = {
    stream,
    recorder,
    chunks: [],
    mimeType: recorder.mimeType || mimeType || 'audio/webm',
    callbacks,
    fetchImpl: deps.fetchImpl ?? fetch,
    analyser: null,
    audioCtx: null,
    levelTimer: null,
    silence: createSilenceState(now()),
    now,
    finishing: false,
    cancelled: false,
    deps,
    noSpeechRestarts,
    abortController: null,
    manualTimer: null,
    ended: false,
  };
  recordSession = current;

  recorder.ondataavailable = (event) => {
    if (event.data && event.data.size > 0) current.chunks.push(event.data);
  };
  recorder.onerror = () => {
    if (recordSession !== current || current.cancelled) return;
    cleanupRecordSession(current);
    callbacks.onError({
      type: 'RECOGNITION_ERROR',
      message: 'Rekaman gagal. Tekan Mic untuk mencoba lagi, atau jawab dengan teks.',
      fallbackAvailable: true,
    });
    endRecordOnce(current);
  };

  // Level suara asli dari AnalyserNode menggerakkan waveform dan
  // deteksi hening. AudioContext baru sering lahir suspended dan
  // analyser-nya membaca hening palsu, jadi resume dulu dan tunggu.
  // Tetap suspended berarti tanpa deteksi hening: rekaman jalan,
  // user menekan Berhenti sendiri, batas maksimal tetap menjaga.
  let analyserReady = false;
  try {
    const Ctx =
      deps.AudioContextCtor ??
      window.AudioContext ??
      (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (Ctx) {
      const audioCtx = new Ctx();
      current.audioCtx = audioCtx;
      if (audioCtx.state === 'suspended' && typeof audioCtx.resume === 'function') {
        await Promise.race([
          audioCtx.resume().catch(() => undefined),
          new Promise((resolve) => setTimeout(resolve, 1500)),
        ]);
      }
      if (generation !== recordGeneration || current.cancelled) {
        stream.getTracks().forEach((track) => track.stop());
        void audioCtx.close().catch(() => undefined);
        if (recordSession === current) recordSession = null;
        return;
      }
      if (!audioCtx.state || audioCtx.state === 'running') {
        const source = audioCtx.createMediaStreamSource(stream);
        const analyser = audioCtx.createAnalyser();
        analyser.fftSize = 2048;
        source.connect(analyser);
        current.analyser = analyser;
        analyserReady = true;
        const samples = new Uint8Array(analyser.fftSize);
        current.levelTimer = setInterval(() => {
          if (recordSession !== current || current.finishing) return;
          analyser.getByteTimeDomainData(samples);
          const level = audioLevelRms(samples);
          callbacks.onLevel?.(Math.min(1, level * 4));
          const { state, decision } = recordAudioLevel(current.silence, level, current.now());
          current.silence = state;
          if (decision === 'stop' || decision === 'max-duration') {
            finishRecording();
          } else if (decision === 'no-speech') {
            handleNoSpeech(current);
          }
        }, 100);
      }
    }
  } catch {
    current.analyser = null;
    analyserReady = false;
  }
  if (!analyserReady) {
    current.manualTimer = setTimeout(() => finishRecording(), MAX_RECORDING_MS);
  }

  try {
    recorder.start(250);
  } catch {
    cleanupRecordSession(current);
    callbacks.onError({
      type: 'RECOGNITION_ERROR',
      message: 'Mikrofon gagal dimulai. Tekan Mic untuk mencoba lagi, atau jawab dengan teks.',
      fallbackAvailable: true,
    });
    callbacks.onEnd?.();
    return;
  }
  callbacks.onStart?.();
}
