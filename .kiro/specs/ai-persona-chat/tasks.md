# Implementation Plan

## 1. Project Setup and Core Infrastructure

- [ ] 1.1 Initialize Next.js 16 project with TypeScript and Tailwind CSS
  - Create Next.js 16 project with App Router using `npx create-next-app@latest`
  - Configure Tailwind CSS v4
  - Set up project structure (lib/, components/, app/)
  - Configure environment variables for OpenRouter API key
  - _Requirements: 9.1_

- [ ] 1.2 Set up testing infrastructure
  - Install and configure Vitest
  - Install fast-check for property-based testing
  - Create test utilities and shared arbitraries file
  - _Requirements: 9.4, 9.5_

- [ ] 1.3 Install additional dependencies
  - Install pdfjs-dist for PDF parsing
  - Install mammoth for DOCX parsing (optional)
  - _Requirements: 2.1_

## 2. Data Models and Validation

- [ ] 2.1 Implement core TypeScript interfaces and types
  - Create types for ExaminerPersona, Message, SimulationSession
  - Create types for DocumentReview, BankSoalQuestion, AIModel
  - Create types for VoiceSessionState, SessionFeedback
  - Create error types (APIError, VoiceError, DocumentError)
  - _Requirements: 1.1, 2.1, 3.1, 11.1_

- [ ] 2.2 Implement persona validation logic
  - Create validatePersona function
  - Implement validation for name and systemPrompt (reject empty/whitespace)
  - Return ValidationResult with field-specific errors
  - _Requirements: 10.3_

- [ ] 2.3 Write property test for persona validation
  - **Property 3: Custom Persona Validation**
  - **Validates: Requirements 10.3**

## 3. Storage Service

- [ ] 3.1 Implement localStorage service
  - Create safeLocalStorageGet and safeLocalStorageSet utilities
  - Implement getPersonas, savePersona, deletePersona
  - Implement getSessions, saveSession, getSession
  - Implement getSelectedModel, setSelectedModel
  - _Requirements: 6.1, 6.2, 10.2, 10.4_

- [ ] 3.2 Write property test for session persistence
  - **Property 2: Session Round-Trip Persistence**
  - **Validates: Requirements 6.1, 9.4, 9.5**

- [ ] 3.3 Write property test for persona persistence
  - **Property 4: Custom Persona Persistence**
  - **Validates: Requirements 10.2, 10.4**

## 4. OpenRouter API Service

- [ ] 4.1 Implement OpenRouter API client
  - Create sendMessage function with proper headers and request format
  - Include system prompt from persona in messages array
  - Include conversation history in requests
  - Implement 30-second timeout with AbortController
  - _Requirements: 1.2, 9.1, 9.2, 9.3_

- [ ] 4.2 Implement error handling for API responses
  - Create handleAPIError function
  - Parse OpenRouter error responses
  - Return user-friendly error messages in Indonesian
  - _Requirements: 8.4, 9.2_

- [ ] 4.3 Write property test for API request format
  - **Property 8: API Request Format Correctness**
  - **Validates: Requirements 9.1**

- [ ] 4.4 Write property test for system prompt application
  - **Property 1: Persona System Prompt Application**
  - **Validates: Requirements 1.2, 5.2-5.5**

- [ ] 4.5 Checkpoint - Ensure all tests pass
  - Ensure all tests pass, ask the user if questions arise.

## 5. Document Service

- [ ] 5.1 Implement PDF text extraction
  - Create extractTextFromPDF function using pdfjs-dist
  - Handle multi-page documents
  - _Requirements: 2.1_

- [ ] 5.2 Implement text chunking for large documents
  - Create chunkText function that splits by paragraph/sentence
  - Ensure chunks don't exceed model context limit
  - Preserve text integrity (no mid-word splits)
  - _Requirements: 2.7_

- [ ] 5.3 Write property test for document chunking
  - **Property 6: Document Chunking**
  - **Validates: Requirements 2.7**

