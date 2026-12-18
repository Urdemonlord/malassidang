import { describe, expect, it } from 'vitest';
import { trimMessagesForFreeMode } from './openrouter';

describe('trimMessagesForFreeMode', () => {
  it('riwayat panjang dipangkas di bawah batas server, prompt awal tetap', () => {
    const messages = [
      { role: 'system', content: 's'.repeat(600) },
      { role: 'user', content: `PROMPT AWAL ${'k'.repeat(11000)}` },
      ...Array.from({ length: 30 }, (_, i) => ({
        role: i % 2 ? 'assistant' : 'user',
        content: `giliran ${i} ${'x'.repeat(900)}`,
      })),
    ];
    const trimmed = trimMessagesForFreeMode(messages);
    const total = trimmed.reduce((sum, m) => sum + m.content.length, 0);
    expect(total).toBeLessThanOrEqual(22000);
    expect(trimmed.length).toBeLessThanOrEqual(38);
    expect(trimmed[0].role).toBe('system');
    expect(trimmed[1].content).toContain('PROMPT AWAL');
    expect(trimmed[trimmed.length - 1].content).toContain('giliran 29');
  });

  it('riwayat pendek tidak berubah', () => {
    const messages = [
      { role: 'system', content: 'sys' },
      { role: 'user', content: 'halo' },
    ];
    expect(trimMessagesForFreeMode(messages)).toEqual(messages);
  });
});
