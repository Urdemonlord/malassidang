/**
 * Slide presentasi otomatis dari naskah skripsi.
 *
 * Tanpa AI: slide disusun dari heading bab dokumen yang diupload.
 * Tanpa upload, slide hanya dari judul dan abstrak, labelnya jujur.
 * Poin slide adalah kalimat asli naskah yang dipotong pendek,
 * bukan ringkasan karangan.
 */

export type SessionMode = 'presentasi' | 'langsung';

export const SESSION_MODE_KEY = 'gladi-session-mode';

export function parseSessionMode(value: string | null): SessionMode {
  return value === 'langsung' ? 'langsung' : 'presentasi';
}

export interface SlideRenderRun {
  text: string;
  sizePt?: number;
  bold?: boolean;
  italic?: boolean;
  underline?: boolean;
  color?: string;
  font?: string;
}

export interface SlideRenderParagraph {
  runs: SlideRenderRun[];
  align?: 'l' | 'ctr' | 'r' | 'just';
  level?: number;
  spaceBeforePt?: number;
  spaceAfterPt?: number;
  lineSpacing?: number;
  bullet?: boolean;
}

/** Crop gambar a:srcRect, pecahan 0..1 dari tiap sisi. */
export interface SlideImageCrop {
  left: number;
  top: number;
  right: number;
  bottom: number;
}

export interface SlideRenderShape {
  kind: 'shape' | 'picture';
  geom?: string;
  x: number;
  y: number;
  w: number;
  h: number;
  rotation?: number;
  /** Cermin horizontal dari a:xfrm flipH. */
  flipH?: boolean;
  /** Cermin vertikal dari a:xfrm flipV. */
  flipV?: boolean;
  fill?: string;
  line?: string;
  lineWidthPt?: number;
  anchor?: 't' | 'ctr' | 'b';
  paragraphs?: SlideRenderParagraph[];
  imageDataUrl?: string;
  imageCrop?: SlideImageCrop;
}

/** Tampilan slide asli dari PPTX. Koordinat x/y/w/h dalam EMU asli slide. */
export interface SlideRender {
  widthEmu: number;
  heightEmu: number;
  background?: string;
  backgroundImageDataUrl?: string;
  backgroundImageCrop?: SlideImageCrop;
  shapes: SlideRenderShape[];
}

export interface PresentationSlide {
  id: string;
  title: string;
  bullets: string[];
  /** Asal isi slide, ditampilkan jujur ke mahasiswa. */
  source: 'dokumen' | 'abstrak' | 'ppt';
  /** Render setia-asli, hanya ada untuk slide dari PPTX. */
  render?: SlideRender;
  /** Catatan jujur bila gambar slide ini dilewati karena budget. */
  imageNote?: string;
}

export interface SlideInput {
  title: string;
  abstract: string;
  fieldOfStudy: string;
  fullContent?: string;
}

const SECTION_DEFS: { id: string; title: string; pattern: RegExp }[] = [
  { id: 'latar', title: 'Latar Belakang', pattern: /^\s*(bab\s+(i|1)\b.*|pendahuluan|latar\s+belakang)\s*$/im },
  { id: 'metode', title: 'Metode Penelitian', pattern: /^\s*(bab\s+(iii|3)\b.*|metode(ologi)?\s+penelitian)\s*$/im },
  { id: 'hasil', title: 'Hasil dan Pembahasan', pattern: /^\s*(bab\s+(iv|4)\b.*|hasil(\s+dan\s+pembahasan)?|pembahasan)\s*$/im },
  { id: 'kesimpulan', title: 'Kesimpulan', pattern: /^\s*(bab\s+(v|5)\b.*|kesimpulan(\s+dan\s+saran)?|penutup)\s*$/im },
];

/** Kalimat pertama yang layak jadi poin, dipotong di batas kata. */
export function bulletsFromText(text: string, max = 4, maxChars = 140): string[] {
  const clean = text.replace(/\s+/g, ' ').trim();
  if (!clean) return [];
  const sentences = clean.match(/[^.!?]+[.!?]+/g) || [clean];
  const bullets: string[] = [];
  for (const raw of sentences) {
    const sentence = raw.trim();
    // Lewati kalimat terlalu pendek, daftar isi, dan baris angka.
    if (sentence.length < 30) continue;
    if (/^[\d\s.]+$/.test(sentence)) continue;
    if (/\.{4,}/.test(sentence)) continue;
    bullets.push(
      sentence.length <= maxChars
        ? sentence
        : `${sentence.slice(0, sentence.lastIndexOf(' ', maxChars)).trim()}...`
    );
    if (bullets.length >= max) break;
  }
  return bullets;
}

function sectionBody(full: string, pattern: RegExp, allStarts: number[]): string {
  // Heading di daftar isi muncul lebih dulu. Ambil kemunculan
  // terakhir yang masih menyisakan isi, itu bab aslinya.
  const global = new RegExp(pattern.source, 'gim');
  let last: RegExpExecArray | null = null;
  let match: RegExpExecArray | null;
  while ((match = global.exec(full)) !== null) {
    if (full.length - (match.index + match[0].length) > 60) last = match;
  }
  if (!last) return '';
  const start = last.index + last[0].length;
  const next = allStarts.filter((s) => s > start).sort((a, b) => a - b)[0];
  return full.slice(start, next ?? full.length).trim();
}

export function buildSlides(input: SlideInput): PresentationSlide[] {
  const title = input.title.trim() || 'Judul penelitian';
  const full = (input.fullContent || '').trim();
  const slides: PresentationSlide[] = [
    {
      id: 'judul',
      title,
      bullets: input.fieldOfStudy.trim() ? [`Bidang studi: ${input.fieldOfStudy.trim()}`] : [],
      source: full ? 'dokumen' : 'abstrak',
    },
  ];

  if (full) {
    // Posisi semua heading bab, untuk membatasi isi tiap bagian.
    const starts: number[] = [];
    for (const def of SECTION_DEFS) {
      const global = new RegExp(def.pattern.source, 'gim');
      let match: RegExpExecArray | null;
      while ((match = global.exec(full)) !== null) starts.push(match.index);
    }
    for (const def of SECTION_DEFS) {
      const bullets = bulletsFromText(sectionBody(full, def.pattern, starts));
      if (bullets.length > 0) {
        slides.push({ id: def.id, title: def.title, bullets, source: 'dokumen' });
      }
    }
    if (slides.length > 1) return slides;
  }

  // Tanpa dokumen atau heading tidak dikenali: jujur dari abstrak.
  const abstractBullets = bulletsFromText(input.abstract, 5);
  slides[0].source = 'abstrak';
  if (abstractBullets.length > 0) {
    slides.push({ id: 'abstrak', title: 'Abstrak', bullets: abstractBullets, source: 'abstrak' });
  }
  return slides;
}

/** Tahap sidang aktif dari mode dan fase, untuk HUD. */
export function activeStageIndex(mode: SessionMode, phase: 'presentasi' | 'tanyajawab'): number {
  if (mode === 'presentasi' && phase === 'presentasi') return 1;
  return 2;
}
