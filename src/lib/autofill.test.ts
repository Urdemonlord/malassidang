import { describe, it, expect } from 'vitest';
import { canAutoFill } from './autofill';

describe('canAutoFill', () => {
  it('field kosong boleh diisi', () => {
    expect(canAutoFill('', undefined)).toBe(true);
  });

  it('upload kedua menimpa hasil auto-fill pertama yang belum diubah', () => {
    expect(canAutoFill('Judul Dokumen Pertama', 'Judul Dokumen Pertama')).toBe(true);
    expect(canAutoFill('Sistem Informasi', 'Sistem Informasi')).toBe(true);
  });

  it('ketikan manual tidak ditimpa', () => {
    expect(canAutoFill('Judul Ketikan Sendiri', 'Judul Dokumen Pertama')).toBe(false);
    expect(canAutoFill('Judul Ketikan Sendiri', undefined)).toBe(false);
  });
});