## 6. Voice Service

- [ ] 6.1 Implement Text-to-Speech service
  - Create speak function using Web Speech API (SpeechSynthesis)
  - Support Indonesian language
  - Handle browser compatibility
  - _Requirements: 11.2, 11.8_

- [ ] 6.2 Implement Speech-to-Text service
  - Create startListening/stopListening functions using SpeechRecognition
  - Handle continuous recognition
  - Provide fallback for unsupported browsers
  - _Requirements: 11.3, 11.4, 11.6_

- [ ] 6.3 Write property test for TTS output
  - **Property 12: Text-to-Speech Output**
  - **Validates: Requirements 11.2**

## 7. State Management

- [ ] 7.1 Implement React Context for app state
  - Create SimulationContext with useReducer
  - Manage current persona, messages, selected model, session state
  - Implement actions: selectPersona, sendMessage, clearChat, selectModel
  - _Requirements: 1.1, 6.1, 7.3_

- [ ] 7.2 Write property test for model selection persistence
  - **Property 7: Model Selection Persistence**
  - **Validates: Requirements 7.3, 7.4**

## 8. Default Data and Configuration

- [ ] 8.1 Create default examiner personas configuration
  - Define 4 pre-configured personas (Galak, Ramah, Detail, Random)
  - Include system prompts for each persona type
  - _Requirements: 5.1, 5.2, 5.3, 5.4, 5.5_

- [ ] 8.2 Create available models configuration
  - Define free models (Llama, Gemma, Mistral, Qwen)
  - Define paid models (GPT-4o-mini, Claude)
  - Set default to free model
  - _Requirements: 7.1, 7.2, 7.5_

- [ ] 8.3 Create bank soal data structure
  - Define fields of study categories
  - Create sample questions per category
  - _Requirements: 3.1, 3.2, 3.3_

- [ ] 8.4 Write property test for bank soal filtering
  - **Property 9: Bank Soal Category Filtering**
  - **Validates: Requirements 3.2**

- [ ] 8.5 Write property test for question categorization
  - **Property 10: Question Categorization**
  - **Validates: Requirements 3.3**

## 9. UI Components - Home and Navigation

- [ ] 9.1 Create app layout with navigation
  - Header with app title and navigation links
  - Responsive layout for mobile
  - _Requirements: 8.1_

- [ ] 9.2 Create HomePage with feature cards
  - Display cards for: Simulasi Sidang, Voice Session, Review Dokumen, Bank Soal
  - Navigate to respective pages on click
  - _Requirements: 1.1_

## 10. UI Components - Simulation Page

- [ ] 10.1 Create PersonaSelector component
  - Display grid of examiner personas
  - Show default and custom personas
  - Handle persona selection
  - _Requirements: 1.1, 5.1, 5.6_

- [ ] 10.2 Create ThesisInputForm component
  - Input fields for thesis title, abstract, field of study
  - Form validation
  - _Requirements: 1.3_

- [ ] 10.3 Create SessionTimer component
  - Display countdown/elapsed time
  - Visual indicator for time pressure
  - _Requirements: 1.6_

- [ ] 10.4 Create ChatInterface component
  - MessageList with auto-scroll
  - ChatInput with Enter to send
  - Loading indicator during API calls
  - _Requirements: 1.4, 2.2, 2.3, 2.4, 8.2, 8.3_

- [ ] 10.5 Create FeedbackSummary component
  - Display score, strengths, improvements
  - Show after session ends
  - _Requirements: 1.5_

- [ ] 10.6 Create SimulationPage integrating all components
  - Flow: Persona selection → Thesis input → Chat → Feedback
  - Save session on completion
  - _Requirements: 1.1-1.6, 6.1_

- [ ] 10.7 Checkpoint - Ensure all tests pass
  - Ensure all tests pass, ask the user if questions arise.

## 11. UI Components - Voice Session Page

