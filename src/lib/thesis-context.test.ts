import { describe, expect, it } from 'vitest';
import {
  buildThesisContext,
  truncateAtBoundary,
  FREE_CONTEXT_BUDGET,
  BYOK_CONTEXT_BUDGET,
} from './thesis-context';

function filler(label: string, chars: number): string {
  const sentence = `Kalimat ${label} menjelaskan isi penelitian dengan cukup rinci dan runtut. `;
  return sentence.repeat(Math.ceil(chars / sentence.length)).slice(0, chars);
}

function bigDocument(): string {
  return [
    'SKRIPSI',
    'SISTEM INFORMASI PERPUSTAKAAN BERBASIS WEB',
    'Program Studi Sistem Informasi',
    '',
    'ABSTRAK',
    filler('abstrak', 1500),
    '',
    'BAB I',
    'PENDAHULUAN',
    filler('pendahuluan', 40000),
    '',
    'BAB II',
    'TINJAUAN PUSTAKA',
    filler('pustaka', 40000),
    '',
    'BAB III',
    'METODE PENELITIAN',
    filler('metode', 40000),
    '',
    'BAB IV',
    'HASIL DAN PEMBAHASAN',
    filler('hasil', 40000),
    '',
    'BAB V',
    'KESIMPULAN DAN SARAN',
    'Kesimpulan utama penelitian ini adalah sistem mempercepat peminjaman buku secara terukur.',
    filler('kesimpulan', 38000),
  ].join('\n');
}

const input = {
  title: 'Sistem Informasi Perpustakaan Berbasis Web',
  abstract: 'Penelitian ini membangun sistem informasi perpustakaan berbasis web untuk kampus.',
  fieldOfStudy: 'Sistem Informasi',
};

describe('buildThesisContext', () => {
  it('dokumen 200 ribu karakter jadi di bawah anggaran mode gratis', () => {
    const doc = bigDocument();
    expect(doc.length).toBeGreaterThan(190000);
    const context = buildThesisContext({ ...input, fullContent: doc }, FREE_CONTEXT_BUDGET);
    expect(context.length).toBeLessThanOrEqual(FREE_CONTEXT_BUDGET);
    // Prompt awal plus system prompt dan riwayat masih di bawah batas server 24000.
    expect(context.length).toBeLessThan(24000 / 2 + 100);
  });

  it('memuat judul, abstrak, dan kesimpulan', () => {
    const context = buildThesisContext({ ...input, fullContent: bigDocument() }, FREE_CONTEXT_BUDGET);
    expect(context).toContain('Sistem Informasi Perpustakaan Berbasis Web');
    expect(context).toContain('[Bagian: Abstrak]');
    expect(context).toContain('membangun sistem informasi perpustakaan');
    expect(context).toContain('[Bagian: Kesimpulan]');
    expect(context).toContain('mempercepat peminjaman buku secara terukur');
    expect(context).toContain('[Bagian: Pendahuluan]');
    expect(context).toContain('[Bagian: Metode Penelitian]');
  });

  it('mode BYOK dapat jatah lebih besar tapi tetap terbatas', () => {
    const context = buildThesisContext({ ...input, fullContent: bigDocument() }, BYOK_CONTEXT_BUDGET);
    expect(context.length).toBeLessThanOrEqual(BYOK_CONTEXT_BUDGET);
    expect(context.length).toBeGreaterThan(FREE_CONTEXT_BUDGET);
  });

  it('tanpa dokumen, hanya judul dan abstrak', () => {
    const context = buildThesisContext(input, FREE_CONTEXT_BUDGET);
    expect(context).toContain(input.title);
    expect(context).toContain(input.abstract);
    expect(context).not.toContain('potongan terstruktur');
  });

  it('dokumen tanpa heading dikenali tetap diringkas awal dan akhir', () => {
    const doc = `${filler('awal', 60000)}\n${filler('akhir', 60000)}`;
    const context = buildThesisContext({ ...input, fullContent: doc }, FREE_CONTEXT_BUDGET);
    expect(context.length).toBeLessThanOrEqual(FREE_CONTEXT_BUDGET);
    expect(context).toContain('[Bagian: Awal dokumen]');
    expect(context).toContain('[Bagian: Akhir dokumen]');
  });
});

describe('truncateAtBoundary', () => {
  it('tidak memotong di tengah kata', () => {
    const text = 'kata '.repeat(100).trim();
    const out = truncateAtBoundary(text, 103);
    expect(out.length).toBeLessThanOrEqual(103);
    expect(out.endsWith('kata')).toBe(true);
  });

  it('teks pendek dikembalikan utuh', () => {
    expect(truncateAtBoundary('halo dunia', 100)).toBe('halo dunia');
  });
});
