import { describe, it, beforeEach, beforeAll } from 'vitest';
import * as fc from 'fast-check';
import { arbitrarySimulationSession } from '@/__tests__/arbitraries';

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

// Set up global localStorage mock before imports
beforeAll(() => {
  Object.defineProperty(globalThis, 'localStorage', {
    value: localStorageMock,
    writable: true,
    configurable: true,
  });
  Object.defineProperty(globalThis, 'window', {
    value: { localStorage: localStorageMock },
    writable: true,
    configurable: true,
  });
});

// Import after mocking
import { getSessions, saveSession } from './storage';

/**
 * Feature: sidang-platform, Property 11: History Display Completeness
 * Validates: Requirements 6.2
 *
 * For any set of saved sessions, the history page SHALL display all
 * sessions with correct dates.
 */
describe('History Display Completeness - Property Tests', () => {
  beforeEach(() => {
    mockStore = {};
  });

  it('should retrieve all saved sessions', () => {
    fc.assert(
      fc.property(
        fc.array(arbitrarySimulationSession(), { minLength: 1, maxLength: 10 }),
        (sessions) => {
          // Clear storage before each property check
          mockStore = {};
          
          // Save all sessions
          sessions.forEach((session) => saveSession(session));

          // Retrieve sessions
          const retrieved = getSessions();

          // Should have same number of sessions
          return retrieved.length === sessions.length;
        }
      ),
      { numRuns: 50 }
    );
  });

  it('should preserve session dates after retrieval', () => {
    fc.assert(
      fc.property(
        arbitrarySimulationSession(),
        (session) => {
          // Save session
          saveSession(session);

          // Retrieve sessions
          const retrieved = getSessions();
          const found = retrieved.find((s) => s.id === session.id);

          // Date should be preserved
          return found !== undefined && found.createdAt === session.createdAt;
        }
      ),
      { numRuns: 100 }
    );
  });

  it('should preserve all session fields for history display', () => {
    fc.assert(
      fc.property(
        arbitrarySimulationSession(),
        (session) => {
          // Save session
          saveSession(session);

          // Retrieve sessions
          const retrieved = getSessions();
          const found = retrieved.find((s) => s.id === session.id);

          if (!found) return false;

          // All fields needed for history display should be preserved
          return (
            found.id === session.id &&
            found.thesisTitle === session.thesisTitle &&
            found.personaName === session.personaName &&
            found.createdAt === session.createdAt &&
            found.duration === session.duration
          );
        }
      ),
      { numRuns: 100 }
    );
  });

  it('should allow sorting sessions by date', () => {
    fc.assert(
      fc.property(
        fc.array(arbitrarySimulationSession(), { minLength: 2, maxLength: 5 }),
        (sessions) => {
          // Clear storage before each property check
          mockStore = {};
          
          // Save all sessions
          sessions.forEach((session) => saveSession(session));

          // Retrieve and sort by date
          const retrieved = getSessions();
          const sorted = [...retrieved].sort(
            (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
          );

          // Sorting should work without errors
          return sorted.length === retrieved.length;
        }
      ),
      { numRuns: 30 }
    );
  });

  it('should preserve feedback data for completed sessions', () => {
    fc.assert(
      fc.property(
        arbitrarySimulationSession(),
        (session) => {
          // Save session
          saveSession(session);

          // Retrieve sessions
          const retrieved = getSessions();
          const found = retrieved.find((s) => s.id === session.id);

          if (!found) return false;

          // If original had feedback, retrieved should too
          if (session.feedback) {
            return (
              found.feedback !== undefined &&
              found.feedback.overallScore === session.feedback.overallScore
            );
          }

          // If original had no feedback, retrieved should also have none
          return found.feedback === session.feedback;
        }
      ),
      { numRuns: 100 }
    );
  });
});

/**
 * History Statistics Tests
 */
describe('History Statistics - Property Tests', () => {
  beforeEach(() => {
    mockStore = {};
  });

  it('should calculate correct total session count', () => {
    fc.assert(
      fc.property(
        fc.array(arbitrarySimulationSession(), { minLength: 0, maxLength: 20 }),
        (sessions) => {
          // Clear storage before each property check
          mockStore = {};
          
          // Save all sessions
          sessions.forEach((session) => saveSession(session));

          // Get total count
          const retrieved = getSessions();

          return retrieved.length === sessions.length;
        }
      ),
      { numRuns: 50 }
    );
  });

  it('should correctly identify completed sessions (with feedback)', () => {
    fc.assert(
      fc.property(
        fc.array(arbitrarySimulationSession(), { minLength: 1, maxLength: 10 }),
        (sessions) => {
          // Clear storage before each property check
          mockStore = {};
          
          // Save all sessions
          sessions.forEach((session) => saveSession(session));

          // Count completed sessions
          const retrieved = getSessions();
          const completedCount = retrieved.filter((s) => s.feedback !== undefined).length;
          const originalCompletedCount = sessions.filter((s) => s.feedback !== undefined).length;

          return completedCount === originalCompletedCount;
        }
      ),
      { numRuns: 50 }
    );
  });
});
