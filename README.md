# SidangAI (Malas Sidang)

Latihan sidang skripsi dan tesis dengan AI sebagai dosen penguji.
Pilih karakter penguji, jawab lewat suara atau teks, lalu terima evaluasi di akhir sesi.

Situs live: https://sidangah.meowlabs.id

## Cara kerja

SidangAI tidak punya server, akun, atau pembayaran.
Kamu memakai API key OpenRouter kamu sendiri (BYOK, bring your own key).
Key dan data sesi tersimpan lokal di browser kamu.
Isi yang kamu kirim untuk simulasi diteruskan langsung dari browser ke OpenRouter.

Model gratis dipilih dari katalog OpenRouter.
Daftar model gratis diperbarui saat aplikasi dibuka, jadi model yang sudah pensiun tidak dipakai lagi.
Model berbayar memakai saldo API key kamu sendiri.

## Fitur

- Simulasi sidang dengan 6 persona penguji bawaan, plus persona custom.
- Input suara dan suara penguji lewat Web Speech API, dengan jawaban teks sebagai cadangan.
- Upload skripsi PDF, DOCX, atau TXT, atau paste abstrak.
- Evaluasi akhir sesi dari transkrip. Jika evaluasi gagal, aplikasi mengatakannya. Skor tidak dikarang.
- Review dokumen per bagian.
- Bank soal latihan dan riwayat sesi lokal.

## Menjalankan lokal

Butuh Node.js 20 atau lebih baru.

```bash
npm install --legacy-peer-deps
npm run dev
```

Buka http://localhost:3000.
Saat mulai simulasi, masukkan API key dari https://openrouter.ai/keys.

Perintah lain:

```bash
npm test        # property tests (vitest)
npm run build   # build produksi
npm start       # jalankan build produksi
```

## Konfigurasi

Tidak ada API key server.
Dua variabel opsional untuk identitas situs di OpenRouter:

```bash
NEXT_PUBLIC_SITE_URL=http://localhost:3000
NEXT_PUBLIC_SITE_NAME=SidangAI
```

Lihat `.env.local.example`.

## Deploy

Aplikasi ini Next.js statis di sisi klien.
Deploy ke Vercel atau host Next.js lain tanpa variabel rahasia.
Domain live saat ini dilayani dari Vercel di sidangah.meowlabs.id.

## Arah proyek

SidangAI diarahkan menjadi alternatif simulasi sidang yang open source dan gratis.
Lisensi MIT direncanakan, menunggu keputusan final pemilik repo.
Sampai lisensi ditambahkan, anggap kode ini belum berlisensi terbuka.

Dibuat oleh [Meow Labs](https://meowlabs.id).
