import { FIELDS_OF_STUDY } from './types';

export type FieldOfStudy = (typeof FIELDS_OF_STUDY)[number];

export interface ThesisMeta {
  title?: string;
  fieldOfStudy?: FieldOfStudy;
}

// Baris kop sampul skripsi/tesis yang bukan judul.
const KOP_PATTERNS: RegExp[] = [
  /^(skripsi|tesis|thesis|disertasi|proposal(\s+(skripsi|tesis|penelitian))?|tugas akhir|karya tulis ilmiah|laporan( akhir| penelitian)?)$/i,
  /^(universitas|institut|sekolah tinggi|politeknik|akademi|stikes|stkip|stie|stis)\b/i,
  /^fakultas\b/i,
  /^(program studi|prodi|jurusan|departemen)\b/i,
  /^(diajukan|disusun|diajukan untuk|sebagai salah satu|untuk memenuhi|dalam rangka)\b/i,
  /^(oleh|nama|nim|npm|nirm|pembimbing|dosen pembimbing|penguji)\b\s*:?/i,
  /^(semarang|jakarta|surabaya|bandung|yogyakarta|malang|medan|makassar|palembang|denpasar|pontianak|banjarmasin|manado|padang|pekanbaru|batam|solo|surakarta|bogor|depok|tangerang|bekasi)\s*,?\s*\d{4}$/i,
  /^\d{4}$/,
  /^(bab|chapter)\s+([ivx]+|\d+)\b/i,
  /^(abstrak|abstract|kata pengantar|daftar isi|lembar pengesahan|pernyataan|persetujuan|motto|persembahan)$/i,
  /^[A-Z][a-z]+(\s+[A-Z][a-z]+){1,3}$/, // nama orang Title Case pendek
];

function isKop(line: string): boolean {
  return KOP_PATTERNS.some((p) => p.test(line));
}

function uppercaseRatio(line: string): number {
  const letters = line.replace(/[^A-Za-z]/g, '');
  if (!letters) return 0;
  const upper = letters.replace(/[^A-Z]/g, '').length;
  return upper / letters.length;
}

function cleanTitle(raw: string): string {
  return raw.replace(/\s+/g, ' ').replace(/^["“]|["”]$/g, '').trim();
}

function plausibleTitle(title: string): boolean {
  const words = title.split(/\s+/).filter(Boolean);
  return title.length >= 20 && title.length <= 240 && words.length >= 4;
}

function titleFromMarker(lines: string[]): string | undefined {
  for (const line of lines.slice(0, 60)) {
    const m = line.match(/^judul(\s+(skripsi|tesis|penelitian))?\s*[:\-]\s*(.+)$/i);
    if (m) {
      const title = cleanTitle(m[3]);
      if (plausibleTitle(title) && !isKop(title)) return title;
    }
  }
  return undefined;
}

function titleFromCover(lines: string[]): string | undefined {
  const head = lines.slice(0, 40);
  let best: string[] = [];

  for (let i = 0; i < head.length; i++) {
    const line = head[i];
    if (isKop(line) || line.length < 12 || line.length > 180) continue;
    if (uppercaseRatio(line) < 0.6) continue;

    // Gabung baris kapital berurutan, judul sampul sering terpotong.
    const group = [line];
    for (let j = i + 1; j < Math.min(i + 4, head.length); j++) {
      const next = head[j];
      if (isKop(next) || next.length < 4 || next.length > 180) break;
      if (uppercaseRatio(next) < 0.6) break;
      if (group.join(' ').length + next.length > 240) break;
      group.push(next);
    }
    if (group.join(' ').length > best.join(' ').length) best = group;
  }

  if (best.length === 0) return undefined;
  const title = cleanTitle(best.join(' '));
  return plausibleTitle(title) ? title : undefined;
}

