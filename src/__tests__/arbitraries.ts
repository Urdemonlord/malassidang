import * as fc from 'fast-check';
import { FIELDS_OF_STUDY, QUESTION_CATEGORIES } from '@/lib/types';

// Helper for valid ISO date strings (avoid Invalid Date issues)
// Use integer timestamps between 2020 and 2030
const MIN_TIMESTAMP = new Date('2020-01-01').getTime();
const MAX_TIMESTAMP = new Date('2030-12-31').getTime();

const arbitraryISODateString = () =>
  fc.integer({ min: MIN_TIMESTAMP, max: MAX_TIMESTAMP }).map((ts) => new Date(ts).toISOString());

// ==================== MESSAGE ====================
export const arbitraryMessage = () =>
  fc.record({
    id: fc.uuid(),
    role: fc.constantFrom('user', 'assistant', 'system') as fc.Arbitrary<
      'user' | 'assistant' | 'system'
    >,
    content: fc.string({ minLength: 1, maxLength: 1000 }),
    timestamp: arbitraryISODateString(),
    isVoice: fc.boolean(),
  });

// ==================== EXAMINER PERSONA ====================
export const arbitraryPersona = () =>
  fc.record({
    id: fc.uuid(),
    name: fc.string({ minLength: 1, maxLength: 50 }).filter((s) => s.trim().length > 0),
    description: fc.string({ maxLength: 200 }),
    avatar: fc.string({ minLength: 1, maxLength: 10 }),
    type: fc.constantFrom('galak', 'ramah', 'detail', 'random', 'custom') as fc.Arbitrary<
      'galak' | 'ramah' | 'detail' | 'random' | 'custom'
    >,
    systemPrompt: fc.string({ minLength: 1, maxLength: 2000 }).filter((s) => s.trim().length > 0),
    isCustom: fc.boolean(),
    createdAt: arbitraryISODateString(),
    updatedAt: arbitraryISODateString(),
  });

// Invalid persona (empty name or systemPrompt)
export const arbitraryInvalidPersona = () =>
  fc.record({
    id: fc.uuid(),
    name: fc.oneof(fc.constant(''), fc.constant('   '), fc.constant('\t\n')),
    description: fc.string(),
    avatar: fc.string(),
    type: fc.constant('custom') as fc.Arbitrary<'custom'>,
    systemPrompt: fc.oneof(
      fc.constant(''),
      fc.constant('   '),
      fc.constant('\t\n'),
      fc.string({ minLength: 1 })
    ),
    isCustom: fc.constant(true),
    createdAt: arbitraryISODateString(),
    updatedAt: arbitraryISODateString(),
  });

// ==================== SESSION FEEDBACK ====================
export const arbitrarySessionFeedback = () =>
  fc.record({
    overallScore: fc.integer({ min: 1, max: 100 }),
    strengths: fc.array(fc.string({ minLength: 1, maxLength: 200 }), { minLength: 1, maxLength: 5 }),
    improvements: fc.array(fc.string({ minLength: 1, maxLength: 200 }), {
      minLength: 1,
      maxLength: 5,
    }),
    summary: fc.string({ minLength: 1, maxLength: 500 }),
  });

// ==================== SIMULATION SESSION ====================
export const arbitrarySimulationSession = () =>
  fc.record({
    id: fc.uuid(),
    personaId: fc.uuid(),
    personaName: fc.string({ minLength: 1, maxLength: 50 }),
    thesisTitle: fc.string({ minLength: 1, maxLength: 200 }),
    thesisAbstract: fc.string({ minLength: 1, maxLength: 2000 }),
    fieldOfStudy: fc.constantFrom(...FIELDS_OF_STUDY),
    modelId: fc.string({ minLength: 1 }),
    messages: fc.array(arbitraryMessage(), { minLength: 0, maxLength: 50 }),
    duration: fc.integer({ min: 0, max: 7200 }),
    feedback: fc.option(arbitrarySessionFeedback(), { nil: undefined }),
    createdAt: arbitraryISODateString(),
    completedAt: fc.option(arbitraryISODateString(), { nil: undefined }),
  });

// ==================== BANK SOAL QUESTION ====================
export const arbitraryBankSoalQuestion = () =>
  fc.record({
    id: fc.uuid(),
    fieldOfStudy: fc.constantFrom(...FIELDS_OF_STUDY),
    category: fc.constantFrom(...QUESTION_CATEGORIES) as fc.Arbitrary<
      'metodologi' | 'teori' | 'hasil' | 'saran' | 'umum'
    >,
    question: fc.string({ minLength: 1, maxLength: 500 }),
    tips: fc.string({ minLength: 1, maxLength: 500 }),
    exampleAnswer: fc.string({ minLength: 1, maxLength: 1000 }),
  });

// ==================== AI MODEL ====================
export const arbitraryAIModel = () =>
  fc.record({
    id: fc.string({ minLength: 1, maxLength: 50 }),
    name: fc.string({ minLength: 1, maxLength: 100 }),
    description: fc.string({ maxLength: 200 }),
    provider: fc.string({ minLength: 1, maxLength: 50 }),
    contextLength: fc.integer({ min: 1000, max: 200000 }),
    isFree: fc.boolean(),
  });

// ==================== OPENROUTER REQUEST ====================
export const arbitraryOpenRouterRequest = () =>
  fc.record({
    model: fc.string({ minLength: 1 }),
    messages: fc.array(
      fc.record({
        role: fc.constantFrom('user', 'assistant', 'system') as fc.Arbitrary<
          'user' | 'assistant' | 'system'
        >,
        content: fc.string({ minLength: 1 }),
      }),
      { minLength: 1, maxLength: 20 }
    ),
  });

// ==================== UTILITY ARBITRARIES ====================
export const arbitraryNonEmptyString = (maxLength = 100) =>
  fc.string({ minLength: 1, maxLength }).filter((s) => s.trim().length > 0);

export const arbitraryWhitespaceString = () =>
  fc.oneof(
    fc.constant(''),
    fc.constant('   '),
    fc.constant('\t'),
    fc.constant('\n'),
    fc.constant('  \t\n  ')
  );

// Text for document chunking tests
export const arbitraryLongText = () =>
  fc.string({ minLength: 1000, maxLength: 50000 }).filter((s) => s.trim().length > 0);
