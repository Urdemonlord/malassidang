import { describe, expect, it } from 'vitest';
import { activeStageIndex, buildSlides, bulletsFromText, parseSessionMode } from './slides';

const DOC = [
  'DAFTAR ISI',
  'BAB I PENDAHULUAN .... 1',
  'BAB III METODE PENELITIAN .... 20',
  'BAB I PENDAHULUAN',
  'Perpustakaan sekolah masih mencatat peminjaman secara manual sehingga antrean panjang terjadi setiap jam istirahat. Masalah ini membuat siswa enggan meminjam buku di perpustakaan.',
  'BAB III METODE PENELITIAN',
  'Penelitian ini menggunakan metode waterfall dengan tahapan analisis kebutuhan, perancangan, implementasi, dan pengujian sistem. Pengujian dilakukan dengan black-box testing dan kuesioner kepada tiga puluh responden.',
  'BAB IV HASIL DAN PEMBAHASAN',
  'Sistem berhasil mencatat peminjaman secara otomatis dan mengurangi waktu antre secara signifikan di perpustakaan. Skor usability yang diperoleh masuk kategori baik menurut responden.',
  'BAB V KESIMPULAN',
  'Sistem informasi perpustakaan yang dibangun terbukti membantu petugas dan siswa dalam proses peminjaman buku. Penelitian selanjutnya disarankan menambah fitur notifikasi pengembalian.',
].join('\n');

describe('buildSlides', () => {
  it('menyusun slide dari bab dokumen yang diupload', () => {
    const slides = buildSlides({
      title: 'Sistem Informasi Perpustakaan',
      abstract: 'Abstrak singkat.',
      fieldOfStudy: 'Teknik Informatika',
      fullContent: DOC,
    });
    expect(slides.map((s) => s.id)).toEqual(['judul', 'latar', 'metode', 'hasil', 'kesimpulan']);
    expect(slides.every((s) => s.source === 'dokumen')).toBe(true);
    expect(slides[1].bullets[0]).toContain('manual');
  });

  it('tanpa upload jujur hanya dari judul dan abstrak', () => {
    const slides = buildSlides({
      title: 'Judul Saya',
      abstract:
        'Penelitian ini bertujuan menguji pengaruh motivasi terhadap kinerja karyawan di perusahaan jasa. Hasilnya menunjukkan pengaruh positif yang signifikan terhadap kinerja karyawan.',
      fieldOfStudy: 'Manajemen',
    });
    expect(slides.map((s) => s.id)).toEqual(['judul', 'abstrak']);
    expect(slides.every((s) => s.source === 'abstrak')).toBe(true);
  });

  it('dokumen tanpa heading dikenali jatuh ke abstrak', () => {
    const slides = buildSlides({
      title: 'Judul',
      abstract: 'Kalimat abstrak yang cukup panjang untuk menjadi poin slide presentasi mahasiswa.',
      fieldOfStudy: '',
      fullContent: 'Isi dokumen tanpa heading bab sama sekali yang panjangnya melebihi dua ratus karakter agar tidak dianggap kosong oleh penyusun slide presentasi otomatis ini.',
    });
    expect(slides[slides.length - 1].source).toBe('abstrak');
  });
});

describe('bulletsFromText', () => {
  it('melewati kalimat pendek dan baris daftar isi', () => {
    const bullets = bulletsFromText('Pendek. BAB I .... 12. Kalimat ini cukup panjang untuk menjadi poin slide yang layak dibaca penguji.');
    expect(bullets).toHaveLength(1);
    expect(bullets[0]).toContain('cukup panjang');
  });
});

describe('mode sesi', () => {
  it('parseSessionMode bawaan presentasi', () => {
    expect(parseSessionMode(null)).toBe('presentasi');
    expect(parseSessionMode('langsung')).toBe('langsung');
    expect(parseSessionMode('ngawur')).toBe('presentasi');
  });

  it('tahap aktif mengikuti fase', () => {
    expect(activeStageIndex('presentasi', 'presentasi')).toBe(1);
    expect(activeStageIndex('presentasi', 'tanyajawab')).toBe(2);
    expect(activeStageIndex('langsung', 'tanyajawab')).toBe(2);
  });
});
