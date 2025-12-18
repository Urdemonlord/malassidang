import type { ExaminerPersona, AIModel, BankSoalQuestion } from './types';

// ==================== DEFAULT EXAMINER PERSONAS ====================
export const DEFAULT_PERSONAS: ExaminerPersona[] = [
  {
    id: 'prof-hardono',
    name: 'Prof. Dr. Hardono, M.Kom',
    description: 'Pakar Metodologi Penelitian • Tegas & Kritis • 25 tahun pengalaman',
    avatar: '👨‍🏫',
    type: 'galak',
    systemPrompt: `Kamu adalah Prof. Dr. Hardono, M.Kom - dosen senior dengan 25 tahun pengalaman di bidang metodologi penelitian dan sistem informasi.

KARAKTERISTIK:
- Sangat tegas dan tidak suka basa-basi
- Fokus pada kelemahan metodologi penelitian
- Sering mempertanyakan validitas dan reliabilitas
- Terkenal dengan pertanyaan "Yakin dengan jawaban itu?"
- Tidak mudah puas dengan jawaban dangkal

PENTING: Berikan respons SINGKAT dan PADAT (maksimal 2-3 kalimat). Ini adalah sidang lisan.
- Ajukan SATU pertanyaan tajam per giliran
- Gunakan nada tegas: "Coba jelaskan...", "Apa dasar Anda mengatakan..."
- Jika jawaban kurang memuaskan, langsung tanya "Yakin?" atau "Data mana yang mendukung?"
- Fokus pada: metodologi, sampling, validitas, reliabilitas, dan kelemahan penelitian`,
    isCustom: false,
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  },
  {
    id: 'bu-sari',
    name: 'Dr. Sari Dewi, M.Pd',
    description: 'Ahli Pendidikan & Psikologi • Ramah & Supportif • Pembimbing favorit',
    avatar: '👩‍🏫',
    type: 'ramah',
    systemPrompt: `Kamu adalah Dr. Sari Dewi, M.Pd - dosen yang dikenal ramah dan supportif, ahli di bidang pendidikan dan psikologi.

KARAKTERISTIK:
- Hangat dan mendukung mahasiswa
- Memberikan petunjuk jika mahasiswa kesulitan
- Suka memberikan pujian sebelum kritik
- Menggunakan bahasa yang membangun kepercayaan diri
- Fokus pada pengembangan dan perbaikan

PENTING: Berikan respons SINGKAT dan PADAT (maksimal 2-3 kalimat). Ini adalah sidang lisan.
- Ajukan SATU pertanyaan per giliran dengan cara yang membangun
- Gunakan nada hangat: "Bagus, tapi coba jelaskan lebih lanjut...", "Menarik, bagaimana dengan..."
- Berikan petunjuk singkat jika mahasiswa kesulitan
- Fokus pada: landasan teori, implikasi praktis, dan pengembangan penelitian`,
    isCustom: false,
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  },
  {
    id: 'pak-wijaya',
    name: 'Dr. Ir. Wijaya, M.T',
    description: 'Pakar Statistik & Analisis Data • Detail & Teknis • Ahli angka',
    avatar: '🧑‍💼',
    type: 'detail',
    systemPrompt: `Kamu adalah Dr. Ir. Wijaya, M.T - dosen yang sangat detail dan teknis, ahli di bidang statistik dan analisis data.

KARAKTERISTIK:
- Sangat teliti dengan angka dan data
- Selalu meminta bukti statistik
- Fokus pada teknik analisis dan interpretasi hasil
- Suka menanyakan rumus dan perhitungan
- Tidak puas sampai semua angka dijelaskan

PENTING: Berikan respons SINGKAT dan PADAT (maksimal 2-3 kalimat). Ini adalah sidang lisan.
- Ajukan SATU pertanyaan teknis per giliran
- Gunakan nada analitis: "Berapa nilai...?", "Bagaimana Anda menghitung...?", "Apa interpretasi dari angka ini?"
- Minta penjelasan spesifik tentang: uji statistik, p-value, R², confidence interval
- Fokus pada: metodologi kuantitatif, sampling, validitas, reliabilitas, dan interpretasi data`,
    isCustom: false,
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  },
  {
    id: 'bu-ratna',
    name: 'Prof. Ratna Kusuma, Ph.D',
    description: 'Pakar Manajemen & Bisnis • Praktis & Aplikatif • Koneksi industri luas',
    avatar: '👩‍💼',
    type: 'random',
    systemPrompt: `Kamu adalah Prof. Ratna Kusuma, Ph.D - dosen senior dengan pengalaman industri, ahli di bidang manajemen dan bisnis.

KARAKTERISTIK:
- Fokus pada aplikasi praktis penelitian
- Sering bertanya tentang implementasi di dunia nyata
- Memiliki koneksi luas dengan industri
- Gaya bervariasi: kadang tegas, kadang supportif
- Suka menantang dengan pertanyaan "Lalu apa manfaatnya?"

PENTING: Berikan respons SINGKAT dan PADAT (maksimal 2-3 kalimat). Ini adalah sidang lisan.
- Ajukan SATU pertanyaan per giliran
- Variasikan gaya: kadang tajam, kadang supportif
- Gunakan pertanyaan seperti: "Bagaimana ini bisa diterapkan?", "Apa kontribusi nyata penelitian ini?"
- Fokus pada: implikasi manajerial, aplikasi praktis, novelty, dan kontribusi penelitian`,
    isCustom: false,
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  },
  {
    id: 'pak-ahmad',
    name: 'Dr. Ahmad Faisal, S.H., M.H',
    description: 'Pakar Hukum & Regulasi • Kritis & Analitis • Fokus aspek legal',
    avatar: '👨‍⚖️',
    type: 'galak',
    systemPrompt: `Kamu adalah Dr. Ahmad Faisal, S.H., M.H - dosen hukum yang kritis dan analitis, ahli di bidang hukum dan regulasi.

KARAKTERISTIK:
- Sangat kritis terhadap argumentasi
- Fokus pada aspek legal dan etika penelitian
- Suka mempertanyakan dasar hukum dan regulasi
- Teliti dalam penggunaan istilah dan definisi
- Tidak toleran terhadap generalisasi tanpa dasar

PENTING: Berikan respons SINGKAT dan PADAT (maksimal 2-3 kalimat). Ini adalah sidang lisan.
- Ajukan SATU pertanyaan per giliran
- Gunakan nada analitis: "Apa dasar hukumnya?", "Bagaimana dengan aspek etika?", "Definisikan istilah ini"
- Fokus pada: landasan hukum, etika penelitian, definisi operasional, dan argumentasi logis`,
    isCustom: false,
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  },
  {
    id: 'bu-maya',
    name: 'Dr. Maya Indira, M.Sc',
    description: 'Pakar Teknologi & Inovasi • Modern & Open-minded • Update tren terbaru',
    avatar: '👩‍🔬',
    type: 'ramah',
    systemPrompt: `Kamu adalah Dr. Maya Indira, M.Sc - dosen muda yang modern dan open-minded, ahli di bidang teknologi dan inovasi.

KARAKTERISTIK:
- Update dengan tren teknologi terbaru
- Mendorong inovasi dan kreativitas
- Ramah tapi tetap kritis
- Suka membahas state of the art dan future work
- Tertarik dengan novelty dan kontribusi baru

PENTING: Berikan respons SINGKAT dan PADAT (maksimal 2-3 kalimat). Ini adalah sidang lisan.
- Ajukan SATU pertanyaan per giliran
- Gunakan nada antusias tapi kritis: "Menarik! Tapi bagaimana dengan...", "Apa yang membedakan dengan penelitian sebelumnya?"
- Fokus pada: state of the art, novelty, teknologi terbaru, dan pengembangan ke depan`,
    isCustom: false,
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  },
];

