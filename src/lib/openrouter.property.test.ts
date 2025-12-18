import { describe, it } from 'vitest';
import * as fc from 'fast-check';
import { buildOpenRouterRequest } from './openrouter';
import { arbitraryMessage, arbitraryPersona } from '@/__tests__/arbitraries';

/**
 * Feature: sidang-platform, Property 8: API Request Format Correctness
 * Validates: Requirements 9.1
 *
 * For any message sent to OpenRouter, the request SHALL include proper
 * authentication headers and valid JSON body with model and messages array.
 */
describe('API Request Format - Property Tests', () => {
  it('should always include model in request body', () => {
    fc.assert(
      fc.property(
        fc.array(arbitraryMessage(), { minLength: 1, maxLength: 10 }),
        fc.string({ minLength: 1, maxLength: 100 }),
        fc.string({ minLength: 1, maxLength: 50 }),
        (messages, systemPrompt, modelId) => {
          const request = buildOpenRouterRequest(messages, systemPrompt, modelId);
          return request.model === modelId;
        }
      ),
      { numRuns: 100 }
    );
  });

  it('should always include messages array in request body', () => {
    fc.assert(
      fc.property(
        fc.array(arbitraryMessage(), { minLength: 0, maxLength: 10 }),
        fc.string({ minLength: 1, maxLength: 100 }),
        fc.string({ minLength: 1, maxLength: 50 }),
        (messages, systemPrompt, modelId) => {
          const request = buildOpenRouterRequest(messages, systemPrompt, modelId);
          return Array.isArray(request.messages) && request.messages.length > 0;
        }
      ),
      { numRuns: 100 }
    );
  });

  it('should always have system message as first message', () => {
    fc.assert(
      fc.property(
        fc.array(arbitraryMessage(), { minLength: 0, maxLength: 10 }),
        fc.string({ minLength: 1, maxLength: 100 }),
        fc.string({ minLength: 1, maxLength: 50 }),
        (messages, systemPrompt, modelId) => {
          const request = buildOpenRouterRequest(messages, systemPrompt, modelId);
          return request.messages[0].role === 'system';
        }
      ),
      { numRuns: 100 }
    );
  });

  it('should include all non-system messages from input', () => {
    fc.assert(
      fc.property(
        fc.array(arbitraryMessage(), { minLength: 1, maxLength: 10 }),
        fc.string({ minLength: 1, maxLength: 100 }),
        fc.string({ minLength: 1, maxLength: 50 }),
        (messages, systemPrompt, modelId) => {
          const nonSystemMessages = messages.filter((m) => m.role !== 'system');
          const request = buildOpenRouterRequest(messages, systemPrompt, modelId);
          
          // Request should have system message + all non-system messages
          const expectedLength = 1 + nonSystemMessages.length;
          return request.messages.length === expectedLength;
        }
      ),
      { numRuns: 100 }
    );
  });
});

/**
 * Feature: sidang-platform, Property 1: Persona System Prompt Application
 * Validates: Requirements 1.2, 5.2-5.5
 *
 * For any examiner persona selection, the API request SHALL include that
 * persona's exact systemPrompt as the system message.
 */
describe('Persona System Prompt Application - Property Tests', () => {
  it('should include persona systemPrompt as system message content', () => {
    fc.assert(
      fc.property(
        fc.array(arbitraryMessage(), { minLength: 0, maxLength: 10 }),
        arbitraryPersona(),
        fc.string({ minLength: 1, maxLength: 50 }),
        (messages, persona, modelId) => {
          const request = buildOpenRouterRequest(messages, persona.systemPrompt, modelId);
          
          // System message should contain the exact persona systemPrompt
          return request.messages[0].content === persona.systemPrompt;
        }
      ),
      { numRuns: 100 }
    );
  });

  it('should preserve message order after system prompt', () => {
    fc.assert(
      fc.property(
        fc.array(arbitraryMessage(), { minLength: 2, maxLength: 10 }),
        fc.string({ minLength: 1, maxLength: 100 }),
        fc.string({ minLength: 1, maxLength: 50 }),
        (messages, systemPrompt, modelId) => {
          const nonSystemMessages = messages.filter((m) => m.role !== 'system');
          const request = buildOpenRouterRequest(messages, systemPrompt, modelId);
          
          // Check that non-system messages maintain their order
          for (let i = 0; i < nonSystemMessages.length; i++) {
            const requestMsg = request.messages[i + 1]; // +1 to skip system message
            if (requestMsg.content !== nonSystemMessages[i].content) {
              return false;
            }
          }
          return true;
        }
      ),
      { numRuns: 100 }
    );
  });
});
