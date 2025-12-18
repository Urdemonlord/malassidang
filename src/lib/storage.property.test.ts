import { describe, it, beforeEach } from 'vitest';
import * as fc from 'fast-check';
import { arbitrarySimulationSession, arbitraryPersona } from '@/__tests__/arbitraries';

// Create a simple in-memory storage for testing
let mockStore: Record<string, string> = {};

const localStorageMock = {
  getItem: (key: string) => mockStore[key] || null,
  setItem: (key: string, value: string) => {
    mockStore[key] = value;
  },
  removeItem: (key: string) => {
    delete mockStore[key];
  },
  clear: () => {
    mockStore = {};
  },
  length: 0,
  key: () => null,
};

// Set up global localStorage mock
Object.defineProperty(globalThis, 'localStorage', {
  value: localStorageMock,
  writable: true,
});
Object.defineProperty(globalThis, 'window', {
  value: { localStorage: localStorageMock },
  writable: true,
});

// Import after mocking
import {
  safeLocalStorageGet,
  safeLocalStorageSet,
  saveSession,
  getSession,
  savePersona,
  getPersonas,
} from './storage';

/**
 * Feature: sidang-platform, Property 2: Session Round-Trip Persistence
 * Validates: Requirements 6.1, 9.4, 9.5
 *
 * For any valid simulation session, serializing to localStorage and then
 * deserializing SHALL produce an equivalent session object with all messages intact.
 */
describe('Session Persistence - Property Tests', () => {
  beforeEach(() => {
    mockStore = {};
  });

  it('should round-trip serialize/deserialize sessions', () => {
    fc.assert(
      fc.property(arbitrarySimulationSession(), (session) => {
        // Save session
        saveSession(session);

        // Retrieve session
        const retrieved = getSession(session.id);

        // Should be equivalent
        return (
          retrieved !== null &&
          retrieved.id === session.id &&
          retrieved.personaId === session.personaId &&
          retrieved.thesisTitle === session.thesisTitle &&
          retrieved.messages.length === session.messages.length
        );
      }),
      { numRuns: 100 }
    );
  });

  it('should preserve all message content in round-trip', () => {
    fc.assert(
      fc.property(arbitrarySimulationSession(), (session) => {
        saveSession(session);
        const retrieved = getSession(session.id);

        if (!retrieved) return false;

        // Check each message
        for (let i = 0; i < session.messages.length; i++) {
          const original = session.messages[i];
          const saved = retrieved.messages[i];
          if (
            original.id !== saved.id ||
            original.role !== saved.role ||
            original.content !== saved.content
          ) {
            return false;
          }
        }
        return true;
      }),
      { numRuns: 50 }
    );
  });
});

/**
 * Feature: sidang-platform, Property 4: Custom Persona Persistence
 * Validates: Requirements 10.2, 10.4
 *
 * For any valid custom persona, saving to storage and then retrieving
 * SHALL return an equivalent persona object with all fields preserved.
 */
describe('Persona Persistence - Property Tests', () => {
  beforeEach(() => {
    mockStore = {};
  });

  it('should round-trip serialize/deserialize personas', () => {
    fc.assert(
      fc.property(arbitraryPersona(), (persona) => {
        // Make it custom
        const customPersona = { ...persona, isCustom: true };

        // Save persona
        savePersona(customPersona);

        // Retrieve all personas
        const personas = getPersonas();
        const retrieved = personas.find((p) => p.id === customPersona.id);

        // Should be equivalent
        return (
          retrieved !== undefined &&
          retrieved.id === customPersona.id &&
          retrieved.name === customPersona.name &&
          retrieved.systemPrompt === customPersona.systemPrompt &&
          retrieved.avatar === customPersona.avatar
        );
      }),
      { numRuns: 100 }
    );
  });
});

/**
 * Feature: sidang-platform, Property 7: Model Selection Persistence
 * Validates: Requirements 7.3, 7.4
 */
describe('Model Selection Persistence - Property Tests', () => {
  beforeEach(() => {
    mockStore = {};
  });

  it('should persist and retrieve model selection', () => {
    fc.assert(
      fc.property(
        fc.string({ minLength: 1, maxLength: 50 }),
        (modelId) => {
          // Save model
          safeLocalStorageSet('sidang-selected-model', modelId);

          // Retrieve model
          const retrieved = safeLocalStorageGet('sidang-selected-model', 'default');

          return retrieved === modelId;
        }
      ),
      { numRuns: 100 }
    );
  });
});
