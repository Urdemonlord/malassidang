// Kejujuran presentasi: catat penjelasan asli tiap slide.
// Slide yang dilewati atau dijelaskan sangat pendek tidak boleh
// dipuji penguji seolah presentasinya rapi.

export interface SlideExplanation {
  slideIndex: number;
  text: string;
  words: number;
}

export const MIN_EXPLANATION_WORDS = 8;

export function countWords(text: string): number {
  return text.trim().split(/\s+/).filter(Boolean).length;
}

export function isSubstantive(text: string): boolean {
  return countWords(text) >= MIN_EXPLANATION_WORDS;
}

/** Gabungkan penjelasan baru ke catatan slide yang sama. */
export function recordExplanation(
  records: SlideExplanation[],
  slideIndex: number,
  text: string
): SlideExplanation[] {
  const clean = text.trim();
  if (!clean) return records;
  const existing = records.find((r) => r.slideIndex === slideIndex);
  if (!existing) {
    return [...records, { slideIndex, text: clean, words: countWords(clean) }];
  }
  const merged = `${existing.text} ${clean}`;
  return records.map((r) =>
    r.slideIndex === slideIndex ? { ...r, text: merged, words: countWords(merged) } : r
  );
}

/** Indeks slide yang belum dijelaskan secara substansial. */
export function unexplainedSlideIndexes(
  slideCount: number,
  records: SlideExplanation[]
): number[] {
  const explained = new Set(
    records.filter((r) => r.words >= MIN_EXPLANATION_WORDS).map((r) => r.slideIndex)
  );
  return Array.from({ length: slideCount }, (_, i) => i).filter((i) => !explained.has(i));
}

/**
 * Ringkasan jujur untuk prompt penguji saat presentasi selesai.
 * Isi penjelasan asli ikut, slide dilewati disebut apa adanya.
 */
export function buildPresentationSummary(
  slides: { title: string }[],
  records: SlideExplanation[]
): string {
  const lines = slides.map((slide, i) => {
    const record = records.find((r) => r.slideIndex === i);
    if (!record || record.words < MIN_EXPLANATION_WORDS) {
      const said = record ? ` Hanya berkata: "${record.text.slice(0, 120)}"` : '';
      return `- Slide ${i + 1} "${slide.title}": TIDAK dijelaskan.${said}`;
    }
    return `- Slide ${i + 1} "${slide.title}": dijelaskan (${record.words} kata): "${record.text.slice(0, 400)}"`;
  });
  const skipped = unexplainedSlideIndexes(slides.length, records).length;
  return [
    'Presentasi selesai. Catatan jujur penjelasan mahasiswa per slide:',
    ...lines,
    '',
    skipped > 0
      ? `${skipped} dari ${slides.length} slide tidak dijelaskan. DILARANG memuji presentasi ini rapi, logis, atau bagus, karena itu tidak terjadi. Tegur dengan halus dan singkat bahwa slide tersebut dilewati, lalu ajukan SATU pertanyaan tentang isi salah satu slide yang belum dijelaskan. Maksimal 2 kalimat, 55 kata.`
      : 'Semua slide dijelaskan. Tanggapi isi penjelasan aslinya secara spesifik, lalu ajukan SATU pertanyaan tanya jawab. Maksimal 2 kalimat, 55 kata.',
  ].join('\n');
}
