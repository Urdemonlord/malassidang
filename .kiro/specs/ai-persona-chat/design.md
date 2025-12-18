# Design Document: Platform Sidang AI

## Overview

Platform web untuk membantu mahasiswa mempersiapkan sidang skripsi/tesis dengan fitur simulasi sidang menggunakan AI sebagai dosen penguji, review dokumen, bank soal, dan live voice session. Platform ini menggunakan OpenRouter API untuk akses ke berbagai model AI (termasuk model gratis), Web Speech API untuk fitur suara, dan pdf.js untuk ekstraksi dokumen.

### Key Features
- Simulasi sidang dengan berbagai persona penguji (galak, ramah, detail, random)
- Live voice session seperti video call dengan Text-to-Speech dan Speech-to-Text
- Review dokumen skripsi/tesis dengan upload PDF/DOCX
- Bank soal pertanyaan sidang per bidang studi
- Custom persona dosen penguji
- Riwayat sesi latihan dengan tracking progress

## Architecture

### High-Level Architecture

```mermaid
graph TB
    subgraph "Frontend (Next.js)"
        UI[UI Components]
        State[State Management]
        Storage[Local Storage Service]
        Voice[Voice Service]
        PDF[PDF Parser]
    end
    
    subgraph "Browser APIs"
        TTS[Web Speech TTS]
        STT[Web Speech STT]
    end
    
    subgraph "API Layer"
        API[API Routes]
        OpenRouter[OpenRouter Service]
    end
    
    subgraph "External"
        OR[OpenRouter API]
    end
    
    UI --> State
    State --> Storage
    UI --> Voice
    Voice --> TTS
    Voice --> STT
    UI --> PDF
    UI --> API
    API --> OpenRouter
    OpenRouter --> OR
```

### Technology Stack
- **Frontend Framework**: Next.js 16 (App Router)
- **UI Library**: React 19
- **Styling**: Tailwind CSS
- **State Management**: React Context + useReducer
- **Storage**: localStorage (browser)
- **API Communication**: Fetch API with OpenRouter
- **Voice**: Web Speech API (SpeechSynthesis + SpeechRecognition)
- **PDF Parsing**: pdf.js (pdfjs-dist)
- **Testing**: Vitest + fast-check (property-based testing)

## Components and Interfaces

### Component Hierarchy

```mermaid
graph TD
    App[App Layout]
    App --> HomePage[Home Page]
    App --> SimulationPage[Simulation Page]
    App --> VoiceSessionPage[Voice Session Page]
    App --> ReviewPage[Document Review Page]
    App --> BankSoalPage[Bank Soal Page]
    App --> PersonaPage[Persona Management Page]
    App --> HistoryPage[History Page]
    
    SimulationPage --> PersonaSelector[Persona Selector]
    SimulationPage --> ThesisInput[Thesis Input Form]
    SimulationPage --> ChatInterface[Chat Interface]
    SimulationPage --> SessionTimer[Session Timer]
    SimulationPage --> FeedbackSummary[Feedback Summary]
    
    VoiceSessionPage --> VoiceAvatar[AI Avatar Display]
    VoiceSessionPage --> VoiceControls[Voice Controls]
    VoiceSessionPage --> Transcription[Live Transcription]
    
    ReviewPage --> FileUploader[File Uploader]
    ReviewPage --> TextInput[Text Input]
    ReviewPage --> FeedbackDisplay[Feedback Display]
    
    BankSoalPage --> CategorySelector[Category Selector]
    BankSoalPage --> QuestionList[Question List]
    BankSoalPage --> AnswerPractice[Answer Practice]
    
    ChatInterface --> MessageList[Message List]
    ChatInterface --> ChatInput[Chat Input]
    ChatInterface --> ModelSelector[Model Selector]
```

### Core Interfaces

