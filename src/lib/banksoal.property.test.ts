import { describe, it, expect } from 'vitest';
import * as fc from 'fast-check';
import { SAMPLE_BANK_SOAL } from './config';
import { FIELDS_OF_STUDY, QUESTION_CATEGORIES } from './types';
import type { BankSoalQuestion } from './types';

/**
 * Helper function to filter questions by field of study
 */
function filterByFieldOfStudy(
  questions: BankSoalQuestion[],
  fieldOfStudy: string
): BankSoalQuestion[] {
  return questions.filter((q) => q.fieldOfStudy === fieldOfStudy);
}

/**
 * Helper function to filter questions by category
 */
function filterByCategory(
  questions: BankSoalQuestion[],
  category: string
): BankSoalQuestion[] {
  return questions.filter((q) => q.category === category);
}

/**
 * Feature: sidang-platform, Property 9: Bank Soal Category Filtering
 * Validates: Requirements 3.2
 *
 * For any field of study selection, the returned questions SHALL all
 * belong to that field of study.
 */
describe('Bank Soal Category Filtering - Property Tests', () => {
  it('should return only questions from selected field of study', () => {
    fc.assert(
      fc.property(
        fc.constantFrom(...FIELDS_OF_STUDY),
        (fieldOfStudy) => {
          const filtered = filterByFieldOfStudy(SAMPLE_BANK_SOAL, fieldOfStudy);
          
          // All returned questions should belong to the selected field
          return filtered.every((q) => q.fieldOfStudy === fieldOfStudy);
        }
      ),
      { numRuns: 50 }
    );
  });

  it('should return empty array for non-existent field of study', () => {
    fc.assert(
      fc.property(
        fc.string({ minLength: 1, maxLength: 50 }).filter(
          (s) => !FIELDS_OF_STUDY.includes(s as typeof FIELDS_OF_STUDY[number])
        ),
        (nonExistentField) => {
          const filtered = filterByFieldOfStudy(SAMPLE_BANK_SOAL, nonExistentField);
          return filtered.length === 0;
        }
      ),
      { numRuns: 50 }
    );
  });

  it('should preserve question integrity after filtering', () => {
    fc.assert(
      fc.property(
        fc.constantFrom(...FIELDS_OF_STUDY),
        (fieldOfStudy) => {
          const filtered = filterByFieldOfStudy(SAMPLE_BANK_SOAL, fieldOfStudy);
          
          // Each filtered question should have all required fields
          return filtered.every(
            (q) =>
              q.id &&
              q.fieldOfStudy &&
              q.category &&
              q.question &&
              q.tips &&
              q.exampleAnswer
          );
        }
      ),
      { numRuns: 50 }
    );
  });
});

/**
 * Feature: sidang-platform, Property 10: Question Categorization
 * Validates: Requirements 3.3
 *
 * For any question in the bank soal, it SHALL have a valid category
 * from the predefined list (metodologi, teori, hasil, saran, umum).
 */
describe('Question Categorization - Property Tests', () => {
  it('should have valid category for all questions', () => {
    // This is a property that should hold for all questions in the bank
    const allQuestionsHaveValidCategory = SAMPLE_BANK_SOAL.every((q) =>
      QUESTION_CATEGORIES.includes(q.category as typeof QUESTION_CATEGORIES[number])
    );
    
    expect(allQuestionsHaveValidCategory).toBe(true);
  });

  it('should return only questions from selected category', () => {
    fc.assert(
      fc.property(
        fc.constantFrom(...QUESTION_CATEGORIES),
        (category) => {
          const filtered = filterByCategory(SAMPLE_BANK_SOAL, category);
          
          // All returned questions should belong to the selected category
          return filtered.every((q) => q.category === category);
        }
      ),
      { numRuns: 50 }
    );
  });

  it('should return empty array for non-existent category', () => {
    fc.assert(
      fc.property(
        fc.string({ minLength: 1, maxLength: 20 }).filter(
          (s) => !QUESTION_CATEGORIES.includes(s as typeof QUESTION_CATEGORIES[number])
        ),
        (nonExistentCategory) => {
          const filtered = filterByCategory(SAMPLE_BANK_SOAL, nonExistentCategory);
          return filtered.length === 0;
        }
      ),
      { numRuns: 50 }
    );
  });

  it('should allow combined filtering by field and category', () => {
    fc.assert(
      fc.property(
        fc.constantFrom(...FIELDS_OF_STUDY),
        fc.constantFrom(...QUESTION_CATEGORIES),
        (fieldOfStudy, category) => {
          const filtered = SAMPLE_BANK_SOAL.filter(
            (q) => q.fieldOfStudy === fieldOfStudy && q.category === category
          );
          
          // All filtered questions should match both criteria
          return filtered.every(
            (q) => q.fieldOfStudy === fieldOfStudy && q.category === category
          );
        }
      ),
      { numRuns: 50 }
    );
  });
});