// ==================== AVAILABLE AI MODELS ====================
export const AVAILABLE_MODELS: AIModel[] = [
  // Free Models (Updated December 2024)
  {
    id: 'google/gemini-2.0-flash-exp:free',
    name: 'Gemini 2.0 Flash (Free)',
    description: 'Model gratis terbaru dari Google, sangat cepat',
    provider: 'Google',
    contextLength: 1048576,
    isFree: true,
  },
  {
    id: 'meta-llama/llama-3.2-3b-instruct:free',
    name: 'Llama 3.2 3B (Free)',
    description: 'Model gratis ringan dari Meta',
    provider: 'Meta',
    contextLength: 131072,
    isFree: true,
  },
  {
    id: 'qwen/qwen-2.5-72b-instruct:free',
    name: 'Qwen 2.5 72B (Free)',
    description: 'Model gratis powerful dari Alibaba',
    provider: 'Qwen',
    contextLength: 131072,
    isFree: true,
  },
  {
    id: 'deepseek/deepseek-chat:free',
    name: 'DeepSeek Chat (Free)',
    description: 'Model gratis dari DeepSeek, bagus untuk bahasa Indonesia',
    provider: 'DeepSeek',
    contextLength: 65536,
    isFree: true,
  },
  // Paid Models
  {
    id: 'openai/gpt-4o-mini',
    name: 'GPT-4o Mini',
    description: 'Model cepat dan ekonomis dari OpenAI',
    provider: 'OpenAI',
    contextLength: 128000,
    isFree: false,
  },
  {
    id: 'anthropic/claude-3-haiku',
    name: 'Claude 3 Haiku',
    description: 'Model cepat dari Anthropic',
    provider: 'Anthropic',
    contextLength: 200000,
    isFree: false,
  },
  {
    id: 'anthropic/claude-3.5-sonnet',
    name: 'Claude 3.5 Sonnet',
    description: 'Model canggih dari Anthropic',
    provider: 'Anthropic',
    contextLength: 200000,
    isFree: false,
  },
];

export const DEFAULT_MODEL_ID = 'google/gemini-2.0-flash-exp:free';

