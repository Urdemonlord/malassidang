import { describe, it } from 'vitest';
import * as fc from 'fast-check';
import { validatePersona } from './validation';
import { arbitraryPersona, arbitraryWhitespaceString } from '@/__tests__/arbitraries';

/**
 * Feature: sidang-platform, Property 3: Custom Persona Validation
 * Validates: Requirements 10.3
 *
 * For any persona data where name is empty/whitespace OR systemPrompt is empty/whitespace,
 * the validation function SHALL reject the submission and return an error.
 */
describe('Persona Validation - Property Tests', () => {
  it('should accept valid personas with non-empty name and systemPrompt', () => {
    fc.assert(
      fc.property(arbitraryPersona(), (persona) => {
        const result = validatePersona(persona);
        return result.isValid === true && result.errors.length === 0;
      }),
      { numRuns: 100 }
    );
  });

  it('should reject personas with empty or whitespace-only name', () => {
    fc.assert(
      fc.property(
        arbitraryWhitespaceString(),
        fc.string({ minLength: 1, maxLength: 100 }).filter((s) => s.trim().length > 0),
        (emptyName, validPrompt) => {
          const result = validatePersona({
            name: emptyName,
            systemPrompt: validPrompt,
          });
          // Should be invalid with name error
          return (
            result.isValid === false &&
            result.errors.some((e) => e.field === 'name')
          );
        }
      ),
      { numRuns: 100 }
    );
  });

  it('should reject personas with empty or whitespace-only systemPrompt', () => {
    fc.assert(
      fc.property(
        fc.string({ minLength: 1, maxLength: 50 }).filter((s) => s.trim().length > 0),
        arbitraryWhitespaceString(),
        (validName, emptyPrompt) => {
          const result = validatePersona({
            name: validName,
            systemPrompt: emptyPrompt,
          });
          // Should be invalid with systemPrompt error
          return (
            result.isValid === false &&
            result.errors.some((e) => e.field === 'systemPrompt')
          );
        }
      ),
      { numRuns: 100 }
    );
  });

  it('should reject personas with both empty name and systemPrompt', () => {
    fc.assert(
      fc.property(
        arbitraryWhitespaceString(),
        arbitraryWhitespaceString(),
        (emptyName, emptyPrompt) => {
          const result = validatePersona({
            name: emptyName,
            systemPrompt: emptyPrompt,
          });
          // Should be invalid with both errors
          return (
            result.isValid === false &&
            result.errors.length === 2 &&
            result.errors.some((e) => e.field === 'name') &&
            result.errors.some((e) => e.field === 'systemPrompt')
          );
        }
      ),
      { numRuns: 100 }
    );
  });
});
