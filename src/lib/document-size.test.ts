import { describe, expect, it } from 'vitest';
import {
  DOCX_MAX_BYTES,
  PDF_MAX_BYTES,
  TXT_MAX_BYTES,
  extractTextFromDOCX,
  extractTextFromFile,
  extractTextFromPDF,
} from './document';
import type { DocumentError } from './types';

// File palsu cukup membawa size dan name. Penolakan ukuran harus
// terjadi sebelum arrayBuffer dibaca atau parser dimuat, jadi
// file sebesar ini tidak pernah benar-benar dialokasikan di tes.
function fakeFile(name: string, size: number, type: string): File {
  return { name, size, type } as unknown as File;
}

async function expectTooLarge(promise: Promise<string>, kind: string, maxMb: number) {
  const error = await promise.then(
    () => null,
    (caught: DocumentError) => caught
  );
  expect(error?.type).toBe('TOO_LARGE');
  expect(error?.message).toContain(`File ${kind} terlalu besar`);
  expect(error?.message).toContain(`Maksimal ${maxMb} MB`);
}

describe('cap ukuran dokumen sebelum parse', () => {
  it('menolak PDF di atas batas dengan pesan jelas', async () => {
    await expectTooLarge(
      extractTextFromPDF(fakeFile('skripsi.pdf', PDF_MAX_BYTES + 1, 'application/pdf')),
      'PDF',
      20
    );
  });

  it('menolak DOCX di atas batas dengan pesan jelas', async () => {
    await expectTooLarge(
      extractTextFromDOCX(
        fakeFile(
          'skripsi.docx',
          DOCX_MAX_BYTES + 1,
          'application/vnd.openxmlformats-officedocument.wordprocessingml.document'
        )
      ),
      'DOCX',
      10
    );
  });

  it('jalur extractTextFromFile ikut menolak sebelum parse', async () => {
    await expectTooLarge(
      extractTextFromFile(fakeFile('skripsi.pdf', PDF_MAX_BYTES + 1024, 'application/pdf')),
      'PDF',
      20
    );
    await expectTooLarge(
      extractTextFromFile(fakeFile('skripsi.docx', DOCX_MAX_BYTES + 1024, '')),
      'DOCX',
      10
    );
  });

  it('menolak TXT di atas batas sebelum dibaca', async () => {
    await expectTooLarge(
      extractTextFromFile(fakeFile('skripsi.txt', TXT_MAX_BYTES + 1, 'text/plain')),
      'TXT',
      5
    );
    await expectTooLarge(
      extractTextFromFile(fakeFile('skripsi.txt', TXT_MAX_BYTES + 1024, '')),
      'TXT',
      5
    );
  });

  it('TXT di bawah batas tetap terbaca', async () => {
    const file = new File(['isi skripsi'], 'skripsi.txt', { type: 'text/plain' });
    await expect(extractTextFromFile(file)).resolves.toBe('isi skripsi');
  });
});
