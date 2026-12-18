import { describe, it, expect } from 'vitest';
import { groupPdfItemsIntoLines, type PdfTextItem } from './document';

function item(x: number, y: number, str: string, width = 80): PdfTextItem {
  return { x, y, width, str };
}

describe('groupPdfItemsIntoLines', () => {
  it('satu kolom: baris urut dari atas, kata urut dari kiri', () => {
    const lines = groupPdfItemsIntoLines([
      item(50, 700, 'Judul', 40),
      item(95, 700, 'Skripsi', 50),
      item(50, 680, 'Oleh Budi', 60),
    ]);
    expect(lines).toEqual(['Judul Skripsi', 'Oleh Budi']);
  });

  it('dua kolom pada Y sama tidak interleave', () => {
    const items: PdfTextItem[] = [];
    for (let i = 0; i < 4; i++) {
      const y = 700 - i * 20;
      items.push(item(50, y, `kiri baris ${i + 1}`, 180));
      items.push(item(320, y, `kanan baris ${i + 1}`, 180));
    }
    expect(groupPdfItemsIntoLines(items)).toEqual([
      'kiri baris 1',
      'kiri baris 2',
      'kiri baris 3',
      'kiri baris 4',
      'kanan baris 1',
      'kanan baris 2',
      'kanan baris 3',
      'kanan baris 4',
    ]);
  });

  it('celah besar sesekali jadi baris terpisah, bukan gabung paksa', () => {
    const lines = groupPdfItemsIntoLines([
      item(50, 700, 'Nama', 40),
      item(300, 700, 'Budi Santoso', 90),
      item(50, 680, 'NIM 22110001', 90),
    ]);
    expect(lines).toEqual(['Nama', 'Budi Santoso', 'NIM 22110001']);
  });
});
