# Requirements Document

## Introduction

Platform web untuk membantu mahasiswa mempersiapkan sidang skripsi/tesis. Platform ini menggunakan OpenRouter API untuk mengakses berbagai model AI, dengan fitur utama berupa simulasi sidang dengan AI sebagai dosen penguji, review dokumen, persiapan presentasi, dan bank soal pertanyaan sidang. Mirip dengan sidangin.id, platform ini bertujuan membantu mahasiswa lebih siap menghadapi sidang.

## Glossary

- **Sidang**: Ujian akhir skripsi/tesis di hadapan dosen penguji
- **Penguji AI**: Persona AI yang berperan sebagai dosen penguji dengan berbagai karakter (galak, ramah, detail, dll)
- **Simulasi Sidang**: Sesi latihan tanya jawab dengan AI yang berperan sebagai penguji
- **Review Dokumen**: Fitur untuk menganalisis dan memberikan feedback pada dokumen skripsi/tesis
- **Bank Soal**: Kumpulan pertanyaan sidang yang sering ditanyakan berdasarkan bidang studi
- **OpenRouter API**: Layanan API yang menyediakan akses ke berbagai model AI
- **User**: Mahasiswa yang menggunakan platform untuk persiapan sidang
- **Bidang Studi**: Kategori jurusan/program studi (Teknik Informatika, Manajemen, Hukum, dll)

## Requirements

### Requirement 1: Simulasi Sidang

**User Story:** As a mahasiswa, I want to practice thesis defense with AI examiners, so that I can prepare for the real defense session.

#### Acceptance Criteria

1. WHEN a user starts a simulation session THEN the System SHALL display options to select examiner persona (galak, ramah, detail-oriented, random)
2. WHEN a user selects an examiner persona THEN the System SHALL apply the corresponding system prompt that mimics examiner behavior
3. WHEN a user inputs their thesis title and abstract THEN the System SHALL generate relevant questions based on the topic
4. WHEN the AI asks a question THEN the System SHALL wait for user response before proceeding to the next question
5. WHEN a simulation ends THEN the System SHALL provide feedback summary including strengths and areas for improvement
6. WHEN displaying simulation THEN the System SHALL show a timer to simulate real defense time pressure

### Requirement 2: Review Dokumen

**User Story:** As a mahasiswa, I want AI to review my thesis document, so that I can identify weaknesses before the defense.

#### Acceptance Criteria

1. WHEN a user uploads a PDF/DOCX file THEN the System SHALL extract text content from the document
2. WHEN a user pastes document text THEN the System SHALL accept and process the text directly
3. WHEN analyzing a document THEN the System SHALL check for: structure clarity, argument strength, methodology issues, and citation problems
4. WHEN review is complete THEN the System SHALL display categorized feedback with specific suggestions
5. WHEN displaying feedback THEN the System SHALL highlight problematic sections with explanations
6. WHEN a user requests deeper analysis on a section THEN the System SHALL provide detailed feedback for that specific part
7. WHEN document exceeds model context limit THEN the System SHALL split into chunks and analyze progressively

### Requirement 3: Bank Soal Pertanyaan Sidang

**User Story:** As a mahasiswa, I want to access common defense questions, so that I can prepare answers in advance.

#### Acceptance Criteria

1. WHEN a user accesses bank soal THEN the System SHALL display categories by field of study (Teknik Informatika, Manajemen, Hukum, Kedokteran, dll)
2. WHEN a user selects a category THEN the System SHALL display list of common questions for that field
3. WHEN displaying questions THEN the System SHALL categorize them by topic (metodologi, teori, hasil, saran)
4. WHEN a user clicks on a question THEN the System SHALL show tips for answering and example good answers
5. WHEN a user wants to practice THEN the System SHALL allow them to answer and get AI feedback on their response

### Requirement 4: Persiapan Presentasi

**User Story:** As a mahasiswa, I want help preparing my defense presentation, so that I can present confidently.

#### Acceptance Criteria

1. WHEN a user inputs thesis summary THEN the System SHALL suggest presentation outline structure
2. WHEN generating outline THEN the System SHALL include: opening, background, methodology, results, conclusion, and Q&A preparation
3. WHEN a user requests slide suggestions THEN the System SHALL provide content recommendations for each slide
4. WHEN a user asks for speaking tips THEN the System SHALL provide presentation delivery advice
5. WHEN a user practices their presentation script THEN the System SHALL provide feedback on clarity and timing

### Requirement 5: Pemilihan Persona Penguji

**User Story:** As a mahasiswa, I want to choose different examiner personalities, so that I can prepare for various examiner types.

#### Acceptance Criteria