```typescript
// Examiner Persona Interface
interface ExaminerPersona {
  id: string;
  name: string;
  description: string;
  avatar: string;
  type: 'galak' | 'ramah' | 'detail' | 'random' | 'custom';
  systemPrompt: string;
  isCustom: boolean;
  createdAt: string;
  updatedAt: string;
}

// Message Interface
interface Message {
  id: string;
  role: 'user' | 'assistant' | 'system';
  content: string;
  timestamp: string;
  isVoice?: boolean;
}

// Simulation Session Interface
interface SimulationSession {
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

// Session Feedback Interface
interface SessionFeedback {
  overallScore: number; // 1-100
  strengths: string[];
  improvements: string[];
  summary: string;
}

// Document Review Interface
interface DocumentReview {
  id: string;
  documentName: string;
  documentText: string;
  feedback: ReviewFeedback[];
  createdAt: string;
}

interface ReviewFeedback {
  category: 'structure' | 'argument' | 'methodology' | 'citation' | 'general';
  severity: 'info' | 'warning' | 'error';
  message: string;
  suggestion: string;
  section?: string;
}

// Bank Soal Question Interface
interface BankSoalQuestion {
  id: string;
  fieldOfStudy: string;
  category: 'metodologi' | 'teori' | 'hasil' | 'saran' | 'umum';
  question: string;
  tips: string;
  exampleAnswer: string;
}

// AI Model Interface
interface AIModel {
  id: string;
  name: string;
  description: string;
  provider: string;
  contextLength: number;
  isFree: boolean;
}

// Voice Session State
interface VoiceSessionState {
  isListening: boolean;
  isSpeaking: boolean;
  transcript: string;
  error: string | null;
}
```

### Service Interfaces

```typescript
// Storage Service Interface
interface StorageService {
  // Persona operations
  getPersonas(): ExaminerPersona[];
  savePersona(persona: ExaminerPersona): void;
  deletePersona(id: string): void;
  
  // Session operations
  getSessions(): SimulationSession[];
  saveSession(session: SimulationSession): void;
  getSession(id: string): SimulationSession | null;
  
  // Settings
  getSelectedModel(): string;
  setSelectedModel(modelId: string): void;
}

// Voice Service Interface
interface VoiceService {
  speak(text: string, lang?: string): Promise<void>;
  startListening(): void;
  stopListening(): void;
  onResult(callback: (transcript: string) => void): void;
  onError(callback: (error: string) => void): void;
  isSupported(): boolean;
}

// Document Service Interface
interface DocumentService {
  extractTextFromPDF(file: File): Promise<string>;
  extractTextFromDOCX(file: File): Promise<string>;
  chunkText(text: string, maxLength: number): string[];
}

// OpenRouter Service Interface
interface OpenRouterService {
  sendMessage(
    messages: Message[],
    systemPrompt: string,
    modelId: string
  ): Promise<string>;
  
  getAvailableModels(): AIModel[];
}
```

## Data Models

### Local Storage Schema

```typescript
const STORAGE_KEYS = {
  PERSONAS: 'sidang-personas',
  SESSIONS: 'sidang-sessions',
  SELECTED_MODEL: 'sidang-selected-model',
  SETTINGS: 'sidang-settings'
};
```

### Default Examiner Personas

