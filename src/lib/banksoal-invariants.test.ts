import { describe, it, expect } from 'vitest';
import { SAMPLE_BANK_SOAL } from './config';
import { FIELDS_OF_STUDY, QUESTION_CATEGORIES } from './types';

describe('invarian bank soal', () => {
  it('id unik, tidak ada duplikat', () => {
    const ids = SAMPLE_BANK_SOAL.map((q) => q.id);
    expect(new Set(ids).size).toBe(ids.length);
  });

  it('kategori semua dari daftar valid', () => {
    for (const q of SAMPLE_BANK_SOAL) {
      expect(QUESTION_CATEGORIES).toContain(q.category);
    }
  });

  it('fieldOfStudy semua dari FIELDS_OF_STUDY', () => {
    for (const q of SAMPLE_BANK_SOAL) {
      expect(FIELDS_OF_STUDY).toContain(q.fieldOfStudy);
    }
  });

  it('setiap bidang di FIELDS_OF_STUDY punya soal', () => {
    for (const field of FIELDS_OF_STUDY) {
      const count = SAMPLE_BANK_SOAL.filter((q) => q.fieldOfStudy === field).length;
      expect(count, `bidang ${field} kosong`).toBeGreaterThan(0);
    }
  });

  it('question, tips, exampleAnswer tidak kosong', () => {
    for (const q of SAMPLE_BANK_SOAL) {
      expect(q.question.trim(), `${q.id} question kosong`).not.toBe('');
      expect(q.tips.trim(), `${q.id} tips kosong`).not.toBe('');
      expect(q.exampleAnswer.trim(), `${q.id} exampleAnswer kosong`).not.toBe('');
    }
  });
});
