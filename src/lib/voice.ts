import type { VoiceError } from './types';

// Flag to track if voices have been loaded
let voicesLoaded = false;
let cachedIndonesianVoice: SpeechSynthesisVoice | null = null;

/**
 * Load and cache Indonesian voice
 */
async function loadIndonesianVoice(): Promise<SpeechSynthesisVoice | null> {
  if (cachedIndonesianVoice) return cachedIndonesianVoice;
  if (!('speechSynthesis' in window)) return null;

  return new Promise((resolve) => {
    const checkVoices = () => {
      const voices = window.speechSynthesis.getVoices();
      if (voices.length === 0) return false;

      // Find Indonesian voice with priority
      const indonesianVoice = voices.find(v => v.lang === 'id-ID') ||
        voices.find(v => v.lang.startsWith('id')) ||
        voices.find(v => v.lang === 'in-ID') ||
        voices.find(v => v.lang.startsWith('in')) ||
        voices.find(v => v.name.toLowerCase().includes('indonesia'));

      if (indonesianVoice) {
        cachedIndonesianVoice = indonesianVoice;
        console.log('Found Indonesian voice:', indonesianVoice.name, indonesianVoice.lang);
      } else {
        console.log('No Indonesian voice found. Available:', voices.map(v => `${v.name}(${v.lang})`).slice(0, 10));
      }
      
      voicesLoaded = true;
      resolve(cachedIndonesianVoice);
      return true;
    };

    // Try immediately
    if (checkVoices()) return;

    // Wait for voices to load
    window.speechSynthesis.onvoiceschanged = () => {
      checkVoices();
    };

    // Fallback timeout
    setTimeout(() => {
      if (!voicesLoaded) {
        checkVoices();
        resolve(cachedIndonesianVoice);
      }
    }, 2000);
  });
}

/**
 * Text-to-Speech using Web Speech API with Indonesian voice
 * Falls back to default voice if Indonesian not available
 */
export async function speakIndonesian(text: string): Promise<void> {
  if (!('speechSynthesis' in window)) {
    console.error('Speech synthesis not supported');
    return;
  }

  // Stop any ongoing speech
  window.speechSynthesis.cancel();

  // Load Indonesian voice
  const indonesianVoice = await loadIndonesianVoice();

  return new Promise((resolve) => {
    const utterance = new SpeechSynthesisUtterance(text);
    
    // Set Indonesian language
    utterance.lang = 'id-ID';
    utterance.rate = 0.9;
    utterance.pitch = 1;
    utterance.volume = 1;

    // Use Indonesian voice if found
    if (indonesianVoice) {
      utterance.voice = indonesianVoice;
    }

    utterance.onend = () => resolve();
    utterance.onerror = (event) => {
      console.error('Speech error:', event.error);
      resolve();
    };

    // Chrome bug workaround: speech stops after ~15 seconds
    // Split long text and use resume trick
    const resumeInfinity = () => {
      if (window.speechSynthesis.speaking) {
        window.speechSynthesis.pause();
        window.speechSynthesis.resume();
        setTimeout(resumeInfinity, 10000);
      }
    };

    window.speechSynthesis.speak(utterance);
    setTimeout(resumeInfinity, 10000);
  });
}

/**
 * Stop audio/speech playback
 */
export function stopAudio(): void {
  if ('speechSynthesis' in window) {
    window.speechSynthesis.cancel();
  }
}

/**
 * Check if currently speaking
 */
export function isAudioPlaying(): boolean {
  if ('speechSynthesis' in window) {
    return window.speechSynthesis.speaking;
  }
  return false;
}

/**
 * Check if Web Speech API is supported
 */
export function isVoiceSupported(): {
  tts: boolean;
  stt: boolean;
} {
  if (typeof window === 'undefined') {
    return { tts: false, stt: false };
  }

  const tts = 'speechSynthesis' in window;
  const stt = 'webkitSpeechRecognition' in window || 'SpeechRecognition' in window;

  return { tts, stt };
}