```typescript
const DEFAULT_PERSONAS: ExaminerPersona[] = [
  {
    id: 'galak',
    name: 'Penguji Galak',
    description: 'Dosen penguji yang kritis dan menantang dengan pertanyaan tajam',
    avatar: '😠',
    type: 'galak',
    systemPrompt: `Kamu adalah dosen penguji sidang yang galak dan kritis. 
    - Ajukan pertanyaan yang menantang dan tajam
    - Jangan mudah puas dengan jawaban yang dangkal
    - Tuntut penjelasan yang detail dan mendalam
    - Berikan tekanan seperti sidang sungguhan
    - Gunakan nada tegas dan serius`,
    isCustom: false
  },
  {
    id: 'ramah',
    name: 'Penguji Ramah',
    description: 'Dosen penguji yang supportif dan memberikan petunjuk',
    avatar: '�',
    type: 'ramah',
    systemPrompt: `Kamu adalah dosen penguji sidang yang ramah dan supportif.
    - Ajukan pertanyaan dengan cara yang membangun
    - Berikan petunjuk jika mahasiswa kesulitan
    - Apresiasi jawaban yang baik
    - Bantu mahasiswa mengembangkan jawabannya
    - Gunakan nada hangat dan mendukung`,
    isCustom: false
  },
  {
    id: 'detail',
    name: 'Penguji Detail',
    description: 'Dosen penguji yang fokus pada metodologi dan teknis',
    avatar: '🔍',
    type: 'detail',
    systemPrompt: `Kamu adalah dosen penguji sidang yang sangat detail dan teknis.
    - Fokus pada metodologi penelitian
    - Tanyakan detail teknis implementasi
    - Periksa konsistensi data dan analisis
    - Pertanyakan validitas dan reliabilitas
    - Minta penjelasan setiap keputusan teknis`,
    isCustom: false
  },
  {
    id: 'random',
    name: 'Penguji Random',
    description: 'Kombinasi berbagai gaya penguji secara acak',
    avatar: '🎲',
    type: 'random',
    systemPrompt: `Kamu adalah dosen penguji sidang dengan gaya yang bervariasi.
    - Kadang bertanya dengan tajam, kadang supportif
    - Variasikan antara pertanyaan teknis dan konseptual
    - Sesekali berikan tekanan, sesekali berikan apresiasi
    - Simulasikan panel penguji yang beragam`,
    isCustom: false
  }
];
```

### Available AI Models (Including Free)

```typescript
const AVAILABLE_MODELS: AIModel[] = [
  // Free Models
  {
    id: 'meta-llama/llama-3.1-8b-instruct:free',
    name: 'Llama 3.1 8B (Free)',
    description: 'Model gratis dari Meta, cocok untuk percakapan umum',
    provider: 'Meta',
    contextLength: 131072,
    isFree: true
  },
  {
    id: 'google/gemma-2-9b-it:free',
    name: 'Gemma 2 9B (Free)',
    description: 'Model gratis dari Google, performa bagus',
    provider: 'Google',
    contextLength: 8192,
    isFree: true
  },
  {
    id: 'mistralai/mistral-7b-instruct:free',
    name: 'Mistral 7B (Free)',
    description: 'Model gratis dari Mistral AI',
    provider: 'Mistral',
    contextLength: 32768,
    isFree: true
  },
  {
    id: 'qwen/qwen-2-7b-instruct:free',
    name: 'Qwen 2 7B (Free)',
    description: 'Model gratis dari Alibaba',
    provider: 'Qwen',
    contextLength: 32768,
    isFree: true
  },
  // Paid Models
  {
    id: 'openai/gpt-4o-mini',
    name: 'GPT-4o Mini',
    description: 'Model cepat dan ekonomis dari OpenAI',
    provider: 'OpenAI',
    contextLength: 128000,
    isFree: false
  },
  {
    id: 'anthropic/claude-3-haiku',
    name: 'Claude 3 Haiku',
    description: 'Model cepat dari Anthropic',
    provider: 'Anthropic',
    contextLength: 200000,
    isFree: false
  }
];
```

### Bank Soal Categories

```typescript
const FIELDS_OF_STUDY = [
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
  'Pendidikan'
];

const QUESTION_CATEGORIES = [
  'metodologi',
  'teori',
  'hasil',
  'saran',
  'umum'
];
```


## Correctness Properties

*A property is a characteristic or behavior that should hold true across all valid executions of a system-essentially, a formal statement about what the system should do. Properties serve as the bridge between human-readable specifications and machine-verifiable correctness guarantees.*

### Property 1: Persona System Prompt Application
*For any* examiner persona selection, the API request SHALL include that persona's exact systemPrompt as the system message.
**Validates: Requirements 1.2, 5.2-5.5**

### Property 2: Session Round-Trip Persistence
*For any* valid simulation session, serializing to localStorage and then deserializing SHALL produce an equivalent session object with all messages and feedback intact.
**Validates: Requirements 6.1, 9.4, 9.5**

