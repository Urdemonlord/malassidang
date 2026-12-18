import type { ExaminerPersona, AIModel, BankSoalQuestion } from './types';

// ==================== DEFAULT EXAMINER PERSONAS ====================
export const DEFAULT_PERSONAS: ExaminerPersona[] = [
  {
    id: 'prof-hardono',
    name: 'Prof. Dr. Hardono, M.Kom',
    gender: 'male',
    description: 'Pakar Metodologi Penelitian • Tegas & Kritis • 25 tahun pengalaman',
    avatar: 'HH',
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
    gender: 'female',
    description: 'Ahli Pendidikan & Psikologi • Ramah & Supportif • Pembimbing favorit',
    avatar: 'SD',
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
    gender: 'male',
    description: 'Pakar Statistik & Analisis Data • Detail & Teknis • Ahli angka',
    avatar: 'WJ',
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
    gender: 'female',
    description: 'Pakar Manajemen & Bisnis • Praktis & Aplikatif • Koneksi industri luas',
    avatar: 'RK',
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
    gender: 'male',
    description: 'Pakar Hukum & Regulasi • Kritis & Analitis • Fokus aspek legal',
    avatar: 'AF',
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
    gender: 'female',
    description: 'Pakar Teknologi & Inovasi • Modern & Open-minded • Update tren terbaru',
    avatar: 'MI',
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
// Fallback list, verified live on OpenRouter on 18 Dec 2026.
// The context provider refreshes free models from the OpenRouter
// catalogue at runtime, so this list only covers a failed fetch.
export const AVAILABLE_MODELS: AIModel[] = [
  {
    id: 'google/gemma-4-31b-it:free',
    name: 'Gemma 4 31B (Free)',
    description: 'Model gratis dari Google',
    provider: 'Google',
    contextLength: 262144,
    isFree: true,
  },
  {
    id: 'google/gemma-4-26b-a4b-it:free',
    name: 'Gemma 4 26B A4B (Free)',
    description: 'Model gratis dari Google, lebih ringan',
    provider: 'Google',
    contextLength: 262144,
    isFree: true,
  },
  {
    id: 'z-ai/glm-5.3:free',
    name: 'GLM 5.3 (Free)',
    description: 'Model gratis dari Z.ai',
    provider: 'Z.ai',
    contextLength: 1048576,
    isFree: true,
  },
  {
    id: 'nvidia/nemotron-3-ultra-550b-a55b:free',
    name: 'Nemotron 3 Ultra (Free)',
    description: 'Model gratis dari NVIDIA',
    provider: 'NVIDIA',
    contextLength: 1000000,
    isFree: true,
  },
  {
    id: 'nvidia/nemotron-3.5-lightning:free',
    name: 'Nemotron 3.5 Lightning (Free)',
    description: 'Model gratis dari NVIDIA, cepat',
    provider: 'NVIDIA',
    contextLength: 1000000,
    isFree: true,
  },
  {
    id: 'openai/gpt-4o-mini',
    name: 'GPT-4o Mini',
    description: 'Model berbayar dari OpenAI, memakai saldo API key kamu',
    provider: 'OpenAI',
    contextLength: 128000,
    isFree: false,
  },
];

export const DEFAULT_MODEL_ID = 'google/gemma-4-31b-it:free';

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
  // Teknik Informatika
  {
    id: 'ti-has-1',
    fieldOfStudy: 'Teknik Informatika',
    category: 'hasil',
    question: 'Apa hasil utama pengujian sistem Anda dan bagaimana Anda menyimpulkan sistem layak digunakan?',
    tips: 'Sebutkan metrik hasil uji (akurasi, waktu respons, skor usability) dan ambang kelayakannya.',
    exampleAnswer: 'Black-box testing 24 skenario seluruhnya valid. Skor SUS 78,5 masuk kategori baik, sehingga sistem layak digunakan untuk lingkup pengujian ini.',
  },
  {
    id: 'ti-umum-1',
    fieldOfStudy: 'Teknik Informatika',
    category: 'umum',
    question: 'Apa kontribusi penelitian Anda dibanding sistem sejenis yang sudah ada?',
    tips: 'Bandingkan dengan penelitian atau produk terdahulu secara spesifik, bukan klaim umum.',
    exampleAnswer: 'Sistem sejenis belum menyediakan notifikasi real-time. Kontribusi penelitian ini adalah integrasi notifikasi dan rekap otomatis dalam satu alur kerja.',
  },
  {
    id: 'ti-teo-2',
    fieldOfStudy: 'Teknik Informatika',
    category: 'teori',
    question: 'Mengapa Anda memilih arsitektur atau framework tersebut? Apa kelemahannya?',
    tips: 'Jelaskan alasan teknis dan akui trade-off-nya.',
    exampleAnswer: 'Framework dipilih karena ekosistem library-nya lengkap dan dokumentasinya matang. Kelemahannya, ukuran bundle lebih besar dibanding alternatif yang lebih ringan.',
  },
  {
    id: 'ti-met-3',
    fieldOfStudy: 'Teknik Informatika',
    category: 'metodologi',
    question: 'Bagaimana Anda memastikan data yang dipakai sistem aman dan valid?',
    tips: 'Sebutkan validasi input, autentikasi, dan perlindungan data yang diterapkan.',
    exampleAnswer: 'Validasi dilakukan di sisi klien dan server, kata sandi di-hash, dan akses dibatasi per peran pengguna.',
  },
  // Manajemen
  {
    id: 'mn-teo-1',
    fieldOfStudy: 'Manajemen',
    category: 'teori',
    question: 'Teori apa yang menjelaskan hubungan antarvariabel dalam penelitian Anda?',
    tips: 'Sebutkan teori induk dan turunkan hipotesis dari teori itu.',
    exampleAnswer: 'Teori dua faktor Herzberg menjelaskan motivasi sebagai pendorong kinerja, sehingga hipotesis disusun dari faktor motivator dan hygiene.',
  },
  {
    id: 'mn-met-2',
    fieldOfStudy: 'Manajemen',
    category: 'metodologi',
    question: 'Bagaimana Anda menguji validitas dan reliabilitas instrumen kuesioner?',
    tips: 'Sebutkan uji yang dipakai dan nilai ambangnya.',
    exampleAnswer: 'Validitas diuji dengan korelasi item-total di atas r tabel, reliabilitas Cronbach alpha 0,82 di atas 0,70.',
  },
  {
    id: 'mn-has-2',
    fieldOfStudy: 'Manajemen',
    category: 'hasil',
    question: 'Variabel mana yang pengaruhnya paling dominan dan apa implikasi manajerialnya?',
    tips: 'Lihat koefisien beta terbesar, lalu terjemahkan ke tindakan nyata.',
    exampleAnswer: 'Motivasi paling dominan dengan beta 0,48. Implikasinya, perusahaan sebaiknya memprioritaskan program penghargaan dan pengembangan karier.',
  },
  {
    id: 'mn-umum-1',
    fieldOfStudy: 'Manajemen',
    category: 'umum',
    question: 'Apa keterbatasan penelitian Anda dari sisi generalisasi hasil?',
    tips: 'Akui cakupan sampel dan konteks organisasi yang diteliti.',
    exampleAnswer: 'Sampel hanya dari satu perusahaan, sehingga hasil belum tentu berlaku untuk industri atau budaya organisasi lain.',
  },
  {
    id: 'mn-sar-1',
    fieldOfStudy: 'Manajemen',
    category: 'saran',
    question: 'Saran praktis apa yang Anda berikan kepada manajemen perusahaan?',
    tips: 'Saran harus mengikuti temuan, bukan saran umum.',
    exampleAnswer: 'Karena beban kerja berpengaruh negatif, manajemen disarankan menata ulang pembagian tugas dan menambah staf pada unit dengan beban tertinggi.',
  },
  {
    id: 'mn-teo-2',
    fieldOfStudy: 'Manajemen',
    category: 'teori',
    question: 'Apa perbedaan penelitian Anda dengan penelitian terdahulu yang sejenis?',
    tips: 'Sebutkan perbedaan konteks, variabel, atau metode.',
    exampleAnswer: 'Penelitian terdahulu dilakukan di sektor perbankan, penelitian ini di perusahaan jasa dengan tambahan variabel beban kerja sebagai moderator.',
  },
  // Hukum
  {
    id: 'hk-met-1',
    fieldOfStudy: 'Hukum',
    category: 'metodologi',
    question: 'Jenis penelitian hukum apa yang Anda gunakan dan apa pendekatan yang dipakai?',
    tips: 'Bedakan normatif dan empiris, sebutkan pendekatan undang-undang, kasus, atau konseptual.',
    exampleAnswer: 'Penelitian hukum normatif dengan pendekatan perundang-undangan dan pendekatan kasus untuk melihat penerapan norma di putusan pengadilan.',
  },
  {
    id: 'hk-met-2',
    fieldOfStudy: 'Hukum',
    category: 'metodologi',
    question: 'Bahan hukum apa saja yang Anda gunakan dan bagaimana hierarkinya?',
    tips: 'Sebutkan bahan hukum primer, sekunder, tersier.',
    exampleAnswer: 'Bahan primer berupa undang-undang dan putusan, sekunder berupa jurnal dan buku, tersier berupa kamus hukum.',
  },
  {
    id: 'hk-has-1',
    fieldOfStudy: 'Hukum',
    category: 'hasil',
    question: 'Apa temuan utama analisis Anda terhadap peraturan yang diteliti?',
    tips: 'Sampaikan kesenjangan norma atau konflik aturan yang ditemukan.',
    exampleAnswer: 'Ditemukan tumpang tindih kewenangan antara dua peraturan sehingga menimbulkan ketidakpastian dalam penegakan.',
  },
  {
    id: 'hk-teo-2',
    fieldOfStudy: 'Hukum',
    category: 'teori',
    question: 'Bagaimana Anda membedakan antara das sein dan das sollen dalam penelitian ini?',
    tips: 'Jelaskan kesenjangan antara aturan dan praktik.',
    exampleAnswer: 'Das sollen adalah bunyi norma yang mewajibkan perlindungan, das sein menunjukkan praktik di lapangan yang belum menjalankan kewajiban itu.',
  },
  {
    id: 'hk-umum-1',
    fieldOfStudy: 'Hukum',
    category: 'umum',
    question: 'Mengapa isu hukum ini penting diteliti saat ini?',
    tips: 'Kaitkan dengan perkembangan regulasi atau kasus terbaru.',
    exampleAnswer: 'Isu ini penting karena regulasi baru berlaku tetapi petunjuk pelaksanaannya belum lengkap, sehingga menimbulkan multitafsir.',
  },
  {
    id: 'hk-sar-1',
    fieldOfStudy: 'Hukum',
    category: 'saran',
    question: 'Rekomendasi apa yang Anda berikan kepada pembentuk undang-undang?',
    tips: 'Rekomendasi harus konkret dan mengikuti kesimpulan.',
    exampleAnswer: 'Disarankan harmonisasi pasal yang tumpang tindih dan penambahan sanksi administratif yang jelas.',
  },
  {
    id: 'hk-has-2',
    fieldOfStudy: 'Hukum',
    category: 'hasil',
    question: 'Bagaimana putusan pengadilan yang Anda analisis menerapkan norma tersebut?',
    tips: 'Uraikan pertimbangan hakim, bukan hanya amar putusan.',
    exampleAnswer: 'Hakim menafsirkan norma secara teleologis dengan menekankan tujuan perlindungan, bukan sekadar bunyi teks pasal.',
  },
  // Kedokteran
  {
    id: 'kd-met-1',
    fieldOfStudy: 'Kedokteran',
    category: 'metodologi',
    question: 'Desain penelitian apa yang Anda gunakan dan mengapa cocok untuk pertanyaan penelitian ini?',
    tips: 'Sebutkan desain (cross-sectional, kohort, kasus kontrol) dan alasannya.',
    exampleAnswer: 'Desain cross-sectional dipilih karena tujuan penelitian menggambarkan hubungan paparan dan kejadian pada satu waktu dengan sumber daya terbatas.',
  },
  {
    id: 'kd-met-2',
    fieldOfStudy: 'Kedokteran',
    category: 'metodologi',
    question: 'Bagaimana Anda menghitung besar sampel dan menentukan kriteria inklusi eksklusi?',
    tips: 'Sebutkan rumus, asumsi prevalensi, dan kriteria yang jelas.',
    exampleAnswer: 'Besar sampel dihitung dengan rumus estimasi proporsi. Inklusi: pasien dewasa terdiagnosis, eksklusi: data rekam medis tidak lengkap.',
  },
  {
    id: 'kd-teo-1',
    fieldOfStudy: 'Kedokteran',
    category: 'teori',
    question: 'Jelaskan patofisiologi yang mendasari hubungan variabel bebas dan terikat Anda!',
    tips: 'Uraikan mekanisme biologis secara runtut.',
    exampleAnswer: 'Paparan memicu respons inflamasi kronis yang merusak jaringan, sehingga meningkatkan risiko kejadian yang diteliti.',
  },
  {
    id: 'kd-has-1',
    fieldOfStudy: 'Kedokteran',
    category: 'hasil',
    question: 'Bagaimana interpretasi nilai p dan interval kepercayaan pada hasil utama Anda?',
    tips: 'Jangan hanya menyebut signifikan, jelaskan besar efek dan presisinya.',
    exampleAnswer: 'Nilai p 0,02 dengan OR 2,1 dan IK 95 persen 1,1 sampai 4,0, artinya paparan berkaitan dengan odds kejadian sekitar dua kali lipat.',
  },
  {
    id: 'kd-has-2',
    fieldOfStudy: 'Kedokteran',
    category: 'hasil',
    question: 'Faktor perancu apa yang Anda kendalikan dan bagaimana caranya?',
    tips: 'Sebutkan variabel perancu dan analisis multivariat yang dipakai.',
    exampleAnswer: 'Usia, jenis kelamin, dan komorbid dikendalikan dengan regresi logistik multivariat.',
  },
  {
    id: 'kd-umum-1',
    fieldOfStudy: 'Kedokteran',
    category: 'umum',
    question: 'Apa keterbatasan penelitian Anda dan pengaruhnya terhadap kesimpulan?',
    tips: 'Akui bias seleksi, bias informasi, atau desain yang lemah.',
    exampleAnswer: 'Desain cross-sectional tidak bisa membuktikan hubungan sebab akibat, sehingga kesimpulan dibatasi pada asosiasi.',
  },
  {
    id: 'kd-sar-1',
    fieldOfStudy: 'Kedokteran',
    category: 'saran',
    question: 'Apa rekomendasi klinis atau kesehatan masyarakat dari temuan Anda?',
    tips: 'Rekomendasi harus sebanding dengan kekuatan bukti.',
    exampleAnswer: 'Disarankan skrining berkala pada kelompok berisiko, sambil menunggu bukti dari penelitian kohort.',
  },
  {
    id: 'kd-teo-2',
    fieldOfStudy: 'Kedokteran',
    category: 'teori',
    question: 'Bagaimana hasil Anda dibandingkan dengan penelitian sebelumnya?',
    tips: 'Sebutkan kesesuaian atau perbedaan dan dugaan penyebabnya.',
    exampleAnswer: 'Hasil sejalan dengan dua penelitian sebelumnya, perbedaan besar efek diduga karena perbedaan karakteristik populasi.',
  },
  // Pendidikan
  {
    id: 'pd-met-1',
    fieldOfStudy: 'Pendidikan',
    category: 'metodologi',
    question: 'Desain penelitian apa yang Anda gunakan untuk menguji pengaruh model pembelajaran?',
    tips: 'Sebutkan desain eksperimen atau PTK dan kelompok pembandingnya.',
    exampleAnswer: 'Quasi eksperimen dengan kelas eksperimen dan kelas kontrol, pretest dan posttest pada kedua kelompok.',
  },
  {
    id: 'pd-met-2',
    fieldOfStudy: 'Pendidikan',
    category: 'metodologi',
    question: 'Bagaimana Anda memastikan instrumen tes valid dan reliabel?',
    tips: 'Sebutkan validasi ahli, uji coba, dan koefisien reliabilitas.',
    exampleAnswer: 'Instrumen divalidasi dua ahli, diujicobakan, reliabilitas alpha 0,86.',
  },
  {
    id: 'pd-teo-1',
    fieldOfStudy: 'Pendidikan',
    category: 'teori',
    question: 'Teori belajar apa yang menjadi landasan model pembelajaran Anda?',
    tips: 'Kaitkan sintaks model dengan teori pendukungnya.',
    exampleAnswer: 'Konstruktivisme menjadi landasan, siswa membangun pengetahuan lewat diskusi dan pemecahan masalah.',
  },
  {
    id: 'pd-has-1',
    fieldOfStudy: 'Pendidikan',
    category: 'hasil',
    question: 'Bagaimana Anda menginterpretasikan peningkatan hasil belajar siswa?',
    tips: 'Gunakan gain ternormalisasi dan uji beda, bukan hanya rata-rata.',
    exampleAnswer: 'N-gain kelas eksperimen 0,62 kategori sedang, lebih tinggi dari kontrol 0,35, dan uji t menunjukkan perbedaan signifikan.',
  },
  {
    id: 'pd-has-2',
    fieldOfStudy: 'Pendidikan',
    category: 'hasil',
    question: 'Apa kendala yang muncul saat penerapan di kelas dan bagaimana Anda mengatasinya?',
    tips: 'Ceritakan kendala nyata dan penyesuaian yang dilakukan.',
    exampleAnswer: 'Waktu diskusi sering molor, diatasi dengan pembagian peran kelompok dan batas waktu per tahap.',
  },
  {
    id: 'pd-umum-1',
    fieldOfStudy: 'Pendidikan',
    category: 'umum',
    question: 'Apakah hasil penelitian ini bisa diterapkan di sekolah lain?',
    tips: 'Bahas kesamaan karakteristik siswa dan fasilitas.',
    exampleAnswer: 'Bisa diterapkan pada sekolah dengan karakteristik serupa, dengan penyesuaian media dan alokasi waktu.',
  },
  {
    id: 'pd-sar-1',
    fieldOfStudy: 'Pendidikan',
    category: 'saran',
    question: 'Saran apa yang Anda berikan kepada guru berdasarkan temuan ini?',
    tips: 'Saran praktis yang bisa langsung dipakai.',
    exampleAnswer: 'Guru disarankan menyiapkan lembar kerja bertahap dan rubrik penilaian proses, bukan hanya hasil akhir.',
  },
  {
    id: 'pd-teo-2',
    fieldOfStudy: 'Pendidikan',
    category: 'teori',
    question: 'Apa perbedaan model yang Anda teliti dengan pembelajaran konvensional?',
    tips: 'Bandingkan peran guru, siswa, dan aktivitas kelas.',
    exampleAnswer: 'Pada model ini siswa aktif menemukan konsep, guru berperan sebagai fasilitator, berbeda dengan ceramah satu arah.',
  },
  // Psikologi
  {
    id: 'ps-met-1',
    fieldOfStudy: 'Psikologi',
    category: 'metodologi',
    question: 'Skala psikologi apa yang Anda gunakan dan bagaimana proses adaptasinya?',
    tips: 'Sebutkan sumber skala, penerjemahan, dan uji coba.',
    exampleAnswer: 'Skala diadaptasi dengan forward-backward translation, lalu diujicobakan untuk melihat daya beda item.',
  },
  {
    id: 'ps-met-2',
    fieldOfStudy: 'Psikologi',
    category: 'metodologi',
    question: 'Bagaimana Anda menguji asumsi sebelum analisis utama?',
    tips: 'Sebutkan uji normalitas, linearitas, dan alasannya.',
    exampleAnswer: 'Normalitas diuji dengan Shapiro-Wilk dan linearitas dengan ANOVA, keduanya terpenuhi sehingga regresi dapat dilanjutkan.',
  },
  {
    id: 'ps-teo-1',
    fieldOfStudy: 'Psikologi',
    category: 'teori',
    question: 'Konstruk psikologi apa yang Anda teliti dan bagaimana definisi operasionalnya?',
    tips: 'Bedakan definisi konseptual dan operasional.',
    exampleAnswer: 'Stres akademik didefinisikan operasional sebagai skor total skala yang mencakup aspek fisik, emosi, dan perilaku.',
  },
  {
    id: 'ps-has-1',
    fieldOfStudy: 'Psikologi',
    category: 'hasil',
    question: 'Berapa sumbangan efektif variabel bebas Anda dan apa artinya?',
    tips: 'Sebutkan R square dan sisa variansnya.',
    exampleAnswer: 'R square 0,34, artinya variabel bebas menjelaskan 34 persen varians, sisanya dipengaruhi faktor lain di luar penelitian.',
  },
  {
    id: 'ps-has-2',
    fieldOfStudy: 'Psikologi',
    category: 'hasil',
    question: 'Bagaimana kategorisasi skor responden Anda dan dasar penentuannya?',
    tips: 'Jelaskan norma hipotetik atau empirik yang dipakai.',
    exampleAnswer: 'Kategorisasi memakai norma hipotetik berdasarkan rentang skor skala, mayoritas responden berada pada kategori sedang.',
  },
  {
    id: 'ps-umum-1',
    fieldOfStudy: 'Psikologi',
    category: 'umum',
    question: 'Apa isu etik dalam penelitian Anda dan bagaimana Anda menanganinya?',
    tips: 'Sebutkan informed consent, kerahasiaan, dan hak mundur.',
    exampleAnswer: 'Responden menandatangani informed consent, data dianonimkan, dan responden boleh berhenti kapan saja.',
  },
  {
    id: 'ps-sar-1',
    fieldOfStudy: 'Psikologi',
    category: 'saran',
    question: 'Intervensi apa yang Anda sarankan berdasarkan temuan ini?',
    tips: 'Saran harus mengikuti variabel yang terbukti berpengaruh.',
    exampleAnswer: 'Disarankan program pelatihan regulasi emosi karena variabel itu yang paling kuat berkaitan dengan penurunan stres.',
  },
  {
    id: 'ps-teo-2',
    fieldOfStudy: 'Psikologi',
    category: 'teori',
    question: 'Teori siapa yang Anda pakai dan mengapa teori itu yang dipilih?',
    tips: 'Sebutkan tokoh, asumsi dasar, dan relevansinya.',
    exampleAnswer: 'Teori appraisal Lazarus dipilih karena menekankan penilaian individu terhadap tuntutan sebagai penentu stres.',
  },
  // Teknik Sipil
  {
    id: 'ts-met-1',
    fieldOfStudy: 'Teknik Sipil',
    category: 'metodologi',
    question: 'Metode apa yang Anda gunakan untuk pengumpulan data lapangan?',
    tips: 'Sebutkan survei, pengujian laboratorium, atau data sekunder.',
    exampleAnswer: 'Data primer dari survei lapangan dan uji laboratorium, data sekunder dari instansi terkait.',
  },
  {
    id: 'ts-met-2',
    fieldOfStudy: 'Teknik Sipil',
    category: 'metodologi',
    question: 'Standar atau pedoman apa yang menjadi acuan perhitungan Anda?',
    tips: 'Sebutkan SNI atau pedoman teknis yang relevan.',
    exampleAnswer: 'Perhitungan mengacu pada SNI yang berlaku untuk pembebanan dan perencanaan struktur.',
  },
  {
    id: 'ts-teo-1',
    fieldOfStudy: 'Teknik Sipil',
    category: 'teori',
    question: 'Jelaskan konsep dasar yang mendasari analisis struktur atau perencanaan Anda!',
    tips: 'Uraikan prinsip keseimbangan, kekuatan bahan, atau hidrologi sesuai topik.',
    exampleAnswer: 'Analisis didasarkan pada keseimbangan gaya dan kapasitas penampang terhadap beban rencana.',
  },
  {
    id: 'ts-has-1',
    fieldOfStudy: 'Teknik Sipil',
    category: 'hasil',
    question: 'Bagaimana hasil perhitungan Anda dibandingkan dengan syarat keamanan?',
    tips: 'Sebutkan rasio kapasitas terhadap kebutuhan.',
    exampleAnswer: 'Rasio kapasitas terhadap beban 1,35, di atas syarat minimum, sehingga desain dinyatakan aman.',
  },
  {
    id: 'ts-has-2',
    fieldOfStudy: 'Teknik Sipil',
    category: 'hasil',
    question: 'Faktor apa yang paling mempengaruhi hasil analisis Anda?',
    tips: 'Lakukan penalaran sensitivitas sederhana.',
    exampleAnswer: 'Kualitas tanah dasar paling berpengaruh, perubahan parameter tanah mengubah hasil secara signifikan.',
  },
  {
    id: 'ts-umum-1',
    fieldOfStudy: 'Teknik Sipil',
    category: 'umum',
    question: 'Apa asumsi penting dalam penelitian Anda dan apa risikonya bila asumsi itu meleset?',
    tips: 'Akui asumsi beban, material, atau kondisi lapangan.',
    exampleAnswer: 'Beban diasumsikan statis, bila beban dinamis dominan hasil perhitungan perlu ditinjau ulang.',
  },
  {
    id: 'ts-sar-1',
    fieldOfStudy: 'Teknik Sipil',
    category: 'saran',
    question: 'Rekomendasi teknis apa yang Anda berikan untuk pelaksanaan di lapangan?',
    tips: 'Saran harus bisa dilaksanakan dan terukur.',
    exampleAnswer: 'Disarankan pengujian tanah tambahan pada titik kritis sebelum konstruksi dimulai.',
  },
  {
    id: 'ts-teo-2',
    fieldOfStudy: 'Teknik Sipil',
    category: 'teori',
    question: 'Mengapa Anda memilih material atau metode konstruksi tersebut?',
    tips: 'Bandingkan kekuatan, biaya, dan ketersediaan.',
    exampleAnswer: 'Material dipilih karena kuat tekan memenuhi syarat dan tersedia lokal sehingga biaya angkut lebih rendah.',
  },
  // Pertanian
  {
    id: 'pt-met-1',
    fieldOfStudy: 'Pertanian',
    category: 'metodologi',
    question: 'Rancangan percobaan apa yang Anda gunakan dan mengapa?',
    tips: 'Sebutkan RAL atau RAK, ulangan, dan alasannya.',
    exampleAnswer: 'Rancangan acak kelompok dengan tiga ulangan untuk mengendalikan perbedaan kesuburan lahan.',
  },
  {
    id: 'pt-met-2',
    fieldOfStudy: 'Pertanian',
    category: 'metodologi',
    question: 'Bagaimana Anda menentukan dosis perlakuan dan parameter pengamatan?',
    tips: 'Kaitkan dosis dengan rekomendasi atau penelitian sebelumnya.',
    exampleAnswer: 'Dosis mengacu pada rekomendasi pemupukan setempat, parameter meliputi tinggi tanaman, jumlah daun, dan hasil panen.',
  },
  {
    id: 'pt-teo-1',
    fieldOfStudy: 'Pertanian',
    category: 'teori',
    question: 'Jelaskan mekanisme kerja perlakuan Anda terhadap pertumbuhan tanaman!',
    tips: 'Uraikan peran unsur hara atau agens hayati secara runtut.',
    exampleAnswer: 'Unsur nitrogen mendukung pembentukan klorofil sehingga fotosintesis dan pertumbuhan vegetatif meningkat.',
  },
  {
    id: 'pt-has-1',
    fieldOfStudy: 'Pertanian',
    category: 'hasil',
    question: 'Bagaimana hasil uji lanjut Anda dan perlakuan mana yang terbaik?',
    tips: 'Sebutkan ANOVA dan uji lanjut seperti DMRT atau BNT.',
    exampleAnswer: 'ANOVA signifikan, uji DMRT menunjukkan dosis menengah berbeda nyata dan memberi hasil tertinggi.',
  },
  {
    id: 'pt-has-2',
    fieldOfStudy: 'Pertanian',
    category: 'hasil',
    question: 'Apakah peningkatan hasil sebanding dengan biaya perlakuan?',
    tips: 'Hitung sederhana tambahan hasil dibanding tambahan biaya.',
    exampleAnswer: 'Tambahan hasil menutup biaya pupuk dan masih memberi keuntungan, sedangkan dosis tertinggi tidak ekonomis.',
  },
  {
    id: 'pt-umum-1',
    fieldOfStudy: 'Pertanian',
    category: 'umum',
    question: 'Apa keterbatasan percobaan Anda dari sisi musim dan lokasi?',
    tips: 'Akui satu musim tanam dan satu lokasi.',
    exampleAnswer: 'Percobaan hanya satu musim di satu lokasi, hasil bisa berbeda pada musim hujan atau tanah berbeda.',
  },
  {
    id: 'pt-sar-1',
    fieldOfStudy: 'Pertanian',
    category: 'saran',
    question: 'Rekomendasi apa yang Anda berikan kepada petani?',
    tips: 'Saran dosis dan cara aplikasi yang jelas.',
    exampleAnswer: 'Petani disarankan memakai dosis menengah dengan aplikasi bertahap sesuai fase pertumbuhan.',
  },
  {
    id: 'pt-teo-2',
    fieldOfStudy: 'Pertanian',
    category: 'teori',
    question: 'Faktor lingkungan apa yang dapat mempengaruhi hasil percobaan Anda?',
    tips: 'Sebutkan curah hujan, suhu, hama, dan pengendaliannya.',
    exampleAnswer: 'Serangan hama dan curah hujan tinggi dapat menekan hasil, dikendalikan dengan pengamatan rutin dan pengendalian terpadu.',
  },
  // Sistem Informasi
  {
    id: 'si-met-1',
    fieldOfStudy: 'Sistem Informasi',
    category: 'metodologi',
    question: 'Bagaimana Anda menganalisis kebutuhan pengguna sebelum merancang sistem informasi ini?',
    tips: 'Sebutkan teknik elisitasi kebutuhan dan siapa respondennya.',
    exampleAnswer: 'Kebutuhan digali lewat wawancara dan observasi proses bisnis, lalu divalidasi dengan pengguna kunci sebelum perancangan.',
  },
  {
    id: 'si-met-2',
    fieldOfStudy: 'Sistem Informasi',
    category: 'metodologi',
    question: 'Mengapa Anda memilih metode pengembangan ini dibanding metode lain?',
    tips: 'Kaitkan pilihan metode dengan skala dan kepastian kebutuhan.',
    exampleAnswer: 'Prototype dipilih karena kebutuhan pengguna belum stabil, sehingga umpan balik awal mengurangi risiko salah rancang.',
  },
  {
    id: 'si-teo-1',
    fieldOfStudy: 'Sistem Informasi',
    category: 'teori',
    question: 'Jelaskan perbedaan sistem informasi manajemen dan sistem pendukung keputusan dalam konteks penelitian Anda!',
    tips: 'Beri definisi singkat lalu posisi sistem Anda.',
    exampleAnswer: 'SIM menyajikan laporan rutin, SPK membantu keputusan semi-terstruktur. Sistem saya termasuk SPK karena memberi rekomendasi berbasis kriteria.',
  },
  {
    id: 'si-has-1',
    fieldOfStudy: 'Sistem Informasi',
    category: 'hasil',
    question: 'Bagaimana hasil pengujian penerimaan pengguna terhadap sistem Anda?',
    tips: 'Sebutkan instrumen, jumlah responden, dan skor.',
    exampleAnswer: 'UAT dengan 25 pengguna memberi skor kepuasan 4,2 dari 5, fitur laporan paling membantu menurut responden.',
  },
  {
    id: 'si-has-2',
    fieldOfStudy: 'Sistem Informasi',
    category: 'hasil',
    question: 'Apakah sistem Anda terbukti mempercepat proses dibanding cara manual?',
    tips: 'Bandingkan waktu proses sebelum dan sesudah.',
    exampleAnswer: 'Waktu rekap turun dari dua hari menjadi kurang dari satu jam karena data terpusat dan laporan otomatis.',
  },
  {
    id: 'si-umum-1',
    fieldOfStudy: 'Sistem Informasi',
    category: 'umum',
    question: 'Apa risiko terbesar bila sistem ini diterapkan di organisasi yang lebih besar?',
    tips: 'Sebutkan skala data, hak akses, dan pelatihan.',
    exampleAnswer: 'Risiko utamanya manajemen hak akses dan migrasi data lama, perlu peran admin dan pelatihan bertahap.',
  },
  {
    id: 'si-sar-1',
    fieldOfStudy: 'Sistem Informasi',
    category: 'saran',
    question: 'Pengembangan apa yang Anda sarankan untuk penelitian berikutnya?',
    tips: 'Usulkan fitur atau integrasi yang terukur.',
    exampleAnswer: 'Penelitian berikutnya dapat mengintegrasikan notifikasi dan dashboard analitik agar keputusan lebih cepat.',
  },
  {
    id: 'si-teo-2',
    fieldOfStudy: 'Sistem Informasi',
    category: 'teori',
    question: 'Bagaimana Anda menjaga keamanan dan integritas data dalam sistem ini?',
    tips: 'Sebutkan autentikasi, otorisasi, dan backup.',
    exampleAnswer: 'Akses dibatasi per peran, kata sandi terenkripsi, dan backup berkala menjaga data dari kehilangan.',
  },
  // Akuntansi
  {
    id: 'ak-met-1',
    fieldOfStudy: 'Akuntansi',
    category: 'metodologi',
    question: 'Bagaimana Anda menentukan sampel perusahaan dan periode pengamatan dalam penelitian ini?',
    tips: 'Sebutkan kriteria purposive sampling dan jumlah akhir sampel.',
    exampleAnswer: 'Sampel dipilih dari perusahaan terdaftar yang menerbitkan laporan lengkap selama periode pengamatan, diperoleh 42 perusahaan.',
  },
  {
    id: 'ak-met-2',
    fieldOfStudy: 'Akuntansi',
    category: 'metodologi',
    question: 'Mengapa Anda menggunakan regresi data panel, bukan regresi biasa?',
    tips: 'Jelaskan keunggulan data panel dan uji pemilihan model.',
    exampleAnswer: 'Data panel menggabungkan dimensi perusahaan dan waktu. Uji Chow dan Hausman menentukan model efek tetap yang paling sesuai.',
  },
  {
    id: 'ak-teo-1',
    fieldOfStudy: 'Akuntansi',
    category: 'teori',
    question: 'Jelaskan teori agensi dan kaitannya dengan variabel penelitian Anda!',
    tips: 'Hubungkan konflik kepentingan pemilik dan manajemen dengan variabel.',
    exampleAnswer: 'Teori agensi menjelaskan konflik pemilik dan manajemen, sehingga tata kelola dipakai menekan perilaku oportunistik.',
  },
  {
    id: 'ak-has-1',
    fieldOfStudy: 'Akuntansi',
    category: 'hasil',
    question: 'Variabel mana yang berpengaruh signifikan dan bagaimana interpretasi ekonominya?',
    tips: 'Sebutkan koefisien, signifikansi, dan arti praktis.',
    exampleAnswer: 'Profitabilitas berpengaruh positif signifikan, artinya perusahaan yang lebih laba cenderung membagikan dividen lebih besar.',
  },
  {
    id: 'ak-has-2',
    fieldOfStudy: 'Akuntansi',
    category: 'hasil',
    question: 'Bagaimana Anda mengatasi masalah asumsi klasik pada model Anda?',
    tips: 'Sebutkan uji normalitas, multikolinearitas, heteroskedastisitas.',
    exampleAnswer: 'Uji asumsi klasik dilakukan, heteroskedastisitas ditangani dengan standard error robust agar kesimpulan tetap valid.',
  },
  {
    id: 'ak-umum-1',
    fieldOfStudy: 'Akuntansi',
    category: 'umum',
    question: 'Apa keterbatasan penelitian Anda dari sisi data sekunder?',
    tips: 'Akui ketergantungan pada laporan yang dipublikasikan.',
    exampleAnswer: 'Data bergantung pada laporan tahunan yang diterbitkan, perusahaan yang tidak lengkap datanya terpaksa dikeluarkan.',
  },
  {
    id: 'ak-sar-1',
    fieldOfStudy: 'Akuntansi',
    category: 'saran',
    question: 'Saran apa yang Anda berikan kepada investor dan manajemen?',
    tips: 'Saran harus mengikuti hasil, bukan umum.',
    exampleAnswer: 'Investor disarankan memperhatikan profitabilitas dan arus kas, manajemen menjaga konsistensi kebijakan dividen.',
  },
  {
    id: 'ak-teo-2',
    fieldOfStudy: 'Akuntansi',
    category: 'teori',
    question: 'Apa perbedaan laba akuntansi dan arus kas, dan mengapa keduanya penting?',
    tips: 'Jelaskan akrual versus kas.',
    exampleAnswer: 'Laba memakai dasar akrual, arus kas menunjukkan uang nyata. Keduanya bersama memberi gambaran kinerja dan likuiditas.',
  },
  // Farmasi
  {
    id: 'fa-met-1',
    fieldOfStudy: 'Farmasi',
    category: 'metodologi',
    question: 'Bagaimana Anda merancang formulasi dan menentukan variabel yang diubah?',
    tips: 'Sebutkan variabel bebas, terikat, dan terkendali.',
    exampleAnswer: 'Konsentrasi bahan pengikat diubah tiga tingkat, sedangkan bahan aktif dan proses dibuat tetap agar pengaruhnya terisolasi.',
  },
  {
    id: 'fa-met-2',
    fieldOfStudy: 'Farmasi',
    category: 'metodologi',
    question: 'Mengapa Anda memilih metode pengujian ini untuk mengukur kadar zat aktif?',
    tips: 'Jelaskan validitas metode dan parameter validasinya.',
    exampleAnswer: 'Metode dipilih karena selektif, divalidasi lewat linearitas, akurasi, dan presisi sesuai pedoman.',
  },
  {
    id: 'fa-teo-1',
    fieldOfStudy: 'Farmasi',
    category: 'teori',
    question: 'Jelaskan mekanisme kerja zat aktif yang Anda teliti!',
    tips: 'Sebutkan target, jalur, dan efek farmakologinya.',
    exampleAnswer: 'Zat aktif bekerja menghambat enzim target sehingga produksi mediator inflamasi menurun dan gejala mereda.',
  },
  {
    id: 'fa-has-1',
    fieldOfStudy: 'Farmasi',
    category: 'hasil',
    question: 'Formula mana yang paling baik dan berdasarkan parameter apa?',
    tips: 'Bandingkan hasil uji fisik dan kadar antarformula.',
    exampleAnswer: 'Formula kedua terbaik karena kekerasan, kerapuhan, waktu hancur, dan kadarnya semua memenuhi syarat.',
  },
  {
    id: 'fa-has-2',
    fieldOfStudy: 'Farmasi',
    category: 'hasil',
    question: 'Apakah hasil uji stabilitas Anda memenuhi syarat selama penyimpanan?',
    tips: 'Sebutkan kondisi, durasi, dan parameter yang berubah.',
    exampleAnswer: 'Selama tiga bulan penyimpanan dipercepat kadar tetap dalam rentang syarat dan tidak ada perubahan fisik berarti.',
  },
  {
    id: 'fa-umum-1',
    fieldOfStudy: 'Farmasi',
    category: 'umum',
    question: 'Apa keterbatasan penelitian Anda sebelum produk ini bisa dipasarkan?',
    tips: 'Sebutkan uji lanjutan dan regulasi.',
    exampleAnswer: 'Masih perlu uji stabilitas jangka panjang, uji keamanan, dan izin edar sebelum dipasarkan.',
  },
  {
    id: 'fa-sar-1',
    fieldOfStudy: 'Farmasi',
    category: 'saran',
    question: 'Pengembangan apa yang Anda sarankan untuk penelitian selanjutnya?',
    tips: 'Usulkan optimasi atau uji in vivo bila relevan.',
    exampleAnswer: 'Penelitian berikutnya dapat mengoptimasi formula dengan desain faktorial dan menguji pelepasan zat aktif.',
  },
  {
    id: 'fa-teo-2',
    fieldOfStudy: 'Farmasi',
    category: 'teori',
    question: 'Mengapa bahan tambahan tertentu Anda gunakan dalam formulasi ini?',
    tips: 'Jelaskan fungsi tiap eksipien utama.',
    exampleAnswer: 'Pengikat memberi kekompakan tablet, penghancur mempercepat hancur, pelicin memudahkan pencetakan.',
  },
  // Teknik Elektro
  {
    id: 'te-met-1',
    fieldOfStudy: 'Teknik Elektro',
    category: 'metodologi',
    question: 'Bagaimana Anda merancang dan mensimulasikan rangkaian atau sistem dalam penelitian ini?',
    tips: 'Sebutkan perangkat lunak simulasi dan parameter desain.',
    exampleAnswer: 'Rangkaian dirancang dari perhitungan awal lalu disimulasikan untuk memeriksa tegangan, arus, dan respons transien.',
  },
  {
    id: 'te-met-2',
    fieldOfStudy: 'Teknik Elektro',
    category: 'metodologi',
    question: 'Bagaimana Anda mengukur kinerja alat yang Anda buat?',
    tips: 'Sebutkan alat ukur, titik ukur, dan pengulangan.',
    exampleAnswer: 'Pengukuran memakai osiloskop dan multimeter pada beberapa titik, diulang tiga kali lalu dirata-rata.',
  },
  {
    id: 'te-teo-1',
    fieldOfStudy: 'Teknik Elektro',
    category: 'teori',
    question: 'Jelaskan prinsip kerja sistem kendali yang Anda gunakan!',
    tips: 'Sebutkan umpan balik, setpoint, dan aktuator.',
    exampleAnswer: 'Sensor membaca keluaran, pengendali membandingkan dengan setpoint, lalu mengatur aktuator untuk mengoreksi selisih.',
  },
  {
    id: 'te-has-1',
    fieldOfStudy: 'Teknik Elektro',
    category: 'hasil',
    question: 'Seberapa besar galat antara hasil simulasi dan pengukuran nyata?',
    tips: 'Sebutkan angka galat dan penyebabnya.',
    exampleAnswer: 'Galat rata-rata sekitar empat persen, disebabkan toleransi komponen dan rugi-rugi pada rangkaian nyata.',
  },
  {
    id: 'te-has-2',
    fieldOfStudy: 'Teknik Elektro',
    category: 'hasil',
    question: 'Apakah sistem Anda memenuhi spesifikasi yang direncanakan?',
    tips: 'Bandingkan target dan capaian satu per satu.',
    exampleAnswer: 'Sebagian besar spesifikasi tercapai, hanya waktu respons sedikit lebih lambat dari target awal.',
  },
  {
    id: 'te-umum-1',
    fieldOfStudy: 'Teknik Elektro',
    category: 'umum',
    question: 'Apa keterbatasan alat Anda dari sisi keamanan dan keandalan?',
    tips: 'Sebutkan proteksi dan kondisi operasi aman.',
    exampleAnswer: 'Alat belum dilengkapi proteksi arus lebih dan hanya teruji pada beban ringan, perlu pengujian beban penuh.',
  },
  {
    id: 'te-sar-1',
    fieldOfStudy: 'Teknik Elektro',
    category: 'saran',
    question: 'Perbaikan apa yang Anda sarankan untuk pengembangan berikutnya?',
    tips: 'Usulkan komponen atau metode yang lebih baik.',
    exampleAnswer: 'Pengembangan berikutnya dapat memakai pengendali digital dan sensor yang lebih presisi untuk menekan galat.',
  },
  {
    id: 'te-teo-2',
    fieldOfStudy: 'Teknik Elektro',
    category: 'teori',
    question: 'Mengapa Anda memilih komponen atau topologi ini dibanding alternatifnya?',
    tips: 'Bandingkan efisiensi, biaya, dan kompleksitas.',
    exampleAnswer: 'Topologi ini dipilih karena efisiensinya tinggi dan komponennya mudah diperoleh, meski rangkaiannya sedikit lebih rumit.',
  },
  // Sastra
  {
    id: 'sa-met-1',
    fieldOfStudy: 'Sastra',
    category: 'metodologi',
    question: 'Mengapa Anda memilih pendekatan atau teori sastra ini untuk menganalisis karya tersebut?',
    tips: 'Kaitkan teori dengan rumusan masalah.',
    exampleAnswer: 'Pendekatan struktural dipilih karena fokus penelitian pada unsur intrinsik dan hubungan antarelemen cerita.',
  },
  {
    id: 'sa-met-2',
    fieldOfStudy: 'Sastra',
    category: 'metodologi',
    question: 'Bagaimana Anda mengumpulkan dan mengklasifikasikan data dari teks?',
    tips: 'Jelaskan teknik baca catat dan kartu data.',
    exampleAnswer: 'Data dikumpulkan dengan teknik baca catat, kutipan relevan diklasifikasikan sesuai kategori analisis.',
  },
  {
    id: 'sa-teo-1',
    fieldOfStudy: 'Sastra',
    category: 'teori',
    question: 'Jelaskan konsep utama teori yang Anda pakai dengan bahasa Anda sendiri!',
    tips: 'Hindari mengutip definisi tanpa pemahaman.',
    exampleAnswer: 'Konsep utamanya adalah bahwa makna teks lahir dari relasi antarunsur, bukan dari satu unsur yang berdiri sendiri.',
  },
  {
    id: 'sa-has-1',
    fieldOfStudy: 'Sastra',
    category: 'hasil',
    question: 'Temuan apa yang paling menonjol dari analisis Anda?',
    tips: 'Sebutkan temuan utama dan bukti kutipannya.',
    exampleAnswer: 'Konflik batin tokoh utama paling menonjol, ditunjukkan lewat monolog dan pilihan-pilihan yang ia ambil.',
  },
  {
    id: 'sa-has-2',
    fieldOfStudy: 'Sastra',
    category: 'hasil',
    question: 'Bagaimana temuan Anda berbeda dari penelitian terdahulu?',
    tips: 'Bandingkan fokus, objek, atau hasil.',
    exampleAnswer: 'Penelitian terdahulu fokus pada tema, penelitian saya menunjukkan bagaimana struktur alur membangun tema itu.',
  },
  {
    id: 'sa-umum-1',
    fieldOfStudy: 'Sastra',
    category: 'umum',
    question: 'Apa keterbatasan analisis Anda sebagai peneliti?',
    tips: 'Akui subjektivitas interpretasi.',
    exampleAnswer: 'Interpretasi bersifat subjektif, peneliti lain dapat membaca teks yang sama dengan penekanan berbeda.',
  },
  {
    id: 'sa-sar-1',
    fieldOfStudy: 'Sastra',
    category: 'saran',
    question: 'Saran apa yang Anda berikan untuk penelitian sastra berikutnya?',
    tips: 'Usulkan objek atau pendekatan lain.',
    exampleAnswer: 'Penelitian berikutnya dapat memakai pendekatan sosiologi sastra untuk melihat konteks sosial karya ini.',
  },
  {
    id: 'sa-teo-2',
    fieldOfStudy: 'Sastra',
    category: 'teori',
    question: 'Bagaimana hubungan antara unsur intrinsik yang Anda bahas?',
    tips: 'Jelaskan saling ketergantungan tema, tokoh, alur, latar.',
    exampleAnswer: 'Tema terwujud lewat tokoh, tokoh bergerak dalam alur, dan latar memperkuat suasana konflik.',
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