1. WHEN displaying persona selection THEN the System SHALL show at least 4 default examiner types with descriptions
2. WHEN a user selects "Penguji Galak" THEN the System SHALL apply aggressive questioning style with challenging follow-ups
3. WHEN a user selects "Penguji Ramah" THEN the System SHALL apply supportive style with guiding hints
4. WHEN a user selects "Penguji Detail" THEN the System SHALL focus on methodology and technical accuracy
5. WHEN a user selects "Penguji Random" THEN the System SHALL randomly mix questioning styles
6. WHEN displaying persona list THEN the System SHALL include user-created custom personas alongside default ones

### Requirement 10: Custom Persona Dosen

**User Story:** As a mahasiswa, I want to create custom examiner personas, so that I can simulate my actual thesis examiners.

#### Acceptance Criteria

1. WHEN a user accesses persona creation form THEN the System SHALL display input fields for name, description, avatar, and behavior prompt
2. WHEN a user submits a valid persona form THEN the System SHALL save the custom persona to local storage
3. WHEN a user attempts to save persona with empty name or behavior prompt THEN the System SHALL display validation error and prevent submission
4. WHEN a user edits an existing custom persona THEN the System SHALL update the stored persona data
5. WHEN a user deletes a custom persona THEN the System SHALL remove it from storage and persona list
6. WHEN creating persona THEN the System SHALL provide template suggestions (e.g., "Dosen yang fokus pada metodologi", "Dosen yang suka bertanya tentang referensi")

### Requirement 6: Manajemen Sesi dan Riwayat

**User Story:** As a mahasiswa, I want to save my practice sessions, so that I can review my progress over time.

#### Acceptance Criteria

1. WHEN a user completes a simulation THEN the System SHALL save the session to local storage
2. WHEN a user visits history page THEN the System SHALL display list of past sessions with date and score
3. WHEN a user clicks on a past session THEN the System SHALL show full conversation and feedback
4. WHEN a user wants to retry THEN the System SHALL allow starting new session with same thesis topic
5. WHEN displaying progress THEN the System SHALL show improvement trends across sessions

### Requirement 7: Pemilihan Model AI

**User Story:** As a user, I want to select different AI models including free options, so that I can choose based on quality and cost preferences.

#### Acceptance Criteria

1. WHEN a user opens model selector THEN the System SHALL display available models grouped by pricing (Free, Paid)
2. WHEN displaying free models THEN the System SHALL include models like Llama 3, Mistral, Gemma, and other open-source models
3. WHEN a user selects a model THEN the System SHALL use that model for subsequent requests
4. WHEN displaying models THEN the System SHALL indicate the currently selected model and show context length limit
5. WHEN the System loads THEN the System SHALL default to a free model (e.g., meta-llama/llama-3-8b-instruct)
6. WHEN a user hovers on a model THEN the System SHALL show model capabilities and limitations

### Requirement 8: UI/UX Responsif

**User Story:** As a user, I want a responsive and intuitive interface, so that I can use the platform on any device.

#### Acceptance Criteria

1. WHEN viewport width is less than 768 pixels THEN the System SHALL adapt layout for mobile viewing
2. WHEN displaying chat interface THEN the System SHALL auto-scroll to latest message
3. WHEN a user presses Enter THEN the System SHALL send the message (Shift+Enter for new line)
4. WHEN the System encounters an API error THEN the System SHALL display user-friendly error message with retry option
5. WHEN loading content THEN the System SHALL display appropriate loading indicators

### Requirement 9: API Integration

**User Story:** As a developer, I want reliable API communication, so that users have consistent experience.

#### Acceptance Criteria

1. WHEN sending requests to OpenRouter API THEN the System SHALL include proper authentication headers
2. IF the API returns an error THEN the System SHALL parse and display appropriate message
3. IF the API request times out after 30 seconds THEN the System SHALL cancel request and notify user
4. WHEN serializing data for storage THEN the System SHALL encode using JSON format
5. WHEN deserializing data from storage THEN the System SHALL parse JSON and reconstruct objects

### Requirement 11: Live Voice Session (Simulasi Sidang Suara)

**User Story:** As a mahasiswa, I want to practice defense with voice interaction like a real Zoom session, so that I can prepare for actual verbal Q&A.

#### Acceptance Criteria

1. WHEN a user starts voice session THEN the System SHALL display a video-call-like interface with AI examiner avatar
2. WHEN AI generates a question THEN the System SHALL convert text to speech and play audio automatically
3. WHEN a user clicks microphone button THEN the System SHALL start recording user's voice response
4. WHEN user finishes speaking THEN the System SHALL convert speech to text and send to AI for processing
5. WHEN displaying voice session THEN the System SHALL show real-time transcription of conversation
6. WHEN voice recognition fails THEN the System SHALL allow user to type response manually as fallback
7. WHEN a user wants to pause THEN the System SHALL allow pausing and resuming the session
8. WHILE AI is speaking THEN the System SHALL display visual indicator (avatar animation or waveform)
