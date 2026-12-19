import { describe, expect, it } from 'vitest';
import {
  buildPresentationSummary,
  isSubstantive,
  recordExplanation,
  unexplainedSlideIndexes,
} from './presentation';

const slides = [{ title: 'Judul' }, { title: 'Metode' }, { title: 'Terima Kasih' }];

describe('kejujuran presentasi', () => {
  it('"malas" bukan penjelasan substansial', () => {
    expect(isSubstantive('malas')).toBe(false);
    const records = recordExplanation([], 2, 'malas');
    expect(unexplainedSlideIndexes(3, records)).toEqual([0, 1, 2]);
  });

  it('penjelasan cukup menandai slide dijelaskan', () => {
    const records = recordExplanation(
      [],
      1,
      'Metode penelitian ini memakai pengukuran panoramik pada tiga puluh responden dewasa'
    );
    expect(unexplainedSlideIndexes(3, records)).toEqual([0, 2]);
  });

  it('ringkasan melarang pujian palsu dan menyebut slide dilewati', () => {
    const records = recordExplanation([], 2, 'malas');
    const summary = buildPresentationSummary(slides, records);
    expect(summary).toContain('TIDAK dijelaskan');
    expect(summary).toContain('DILARANG memuji');
    expect(summary).toContain('"malas"');
    expect(summary).toContain('3 dari 3 slide tidak dijelaskan');
  });
});