- [ ] 11.1 Create VoiceAvatar component
  - Display AI examiner avatar
  - Animation/waveform when speaking
  - _Requirements: 11.1, 11.8_

- [ ] 11.2 Create VoiceControls component
  - Microphone button to start/stop recording
  - Visual feedback for listening state
  - _Requirements: 11.3_

- [ ] 11.3 Create LiveTranscription component
  - Display real-time conversation transcript
  - Show both AI and user messages
  - _Requirements: 11.5_

- [ ] 11.4 Create VoiceSessionPage integrating voice components
  - Video-call-like interface
  - TTS for AI questions, STT for user answers
  - Fallback to typing
  - Pause/resume functionality
  - _Requirements: 11.1-11.8_

## 12. UI Components - Document Review Page

- [ ] 12.1 Create FileUploader component
  - Accept PDF/DOCX files
  - Display file name and size
  - _Requirements: 2.1_

- [ ] 12.2 Create TextInput component
  - Textarea for pasting document text
  - Character count
  - _Requirements: 2.2_

- [ ] 12.3 Create FeedbackDisplay component
  - Categorized feedback cards (structure, argument, methodology, citation)
  - Severity indicators (info, warning, error)
  - _Requirements: 2.3, 2.4, 2.5_

- [ ] 12.4 Create DocumentReviewPage integrating components
  - Upload or paste → Analyze → Display feedback
  - Deep analysis on specific sections
  - _Requirements: 2.1-2.6_

## 13. UI Components - Bank Soal Page

- [ ] 13.1 Create CategorySelector component
  - List of fields of study
  - Visual selection indicator
  - _Requirements: 3.1_

- [ ] 13.2 Create QuestionList component
  - Display questions grouped by topic
  - Expandable for tips and example answers
  - _Requirements: 3.2, 3.3, 3.4_

- [ ] 13.3 Create AnswerPractice component
  - Text input for user answer
  - AI feedback on answer quality
  - _Requirements: 3.5_

- [ ] 13.4 Create BankSoalPage integrating components
  - Category selection → Question list → Practice
  - _Requirements: 3.1-3.5_

## 14. UI Components - Persona Management

- [ ] 14.1 Create PersonaForm component
  - Input fields for name, description, avatar, behavior prompt
  - Template suggestions
  - Form validation with error display
  - _Requirements: 10.1, 10.3, 10.6_

- [ ] 14.2 Create PersonaManagementPage
  - List custom personas with edit/delete options
  - PersonaForm for creating new personas
  - _Requirements: 10.1, 10.2, 10.4, 10.5_

## 15. UI Components - History Page

- [ ] 15.1 Create SessionHistoryList component
  - Display past sessions with date, persona, score
  - Click to view details
  - _Requirements: 6.2, 6.3_

- [ ] 15.2 Create SessionDetail component
  - Full conversation replay
  - Feedback summary
  - Retry button
  - _Requirements: 6.3, 6.4_

- [ ] 15.3 Write property test for history display
  - **Property 11: History Display Completeness**
  - **Validates: Requirements 6.2**

- [ ] 15.4 Create HistoryPage integrating components
  - List view → Detail view
  - Progress tracking visualization
  - _Requirements: 6.2-6.5_

## 16. App Routing

- [ ] 16.1 Configure Next.js routes
  - Home page (/)
  - Simulation page (/simulation)
  - Voice session page (/voice)
  - Document review page (/review)
  - Bank soal page (/bank-soal)
  - Persona management (/personas)
  - History page (/history)
  - _Requirements: All_

## 17. Final Integration and Polish

- [ ] 17.1 Integrate all components and test end-to-end flow
  - Test simulation flow: persona → thesis → chat → feedback
  - Test voice session with TTS/STT
  - Test document upload and review
  - Test bank soal browsing and practice
  - Test custom persona creation
  - Test session history
  - _Requirements: All_

- [ ] 17.2 Final Checkpoint - Ensure all tests pass
  - Ensure all tests pass, ask the user if questions arise.
