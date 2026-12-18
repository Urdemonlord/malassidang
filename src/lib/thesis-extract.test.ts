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

describe('detectField word boundary dan format program studi', () => {
  it('substring di dalam kata lain tidak memicu bidang', () => {
    // Kata kunci hanya muncul sebagai substring di dalam kata lain.
    // Cara lama (split substring) memberi Pertanian skor di atas ambang.
    const text = `Catatan harian. Ia menghukum dan penghukuman itu berat.
Kepetanian, kepertanian, kepupukan, kepanenan, kelahanan, kepadian,
terpasal, kepasalan, keguruan, kesastraan, pengauditan bukan istilah.`;
    expect(extractThesisMeta(text).fieldOfStudy).toBeUndefined();
  });

  it('akhiran -nya tetap dihitung kata yang sama', () => {
    const text = `ABSTRAK
Formulasinya diuji, sediaannya stabil, dosis obatnya terukur.
Farmasinya jelas, apotekernya terlibat, ekstraknya pekat, tabletnya lolos.`;
    expect(extractThesisMeta(text).fieldOfStudy).toBe('Farmasi');
  });

  it('format Program Studi titik dua', () => {
    const text = `SKRIPSI
ANALISIS SISTEM ANTRIAN LAYANAN AKADEMIK KAMPUS
Oleh
Dewi Lestari
Program Studi: Sistem Informasi
Universitas Muhammadiyah Semarang`;
    expect(extractThesisMeta(text).fieldOfStudy).toBe('Sistem Informasi');
  });

  it('format Program Studi S1 tanpa titik dua', () => {
    const text = `SKRIPSI
PENGARUH HARGA TERHADAP KEPUTUSAN PEMBELIAN KONSUMEN
Oleh
Andi Pratama
Program Studi S1 Manajemen
Universitas Muhammadiyah Semarang`;
    expect(extractThesisMeta(text).fieldOfStudy).toBe('Manajemen');
  });

  it('format Prodi S2 titik dua', () => {
    const text = `TESIS
MODEL PEMBELAJARAN BERBASIS PROYEK DI SEKOLAH DASAR
Oleh
Rina Amelia
Prodi S2: Pendidikan
Universitas Negeri Semarang`;
    expect(extractThesisMeta(text).fieldOfStudy).toBe('Pendidikan');
  });
});