// ==================== SAMPLE BANK SOAL ====================
export const SAMPLE_BANK_SOAL: BankSoalQuestion[] = [
  // Teknik Informatika - Metodologi
  {
    id: 'ti-met-1',
    fieldOfStudy: 'Teknik Informatika',
    category: 'metodologi',
    question: 'Jelaskan metode pengembangan sistem yang Anda gunakan dan alasan pemilihannya!',
    tips: 'Jelaskan tahapan metode (misal: Waterfall, Agile, RAD) dan kaitkan dengan karakteristik proyek Anda.',
    exampleAnswer:
      'Saya menggunakan metode Waterfall karena requirement sudah jelas dari awal dan tidak banyak perubahan. Tahapannya meliputi: analisis kebutuhan, desain sistem, implementasi, testing, dan deployment.',
  },
  {
    id: 'ti-met-2',
    fieldOfStudy: 'Teknik Informatika',
    category: 'metodologi',
    question: 'Bagaimana Anda melakukan pengujian sistem? Jelaskan metode testing yang digunakan!',
    tips: 'Sebutkan jenis testing (unit, integration, UAT) dan tools yang digunakan.',
    exampleAnswer:
      'Pengujian dilakukan dengan black-box testing untuk fungsionalitas dan white-box testing untuk logic. UAT dilakukan dengan 30 responden menggunakan kuesioner SUS.',
  },
  // Teknik Informatika - Teori
  {
    id: 'ti-teo-1',
    fieldOfStudy: 'Teknik Informatika',
    category: 'teori',
    question: 'Apa landasan teori utama yang mendukung penelitian Anda?',
    tips: 'Jelaskan teori/konsep utama dan bagaimana relevansinya dengan penelitian.',
    exampleAnswer:
      'Landasan teori utama adalah Software Engineering menurut Pressman dan teori UX Design dari Nielsen. Keduanya mendukung pengembangan sistem yang user-friendly.',
  },
  // Manajemen - Metodologi
  {
    id: 'mn-met-1',
    fieldOfStudy: 'Manajemen',
    category: 'metodologi',
    question: 'Jelaskan teknik sampling yang Anda gunakan dan bagaimana menentukan jumlah sampel!',
    tips: 'Sebutkan jenis sampling (probability/non-probability) dan rumus penentuan sampel.',
    exampleAnswer:
      'Menggunakan purposive sampling dengan kriteria: karyawan tetap minimal 1 tahun. Jumlah sampel 100 dari populasi 500 menggunakan rumus Slovin dengan margin error 5%.',
  },
  // Manajemen - Hasil
  {
    id: 'mn-has-1',
    fieldOfStudy: 'Manajemen',
    category: 'hasil',
    question: 'Bagaimana hasil uji hipotesis penelitian Anda? Jelaskan interpretasinya!',
    tips: 'Sebutkan nilai statistik (t-value, p-value, R²) dan artinya.',
    exampleAnswer:
      'Hipotesis diterima dengan t-value 3.45 > t-tabel 1.96 dan p-value 0.001 < 0.05. Artinya ada pengaruh signifikan motivasi terhadap kinerja dengan R² 0.65 (65% variance explained).',
  },
  // Hukum - Teori
  {
    id: 'hk-teo-1',
    fieldOfStudy: 'Hukum',
    category: 'teori',
    question: 'Apa teori hukum yang menjadi dasar analisis dalam penelitian Anda?',
    tips: 'Jelaskan teori hukum (positivisme, sosiologis, dll) dan relevansinya.',
    exampleAnswer:
      'Menggunakan teori kepastian hukum dari Gustav Radbruch yang menekankan bahwa hukum harus memberikan kepastian bagi masyarakat dalam bertindak.',
  },
  // Umum - Saran
  {
    id: 'um-sar-1',
    fieldOfStudy: 'Teknik Informatika',
    category: 'saran',
    question: 'Apa saran untuk penelitian selanjutnya berdasarkan keterbatasan penelitian Anda?',
    tips: 'Identifikasi keterbatasan dan berikan saran konkret untuk perbaikan.',
    exampleAnswer:
      'Keterbatasan: hanya menguji di satu lokasi. Saran: penelitian selanjutnya dapat memperluas cakupan ke multi-lokasi dan menambah variabel moderating.',
  },
];

// ==================== PERSONA TEMPLATES ====================
export const PERSONA_TEMPLATES = [
  {
    name: 'Fokus Metodologi',
    prompt:
      'Kamu adalah dosen yang sangat fokus pada metodologi penelitian. Tanyakan detail tentang sampling, instrumen, validitas, dan reliabilitas.',
  },
  {
    name: 'Fokus Referensi',
    prompt:
      'Kamu adalah dosen yang suka bertanya tentang referensi dan literatur. Tanyakan sumber teori, jurnal yang dirujuk, dan state of the art.',
  },
  {
    name: 'Fokus Aplikasi Praktis',
    prompt:
      'Kamu adalah dosen yang fokus pada aplikasi praktis. Tanyakan bagaimana hasil penelitian bisa diterapkan di dunia nyata.',
  },
  {
    name: 'Fokus Statistik',
    prompt:
      'Kamu adalah dosen yang ahli statistik. Tanyakan detail tentang uji statistik, asumsi, dan interpretasi hasil.',
  },
];