/**
 * Get available voices, waiting for them to load if necessary
 */
function getVoicesAsync(): Promise<SpeechSynthesisVoice[]> {
  return new Promise((resolve) => {
    const voices = window.speechSynthesis.getVoices();
    if (voices.length > 0) {
      resolve(voices);
      return;
    }
    
    // Wait for voices to load
    window.speechSynthesis.onvoiceschanged = () => {
      resolve(window.speechSynthesis.getVoices());
    };
    
    // Fallback timeout
    setTimeout(() => {
      resolve(window.speechSynthesis.getVoices());
    }, 1000);
  });
}

/**
 * Find the best Indonesian voice
 */
function findIndonesianVoice(voices: SpeechSynthesisVoice[]): SpeechSynthesisVoice | null {
  // Priority order for Indonesian voices
  const priorities = [
    (v: SpeechSynthesisVoice) => v.lang === 'id-ID' && v.localService === false, // Cloud Indonesian
    (v: SpeechSynthesisVoice) => v.lang === 'id-ID', // Any id-ID
    (v: SpeechSynthesisVoice) => v.lang.startsWith('id'), // Any id-*
    (v: SpeechSynthesisVoice) => v.lang === 'in-ID', // Legacy Indonesian code
    (v: SpeechSynthesisVoice) => v.lang.startsWith('in'), // Any in-*
  ];
  
  for (const check of priorities) {
    const voice = voices.find(check);
    if (voice) return voice;
  }
  
  return null;
}

/**
 * Text-to-Speech: Speak text using Web Speech API with Indonesian voice
 */
export function speak(text: string, lang: string = 'id-ID'): Promise<void> {
  return new Promise(async (resolve, reject) => {
    if (!('speechSynthesis' in window)) {
      reject({
        type: 'NOT_SUPPORTED',
        message: 'Browser Anda tidak mendukung Text-to-Speech. Gunakan Chrome atau Edge.',
        fallbackAvailable: true,
      } as VoiceError);
      return;
    }

    // Cancel any ongoing speech
    window.speechSynthesis.cancel();

    const utterance = new SpeechSynthesisUtterance(text);
    utterance.lang = lang;
    utterance.rate = 0.95; // Slightly slower for clarity
    utterance.pitch = 1;
    utterance.volume = 1;

    // Wait for voices and find Indonesian voice
    const voices = await getVoicesAsync();
    const indonesianVoice = findIndonesianVoice(voices);
    
    if (indonesianVoice) {
      utterance.voice = indonesianVoice;
      console.log('Using Indonesian voice:', indonesianVoice.name, indonesianVoice.lang);
    } else {
      console.log('No Indonesian voice found, using default. Available voices:', 
        voices.map(v => `${v.name} (${v.lang})`).join(', '));
    }

    utterance.onend = () => resolve();
    utterance.onerror = (event) => {
      // Don't reject on 'interrupted' error (happens when speech is cancelled)
      if (event.error === 'interrupted' || event.error === 'canceled') {
        resolve();
        return;
      }
      reject({
        type: 'SYNTHESIS_ERROR',
        message: `Gagal memutar suara: ${event.error}`,
        fallbackAvailable: true,
      } as VoiceError);
    };

    window.speechSynthesis.speak(utterance);
  });
}

/**
 * Stop any ongoing speech
 */
export function stopSpeaking(): void {
  if ('speechSynthesis' in window) {
    window.speechSynthesis.cancel();
  }
}

/**
 * Check if currently speaking
 */
export function isSpeaking(): boolean {
  if ('speechSynthesis' in window) {
    return window.speechSynthesis.speaking;
  }
  return false;
}

// Speech Recognition types
interface SpeechRecognitionInstance {
  continuous: boolean;
  interimResults: boolean;
  lang: string;
  onresult: ((event: SpeechRecognitionEventCustom) => void) | null;
  onerror: ((event: SpeechRecognitionErrorEventCustom) => void) | null;
  onend: (() => void) | null;
  start: () => void;
  stop: () => void;
  abort: () => void;
}

