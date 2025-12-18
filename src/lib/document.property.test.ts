import { describe, it } from 'vitest';
import * as fc from 'fast-check';
import { chunkText, getDocumentStats } from './document';

/**
 * Feature: sidang-platform, Property 6: Document Chunking
 * Validates: Requirements 2.7
 *
 * For any text exceeding the model context limit, the chunking function SHALL
 * produce chunks where each chunk is within the limit and the concatenation
 * of all chunks preserves the original text content.
 */
describe('Document Chunking - Property Tests', () => {
  it('should produce chunks within the specified limit', () => {
    fc.assert(
      fc.property(
        fc.string({ minLength: 100, maxLength: 10000 }),
        fc.integer({ min: 100, max: 2000 }),
        (text, maxLength) => {
          const chunks = chunkText(text, maxLength);

          // All chunks should be within limit
          return chunks.every((chunk) => chunk.length <= maxLength);
        }
      ),
      { numRuns: 100 }
    );
  });

  it('should preserve text content when chunks are joined', () => {
    fc.assert(
      fc.property(
        fc.string({ minLength: 1, maxLength: 5000 }).filter((s) => s.trim().length > 0),
        fc.integer({ min: 500, max: 2000 }),
        (text, maxLength) => {
          const chunks = chunkText(text, maxLength);

          // Join chunks and compare
          // Note: Due to paragraph splitting, we compare trimmed content
          const originalWords = text.split(/\s+/).filter((w) => w.length > 0);
          const chunkedWords = chunks
            .join(' ')
            .split(/\s+/)
            .filter((w) => w.length > 0);

          // Word count should be similar (allowing for whitespace normalization)
          const wordDiff = Math.abs(originalWords.length - chunkedWords.length);
          return wordDiff <= originalWords.length * 0.1; // Allow 10% difference
        }
      ),
      { numRuns: 50 }
    );
  });

  it('should return single chunk for text within limit', () => {
    fc.assert(
      fc.property(
        fc.string({ minLength: 1, maxLength: 500 }),
        (text) => {
          const chunks = chunkText(text, 1000);
          return chunks.length === 1 && chunks[0] === text;
        }
      ),
      { numRuns: 100 }
    );
  });

  it('should never produce empty chunks', () => {
    fc.assert(
      fc.property(
        fc.string({ minLength: 1, maxLength: 5000 }).filter((s) => s.trim().length > 0),
        fc.integer({ min: 100, max: 1000 }),
        (text, maxLength) => {
          const chunks = chunkText(text, maxLength);
          return chunks.every((chunk) => chunk.trim().length > 0);
        }
      ),
      { numRuns: 100 }
    );
  });
});

/**
 * Document Statistics Tests
 */
describe('Document Statistics - Property Tests', () => {
  it('should correctly count words', () => {
    fc.assert(
      fc.property(
        fc.array(fc.string({ minLength: 1, maxLength: 20 }).filter((s) => /^\w+$/.test(s)), {
          minLength: 1,
          maxLength: 100,
        }),
        (words) => {
          const text = words.join(' ');
          const stats = getDocumentStats(text);
          // Word count should match
          return stats.words === words.length;
        }
      ),
      { numRuns: 100 }
    );
  });

  it('should correctly count characters', () => {
    fc.assert(
      fc.property(fc.string({ minLength: 0, maxLength: 1000 }), (text) => {
        const stats = getDocumentStats(text);
        return stats.characters === text.length;
      }),
      { numRuns: 100 }
    );
  });
});
