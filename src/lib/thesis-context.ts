/**
 * Ringkas dokumen skripsi menjadi konteks aman untuk prompt awal AI.
 *
 * Server mode gratis menolak total teks di atas 24000 karakter per
 * permintaan, dan riwayat tanya jawab ikut terkirim di permintaan
 * berikutnya. Jadi prompt awal dibatasi jauh di bawah batas itu dan
 * hanya mengambil bagian yang paling berguna untuk diuji: judul,
 * abstrak, awal tiap bab, dan kesimpulan. Bagian yang diambil diberi
 * penanda, pemotongan berhenti di batas kalimat atau kata.
 */

/** Anggaran karakter prompt awal mode gratis, menyisakan ruang riwayat. */
export const FREE_CONTEXT_BUDGET = 12000;
/** Anggaran prompt awal mode API key sendiri, tetap dibatasi wajar. */
export const BYOK_CONTEXT_BUDGET = 30000;

export interface ThesisContextInput {
  title: string;
  abstract: string;
  fieldOfStudy: string;
  fullContent?: string;
}

interface Section {
  label: string;
  /** Posisi awal isi bagian di teks dokumen. */
  start: number;
  /** Prioritas ambil: makin kecil makin dulu dapat jatah. */
  priority: number;
  /** Jatah karakter maksimum bagian ini. */
  cap: number;
}

const SECTION_PATTERNS: { label: string; pattern: RegExp; priority: number; cap: number }[] = [
  { label: 'Kesimpulan', pattern: /^\s*(bab\s+(v|5)\b.*|kesimpulan(\s+dan\s+saran)?|penutup)\s*$/im, priority: 1, cap: 2200 },
  { label: 'Pendahuluan', pattern: /^\s*(bab\s+(i|1)\b.*|pendahuluan)\s*$/im, priority: 2, cap: 2000 },
  { label: 'Metode Penelitian', pattern: /^\s*(bab\s+(iii|3)\b.*|metode(ologi)?\s+penelitian)\s*$/im, priority: 3, cap: 2000 },
  { label: 'Hasil dan Pembahasan', pattern: /^\s*(bab\s+(iv|4)\b.*|hasil(\s+dan\s+pembahasan)?|pembahasan)\s*$/im, priority: 4, cap: 2000 },
  { label: 'Tinjauan Pustaka', pattern: /^\s*(bab\s+(ii|2)\b.*|tinjauan\s+pustaka|landasan\s+teori)\s*$/im, priority: 5, cap: 1200 },
  { label: 'Saran', pattern: /^\s*saran\s*$/im, priority: 6, cap: 800 },
];

/** Potong teks di batas kalimat, atau kata, tidak di tengah kata. */
export function truncateAtBoundary(text: string, maxChars: number): string {
  const clean = text.replace(/[ \t]+/g, ' ').trim();
  if (clean.length <= maxChars) return clean;
  const slice = clean.slice(0, maxChars);
  const sentenceEnd = Math.max(slice.lastIndexOf('. '), slice.lastIndexOf('.\n'));
  if (sentenceEnd > maxChars * 0.5) return slice.slice(0, sentenceEnd + 1).trim();
  const wordEnd = slice.lastIndexOf(' ');
  return (wordEnd > 0 ? slice.slice(0, wordEnd) : slice).trim();
}

function findSections(fullContent: string): Section[] {
  const found: Section[] = [];
  for (const def of SECTION_PATTERNS) {
    // Heading bisa muncul di daftar isi lebih dulu. Ambil kemunculan
    // terakhir yang masih menyisakan isi sesudahnya, itu bab aslinya.
    const global = new RegExp(def.pattern.source, 'gim');
    let last: RegExpExecArray | null = null;
    let match: RegExpExecArray | null;
    while ((match = global.exec(fullContent)) !== null) {
      if (fullContent.length - (match.index + match[0].length) > 200) last = match;
    }
    if (last) {
      found.push({
        label: def.label,
        start: last.index + last[0].length,
        priority: def.priority,
        cap: def.cap,
      });
    }
  }
  return found.sort((a, b) => a.priority - b.priority);
}

/**
 * Susun konteks penelitian untuk prompt awal.
 * Hasil selalu di bawah maxChars, judul dan abstrak selalu ikut.
 */
export function buildThesisContext(input: ThesisContextInput, maxChars: number): string {
  const title = input.title.trim();
  const field = input.fieldOfStudy.trim();
  const abstract = truncateAtBoundary(input.abstract, 2000);
  const full = (input.fullContent || '').trim();

  const head = [
    `Judul: "${title}"`,
    `Bidang Studi: ${field}`,
    '',
    '[Bagian: Abstrak]',
    abstract,
  ].join('\n');

  if (!full || full.length <= abstract.length) return head.slice(0, maxChars);

  const note =
    '\n\nCatatan: dokumen asli lebih panjang. Di bawah ini potongan terstruktur dari dokumen, bukan isi utuh.';
  let remaining = maxChars - head.length - note.length;
  if (remaining <= 200) return head.slice(0, maxChars);

  const parts: string[] = [head + note];
  const sections = findSections(full);

  if (sections.length === 0) {
    // Tanpa heading yang dikenali, ambil awal dan akhir dokumen.
    const headCap = Math.floor(remaining * 0.6);
    const tailCap = remaining - headCap - 60;
    parts.push(`\n[Bagian: Awal dokumen]\n${truncateAtBoundary(full, headCap)}`);
    if (tailCap > 200) {
      const tail = full.slice(-tailCap * 2);
      const tailStart = tail.search(/[A-Z][a-z]+[^.]*\./);
      parts.push(
        `\n[Bagian: Akhir dokumen]\n${truncateAtBoundary(tailStart >= 0 ? tail.slice(tailStart) : tail, tailCap)}`
      );
    }
    return parts.join('\n').slice(0, maxChars);
  }

  for (const section of sections) {
    if (remaining <= 200) break;
    // Isi bagian berhenti di heading bab berikutnya bila ada.
    const nextStarts = sections
      .map((s) => s.start)
      .filter((start) => start > section.start)
      .sort((a, b) => a - b);
    const end = nextStarts[0] ?? full.length;
    const body = full.slice(section.start, end).trim();
    if (body.length < 80) continue;
    const scaledCap = Math.round(section.cap * (maxChars / FREE_CONTEXT_BUDGET));
    const cap = Math.min(scaledCap, remaining - section.label.length - 16);
    if (cap <= 200) break;
    const excerpt = truncateAtBoundary(body, cap);
    parts.push(`\n[Bagian: ${section.label}]\n${excerpt}`);
    remaining -= excerpt.length + section.label.length + 16;
  }

  return parts.join('\n').slice(0, maxChars);
}
