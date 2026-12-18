import { describe, it, expect } from 'vitest';
import { extractThesisMeta } from './thesis-extract';

const SAMPUL = `SKRIPSI
SISTEM INFORMASI PERPUSTAKAAN BERBASIS WEB
UNTUK PENGELOLAAN PEMINJAMAN BUKU
Diajukan untuk memenuhi salah satu syarat
memperoleh gelar Sarjana Komputer
Oleh
Budi Santoso
NIM 22110001
PROGRAM STUDI SISTEM INFORMASI
FAKULTAS ILMU KOMPUTER
UNIVERSITAS MUHAMMADIYAH SEMARANG
SEMARANG
2026
ABSTRAK
Penelitian ini membangun sistem informasi perpustakaan.`;

describe('extractThesisMeta', () => {
  it('judul dari sampul berkop, dua baris kapital digabung', () => {
    const meta = extractThesisMeta(SAMPUL);
    expect(meta.title).toBe(
      'SISTEM INFORMASI PERPUSTAKAAN BERBASIS WEB UNTUK PENGELOLAAN PEMINJAMAN BUKU'
    );
  });

  it('bidang dari program studi eksplisit', () => {
    expect(extractThesisMeta(SAMPUL).fieldOfStudy).toBe('Sistem Informasi');
  });

  it('kop universitas di atas judul dilewati', () => {
    const text = `UNIVERSITAS NEGERI SEMARANG
FAKULTAS TEKNIK
SKRIPSI
ANALISIS KUAT TEKAN BETON DENGAN CAMPURAN ABU SEKAM PADI
Oleh
Sari Wulandari
Program Studi Teknik Sipil`;
    const meta = extractThesisMeta(text);
    expect(meta.title).toContain('KUAT TEKAN BETON');
    expect(meta.fieldOfStudy).toBe('Teknik Sipil');
  });

  it('judul dari penanda JUDUL', () => {
    const text = `Proposal Penelitian
Judul: Pengaruh Motivasi Belajar terhadap Hasil Belajar Siswa Sekolah Dasar
Bab I Pendahuluan
Pembelajaran di kelas memerlukan motivasi belajar siswa. Guru dan kurikulum pendidikan berperan. Hasil belajar peserta didik diukur.`;
    const meta = extractThesisMeta(text);
    expect(meta.title).toBe(
      'Pengaruh Motivasi Belajar terhadap Hasil Belajar Siswa Sekolah Dasar'
    );
    expect(meta.fieldOfStudy).toBe('Pendidikan');
  });

  it('bidang dari kata kunci isi tanpa program studi', () => {
    const text = `ABSTRAK
Penelitian ini menguji formulasi sediaan tablet ekstrak daun jambu.
Dosis obat diukur, farmasi klinis dan apoteker terlibat dalam evaluasi sediaan.`;
    expect(extractThesisMeta(text).fieldOfStudy).toBe('Farmasi');
  });

  it('teks tanpa petunjuk menghasilkan kosong, tidak mengarang', () => {
    const meta = extractThesisMeta('Halo dunia. Ini catatan biasa tanpa struktur.\nBaris kedua singkat.');
    expect(meta.title).toBeUndefined();
    expect(meta.fieldOfStudy).toBeUndefined();
  });

  it('judul terlalu pendek tidak dipakai', () => {
    const meta = extractThesisMeta('SKRIPSI\nSISTEM BARU\nOleh\nBudi Santoso');
    expect(meta.title).toBeUndefined();
  });
});