interface SpeechRecognitionEventCustom {
  results: SpeechRecognitionResultListCustom;
  resultIndex: number;
}

interface SpeechRecognitionResultListCustom {
  length: number;
  item(index: number): SpeechRecognitionResultCustom;
  [index: number]: SpeechRecognitionResultCustom;
}

interface SpeechRecognitionResultCustom {
  isFinal: boolean;
  length: number;
  item(index: number): SpeechRecognitionAlternativeCustom;
  [index: number]: SpeechRecognitionAlternativeCustom;
}

interface SpeechRecognitionAlternativeCustom {
  transcript: string;
  confidence: number;
}

interface SpeechRecognitionErrorEventCustom {
  error: string;
  message: string;
}

// Constructor type for SpeechRecognition
interface SpeechRecognitionConstructor {
  new (): SpeechRecognitionInstance;
}

declare global {
  interface Window {
    webkitSpeechRecognition: SpeechRecognitionConstructor;
    SpeechRecognition: SpeechRecognitionConstructor;
  }
}

let recognition: SpeechRecognitionInstance | null = null;

/**
 * Create Speech Recognition instance
 */
function createRecognition(): SpeechRecognitionInstance | null {
  if (typeof window === 'undefined') return null;

  const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
  if (!SpeechRecognition) return null;

  const instance = new SpeechRecognition() as SpeechRecognitionInstance;
  instance.continuous = true;
  instance.interimResults = true;
  instance.lang = 'id-ID';

  return instance;
}

/**
 * Start listening for speech
 */
export function startListening(
  onResult: (transcript: string, isFinal: boolean) => void,
  onError: (error: VoiceError) => void,
  onEnd?: () => void
): void {
  if (!recognition) {
    recognition = createRecognition();
  }

  if (!recognition) {
    onError({
      type: 'NOT_SUPPORTED',
      message: 'Browser Anda tidak mendukung Speech Recognition. Gunakan Chrome atau Edge.',
      fallbackAvailable: true,
    });
    return;
  }

  recognition.onresult = (event: SpeechRecognitionEventCustom) => {
    let finalTranscript = '';
    let interimTranscript = '';

    for (let i = event.resultIndex; i < event.results.length; i++) {
      const result = event.results[i];
      if (result.isFinal) {
        finalTranscript += result[0].transcript;
      } else {
        interimTranscript += result[0].transcript;
      }
    }

    if (finalTranscript) {
      onResult(finalTranscript, true);
    } else if (interimTranscript) {
      onResult(interimTranscript, false);
    }
  };

  recognition.onerror = (event: SpeechRecognitionErrorEventCustom) => {
    // Ignore "no-speech" error - this is normal when user hasn't spoken yet
    if (event.error === 'no-speech' || event.error === 'aborted') {
      return;
    }
    
    if (event.error === 'not-allowed') {
      onError({
        type: 'PERMISSION_DENIED',
        message: 'Izin mikrofon ditolak. Aktifkan izin mikrofon di browser Anda.',
        fallbackAvailable: true,
      });
    } else {
      onError({
        type: 'RECOGNITION_ERROR',
        message: `Gagal mengenali suara: ${event.error}`,
        fallbackAvailable: true,
      });
    }
  };

  recognition.onend = () => {
    onEnd?.();
  };

  try {
    recognition.start();
  } catch {
    onError({
      type: 'RECOGNITION_ERROR',
      message: 'Gagal memulai pengenalan suara.',
      fallbackAvailable: true,
    });
  }
}

/**
 * Stop listening for speech
 */
export function stopListening(): void {
  if (recognition) {
    recognition.stop();
  }
}

/**
 * Abort listening (immediately stop without waiting for results)
 */
export function abortListening(): void {
  if (recognition) {
    recognition.abort();
  }
}