### Property 3: Custom Persona Validation
*For any* persona data where name is empty/whitespace OR systemPrompt is empty/whitespace, the validation function SHALL reject the submission and return an error.
**Validates: Requirements 10.3**

### Property 4: Custom Persona Persistence
*For any* valid custom persona, saving to storage and then retrieving SHALL return an equivalent persona object with all fields preserved.
**Validates: Requirements 10.2, 10.4**

### Property 5: Document Text Extraction
*For any* valid PDF or DOCX file with text content, the extraction function SHALL produce non-empty text output.
**Validates: Requirements 2.1**

### Property 6: Document Chunking
*For any* text exceeding the model context limit, the chunking function SHALL produce chunks where each chunk is within the limit and the concatenation of all chunks equals the original text.
**Validates: Requirements 2.7**

### Property 7: Model Selection Persistence
*For any* model selection, subsequent API requests SHALL use the selected model ID until changed.
**Validates: Requirements 7.3, 7.4**

### Property 8: API Request Format Correctness
*For any* message sent to OpenRouter, the request SHALL include proper authentication headers and valid JSON body with model and messages array.
**Validates: Requirements 9.1**

### Property 9: Bank Soal Category Filtering
*For any* field of study selection, the returned questions SHALL all belong to that field of study.
**Validates: Requirements 3.2**

### Property 10: Question Categorization
*For any* question in the bank soal, it SHALL have a valid category from the predefined list (metodologi, teori, hasil, saran, umum).
**Validates: Requirements 3.3**

### Property 11: History Display Completeness
*For any* set of saved sessions, the history page SHALL display all sessions with correct dates.
**Validates: Requirements 6.2**

### Property 12: Text-to-Speech Output
*For any* non-empty text input to the TTS service, the service SHALL produce audio output (when browser supports Web Speech API).
**Validates: Requirements 11.2**

## Error Handling

### API Error Handling

```typescript
type APIErrorType = 
  | 'NETWORK_ERROR'
  | 'TIMEOUT_ERROR'
  | 'AUTH_ERROR'
  | 'RATE_LIMIT_ERROR'
  | 'INVALID_REQUEST_ERROR'
  | 'SERVER_ERROR'
  | 'UNKNOWN_ERROR';

interface APIError {
  type: APIErrorType;
  message: string;
  originalError?: unknown;
  retryable: boolean;
}

function handleAPIError(error: unknown): APIError {
  if (error instanceof TypeError && error.message.includes('fetch')) {
    return {
      type: 'NETWORK_ERROR',
      message: 'Tidak dapat terhubung ke server. Periksa koneksi internet Anda.',
      retryable: true
    };
  }
  
  if (error instanceof DOMException && error.name === 'AbortError') {
    return {
      type: 'TIMEOUT_ERROR',
      message: 'Permintaan timeout setelah 30 detik. Silakan coba lagi.',
      retryable: true
    };
  }
  
  return {
    type: 'UNKNOWN_ERROR',
    message: 'Terjadi kesalahan. Silakan coba lagi.',
    originalError: error,
    retryable: true
  };
}
```

### Voice Service Error Handling

```typescript
interface VoiceError {
  type: 'NOT_SUPPORTED' | 'PERMISSION_DENIED' | 'RECOGNITION_ERROR' | 'SYNTHESIS_ERROR';
  message: string;
  fallbackAvailable: boolean;
}

function handleVoiceError(error: unknown): VoiceError {
  if (!('speechSynthesis' in window) || !('webkitSpeechRecognition' in window)) {
    return {
      type: 'NOT_SUPPORTED',
      message: 'Browser Anda tidak mendukung fitur suara. Gunakan Chrome atau Edge.',
      fallbackAvailable: true
    };
  }
  
  return {
    type: 'RECOGNITION_ERROR',
    message: 'Gagal mengenali suara. Silakan coba lagi atau ketik manual.',
    fallbackAvailable: true
  };
}
```

### Document Parsing Error Handling