const FIELD_KEYWORDS: Record<FieldOfStudy, string[]> = {
  'Teknik Informatika': ['teknik informatika', 'informatika', 'algoritma', 'pemrograman', 'machine learning', 'jaringan komputer', 'kecerdasan buatan', 'deep learning', 'citra digital'],
  'Sistem Informasi': ['sistem informasi', 'proses bisnis', 'enterprise resource planning', 'erp', 'e-commerce', 'sistem pendukung keputusan', 'tata kelola ti'],
  Manajemen: ['manajemen', 'pemasaran', 'sumber daya manusia', 'kewirausahaan', 'perilaku konsumen', 'kepemimpinan', 'kinerja karyawan'],
  Akuntansi: ['akuntansi', 'audit', 'laporan keuangan', 'perpajakan', 'neraca', 'akuntan', 'laba bersih'],
  Hukum: ['ilmu hukum', 'hukum pidana', 'hukum perdata', 'undang-undang', 'yurisprudensi', 'pasal', 'peradilan', 'terdakwa'],
  Psikologi: ['psikologi', 'kecemasan', 'kepribadian', 'regulasi emosi', 'kesejahteraan psikologis', 'stres akademik'],
  Kedokteran: ['kedokteran', 'pasien', 'klinis', 'diagnosis', 'rumah sakit', 'penyakit', 'terapi'],
  Farmasi: ['farmasi', 'formulasi', 'sediaan', 'apoteker', 'dosis obat', 'ekstrak', 'tablet'],
  'Teknik Sipil': ['teknik sipil', 'beton', 'struktur bangunan', 'jembatan', 'konstruksi', 'perkerasan jalan', 'drainase'],
  'Teknik Elektro': ['teknik elektro', 'rangkaian listrik', 'mikrokontroler', 'tegangan', 'motor listrik', 'sinyal', 'sensor'],
  Sastra: ['sastra', 'novel', 'puisi', 'cerpen', 'naratif', 'tokoh utama', 'stilistika'],
  Pendidikan: ['pendidikan', 'pembelajaran', 'hasil belajar', 'kurikulum', 'peserta didik', 'guru', 'siswa'],
  Pertanian: ['pertanian', 'petani', 'tanaman', 'pupuk', 'panen', 'lahan', 'padi', 'budidaya'],
};

function escapeRegExp(s: string): string {
  return s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

// Hitung kemunculan kata kunci sebagai kata utuh, bukan substring.
// 'hukum' tidak boleh match di 'menghukum' atau 'penghukuman'.
// akhiran posesif -nya/-ku/-mu tetap ditangkap karena itu kata yang sama.
function countKeyword(head: string, kw: string): number {
  const pattern = escapeRegExp(kw).replace(/ /g, '\\s+');
  const re = new RegExp(`\\b${pattern}(?:nya|ku|mu)?\\b`, 'g');
  return head.match(re)?.length ?? 0;
}

function detectField(text: string): FieldOfStudy | undefined {
  const head = text.slice(0, 20000).toLowerCase();
  const scores = new Map<FieldOfStudy, number>();

  for (const field of FIELDS_OF_STUDY) {
    let score = 0;
    const fieldPattern = escapeRegExp(field.toLowerCase()).replace(/ /g, '\\s+');
    // Penanda program studi eksplisit adalah bukti terkuat.
    // Terima "Program Studi: X", "Program Studi S1 X", "Prodi S2: X".
    if (
      new RegExp(
        `(?:program studi|prodi|jurusan)\\s*[:\\-]?\\s*(?:s[123]|d[34])?\\s*[:\\-]?\\s*${fieldPattern}\\b`
      ).test(head)
    )
      score += 10;
    if (new RegExp(`\\bfakultas\\s+${fieldPattern}\\b`).test(head)) score += 6;
    for (const kw of FIELD_KEYWORDS[field]) {
      const count = countKeyword(head, kw);
      score += Math.min(count, 3) * (kw.includes(' ') ? 2 : 1);
    }
    scores.set(field, score);
  }

  const sorted = [...scores.entries()].sort((a, b) => b[1] - a[1]);
  const [top, second] = sorted;
  if (!top || top[1] < 4) return undefined;
  if (second && second[1] === top[1]) return undefined; // seri, jangan menebak
  return top[0];
}

/**
 * Tebak judul dan bidang studi dari teks dokumen.
 * Kosong bila tidak cukup bukti, tidak pernah mengarang.
 */
export function extractThesisMeta(text: string): ThesisMeta {
  const lines = text
    .split('\n')
    .map((l) => l.replace(/\s+/g, ' ').trim())
    .filter(Boolean);

  const title = titleFromMarker(lines) ?? titleFromCover(lines);
  const fieldOfStudy = detectField(text);
  return { title, fieldOfStudy };
}
