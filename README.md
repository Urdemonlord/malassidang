# SidangAI (Malas Sidang)

Latihan sidang skripsi dan tesis dengan AI sebagai dosen penguji.
Pilih karakter penguji, jawab lewat suara atau teks, lalu terima evaluasi di akhir sesi.

Situs live: https://sidangah.meowlabs.id

## Cara kerja

SidangAI tidak punya akun atau pembayaran. Ada dua mode mesin AI:

1. Gratis tanpa API key (bawaan). Permintaan diteruskan ke mesin Meow Labs
   di `https://api.meowlabs.id/sidang/chat`. Model dipilih server dan ada
   batas pemakaian per jam, jadi mode ini tidak tanpa batas.
2. API key OpenRouter kamu sendiri (BYOK, bring your own key). Kamu memilih
   model sendiri. Key tersimpan lokal di browser dan permintaan diteruskan
   langsung dari browser ke OpenRouter.

Data sesi tersimpan lokal di browser kamu pada kedua mode.
Daftar model gratis OpenRouter diperbarui saat aplikasi dibuka, jadi model
yang sudah pensiun tidak dipakai lagi. Model berbayar memakai saldo API key
kamu sendiri.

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
Mode gratis tanpa API key langsung bisa dipakai selama endpoint Meow Labs
bisa dihubungi. Mode key sendiri memakai API key dari
https://openrouter.ai/keys.

Perintah lain:

```bash
npm test        # property tests (vitest)
npm run build   # build produksi
npm start       # jalankan build produksi
```

## Server mode gratis

`server/server.mjs` adalah mesin mode gratis. Node tanpa dependensi
eksternal. Ia menerima `POST /chat`, membatasi pemakaian per IP, lalu
meneruskan ke 9Router di host yang sama. Ia juga menerima
`POST /tts` berisi teks pertanyaan maksimal 1000 karakter dan
mengembalikan MP3 suara penguji Bahasa Indonesia, dipakai mode
gratis maupun mode API key sendiri. Reverse proxy perlu meneruskan
`api.meowlabs.id/sidang/tts` ke `POST /tts` server ini.

```bash
NINEROUTER_KEY=... node server/server.mjs   # PORT bawaan 3140
```

`NINEROUTER_KEY` wajib. `SIDANG_MODEL` opsional, bawaan
`oc/deepseek-v4.1-flash-free`. Server bind ke 127.0.0.1, jadi publik
mengaksesnya lewat reverse proxy, misalnya nginx di
`api.meowlabs.id/sidang/chat`.

## Konfigurasi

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