```typescript
interface DocumentError {
  type: 'INVALID_FORMAT' | 'EMPTY_CONTENT' | 'TOO_LARGE' | 'PARSE_ERROR';
  message: string;
}

function handleDocumentError(error: unknown, fileType: string): DocumentError {
  return {
    type: 'PARSE_ERROR',
    message: `Gagal membaca file ${fileType}. Pastikan file tidak rusak atau coba paste teks manual.`
  };
}
```

### Validation Error Handling

```typescript
interface ValidationError {
  field: string;
  message: string;
}

interface ValidationResult {
  isValid: boolean;
  errors: ValidationError[];
}

function validatePersona(persona: Partial<ExaminerPersona>): ValidationResult {
  const errors: ValidationError[] = [];
  
  if (!persona.name || persona.name.trim() === '') {
    errors.push({ field: 'name', message: 'Nama persona wajib diisi' });
  }
  
  if (!persona.systemPrompt || persona.systemPrompt.trim() === '') {
    errors.push({ field: 'systemPrompt', message: 'Behavior prompt wajib diisi' });
  }
  
  return {
    isValid: errors.length === 0,
    errors
  };
}
```

## Testing Strategy

### Dual Testing Approach

Platform ini menggunakan kombinasi unit testing dan property-based testing:

1. **Unit Tests**: Memverifikasi contoh spesifik, edge cases, dan kondisi error
2. **Property-Based Tests**: Memverifikasi properti universal yang harus berlaku untuk semua input valid

### Testing Framework

- **Test Runner**: Vitest
- **Property-Based Testing Library**: fast-check
- **Minimum Iterations**: 100 per property test

### Property-Based Test Examples

```typescript
// Property 2: Session Round-Trip Persistence
/**
 * Feature: sidang-platform, Property 2: Session Round-Trip Persistence
 * Validates: Requirements 6.1, 9.4, 9.5
 */
describe('Session Persistence', () => {
  it('should round-trip serialize/deserialize sessions', () => {
    fc.assert(
      fc.property(
        arbitrarySimulationSession(),
        (session) => {
          const serialized = JSON.stringify(session);
          const deserialized = JSON.parse(serialized);
          return deepEqual(session, deserialized);
        }
      ),
      { numRuns: 100 }
    );
  });
});

// Property 3: Custom Persona Validation
/**
 * Feature: sidang-platform, Property 3: Custom Persona Validation
 * Validates: Requirements 10.3
 */
describe('Persona Validation', () => {
  it('should reject personas with empty name or systemPrompt', () => {
    fc.assert(
      fc.property(
        arbitraryInvalidPersona(),
        (invalidPersona) => {
          const result = validatePersona(invalidPersona);
          return !result.isValid && result.errors.length > 0;
        }
      ),
      { numRuns: 100 }
    );
  });
});

// Property 6: Document Chunking
/**
 * Feature: sidang-platform, Property 6: Document Chunking
 * Validates: Requirements 2.7
 */
describe('Document Chunking', () => {
  it('should produce valid chunks that reconstruct original text', () => {
    fc.assert(
      fc.property(
        fc.string({ minLength: 1000, maxLength: 50000 }),
        fc.integer({ min: 500, max: 4000 }),
        (text, maxLength) => {
          const chunks = chunkText(text, maxLength);
          const allWithinLimit = chunks.every(c => c.length <= maxLength);
          const reconstructed = chunks.join('');
          return allWithinLimit && reconstructed === text;
        }
      ),
      { numRuns: 100 }
    );
  });
});
```

### Test File Structure

```
src/
├── lib/
│   ├── storage.ts
│   ├── storage.test.ts
│   ├── storage.property.test.ts
│   ├── validation.ts
│   ├── validation.property.test.ts
│   ├── openrouter.ts
│   ├── openrouter.property.test.ts
│   ├── voice.ts
│   ├── voice.test.ts
│   ├── document.ts
│   ├── document.property.test.ts
│   └── banksoal.ts
├── components/
│   └── ...
└── __tests__/
    └── arbitraries.ts
```

### Property Test Annotation Format

```typescript
/**
 * Feature: sidang-platform, Property {number}: {property_text}
 * Validates: Requirements {requirement_numbers}
 */
```
