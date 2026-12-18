// ==================== EXAMINER PERSONA ====================
/** Gender suara penguji: laki-laki suara laki-laki, perempuan suara perempuan. */
export type PersonaGender = 'male' | 'female';

export interface ExaminerPersona {
  id: string;
  name: string;
  /** Opsional hanya untuk persona custom lama di localStorage. */
  gender?: PersonaGender;
  description: string;
  avatar: string;
  type: 'galak' | 'ramah' | 'detail' | 'random' | 'custom';
  systemPrompt: string;
  isCustom: boolean;
  createdAt: string;
  updatedAt: string;
}

// ==================== MESSAGE ====================
export interface Message {
  id: string;
  role: 'user' | 'assistant' | 'system';
  content: string;
  timestamp: string;
  isVoice?: boolean;
}

// ==================== SIMULATION SESSION ====================
export interface SimulationSession {
  id: string;
  personaId: string;
  personaName: string;
  thesisTitle: string;
  thesisAbstract: string;
  fieldOfStudy: string;
  modelId: string;
  messages: Message[];
  duration: number; // in seconds
  feedback?: SessionFeedback;
  createdAt: string;
  completedAt?: string;
}

export interface SessionFeedback {
  overallScore: number; // 1-100, ignored when evaluationFailed is true
  strengths: string[];
  improvements: string[];
  summary: string;
  evaluationFailed?: boolean;
}

// ==================== DOCUMENT REVIEW ====================
export interface DocumentReview {
  id: string;
  documentName: string;
  documentText: string;
  feedback: ReviewFeedback[];
  createdAt: string;
}

export interface ReviewFeedback {
  category: 'structure' | 'argument' | 'methodology' | 'citation' | 'general';
  severity: 'info' | 'warning' | 'error';
  message: string;
  suggestion: string;
  section?: string;
}

// ==================== BANK SOAL ====================
export interface BankSoalQuestion {
  id: string;
  fieldOfStudy: string;
  category: 'metodologi' | 'teori' | 'hasil' | 'saran' | 'umum';
  question: string;
  tips: string;
  exampleAnswer: string;
}

// ==================== AI MODEL ====================
export interface AIModel {
  id: string;
  name: string;
  description: string;
  provider: string;
  contextLength: number;
  isFree: boolean;
}

// ==================== VOICE SESSION ====================
export interface VoiceSessionState {
  isListening: boolean;
  isSpeaking: boolean;
  transcript: string;
  error: string | null;
}

// ==================== ERROR TYPES ====================
export type APIErrorType =
  | 'NETWORK_ERROR'
  | 'TIMEOUT_ERROR'
  | 'AUTH_ERROR'
  | 'RATE_LIMIT_ERROR'
  | 'INVALID_REQUEST_ERROR'
  | 'SERVER_ERROR'
  | 'UNKNOWN_ERROR';

export interface APIError {
  type: APIErrorType;
  message: string;
  originalError?: unknown;
  retryable: boolean;
}

export interface VoiceError {
  type: 'NOT_SUPPORTED' | 'PERMISSION_DENIED' | 'RECOGNITION_ERROR' | 'SYNTHESIS_ERROR';
  message: string;
  fallbackAvailable: boolean;
}

export interface DocumentError {
  type: 'INVALID_FORMAT' | 'EMPTY_CONTENT' | 'TOO_LARGE' | 'PARSE_ERROR';
  message: string;
}

// ==================== VALIDATION ====================
export interface ValidationError {
  field: string;
  message: string;
}

export interface ValidationResult {
  isValid: boolean;
  errors: ValidationError[];
}

// ==================== OPENROUTER ====================
export interface OpenRouterRequest {
  model: string;
  messages: Array<{
    role: 'user' | 'assistant' | 'system';
    content: string;
  }>;
}

export interface OpenRouterResponse {
  id: string;
  choices: Array<{
    message: {
      role: string;
      content: string;
    };
  }>;
  error?: {
    message: string;
    code: string;
  };
}

// 'meowlabs': gratis tanpa API key, mesin Meow Labs yang memilih model.
// 'byok': API key OpenRouter milik pengguna sendiri.
export type AIMode = 'meowlabs' | 'byok';

// ==================== STORAGE KEYS ====================
export const STORAGE_KEYS = {
  PERSONAS: 'sidang-personas',
  SESSIONS: 'sidang-sessions',
  SELECTED_MODEL: 'sidang-selected-model',
  SETTINGS: 'sidang-settings',
  AI_MODE: 'sidang-ai-mode',
} as const;

// ==================== FIELDS OF STUDY ====================
export const FIELDS_OF_STUDY = [
  'Teknik Informatika',
  'Sistem Informasi',
  'Manajemen',
  'Akuntansi',
  'Hukum',
  'Psikologi',
  'Kedokteran',
  'Farmasi',
  'Teknik Sipil',
  'Teknik Elektro',
  'Sastra',
  'Pendidikan',
  'Pertanian',
] as const;

export const QUESTION_CATEGORIES = ['metodologi', 'teori', 'hasil', 'saran', 'umum'] as const;
