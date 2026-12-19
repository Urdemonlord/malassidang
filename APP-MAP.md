# APP-MAP: Gladi (gladi.meowlabs.id)

Tanggal: 19 Desember 2026
Sumber: repo publik `Urdemonlord/malassidang`, branch main `f8f6eff`. Struktur diverifikasi dari daftar file GitHub pada tanggal di atas. Belum ada checkout lokal. Peta ini siap ditaruh di root repo sebagai `APP-MAP.md`.

| Layar/Route | Seksi utama | File pemilik |
| --- | --- | --- |
| `/` Landing | Hero voxel, pintu masuk ruang sidang, mulai simulasi | `src/app/page.tsx`, `src/components/VoxelHero.tsx`, `src/components/voxel-scene.ts` |
| `/simulation` Ruang sidang | Sesi POV voxel, presentasi atau tanya jawab, slide PPTX di proyektor, kontrol slide, suara penguji, mic | `src/app/simulation/page.tsx`, `src/components/VoxelSession.tsx`, `src/components/voxel-session-scene.ts`, `src/components/SlideCanvas.tsx` |
| `/bank-soal` Bank soal | Daftar soal per bidang | `src/app/bank-soal/page.tsx` |
| `/personas` Penguji | Profil enam penguji | `src/app/personas/page.tsx`, `src/lib/persona.ts` |
| `/history` Riwayat | Sesi yang pernah jalan | `src/app/history/page.tsx`, data lokal `src/lib/storage.ts` |
| `/review` Ulasan sesi | Hasil dan skor sesi | `src/app/review/page.tsx` |
| `/privacy` Privasi | Kebijakan privasi | `src/app/privacy/page.tsx` |
| `/terms` Ketentuan | Ketentuan penggunaan | `src/app/terms/page.tsx` |
| Kerangka global | Layout, gaya global, ikon, gambar OG, sitemap | `src/app/layout.tsx`, `src/app/globals.css`, `src/app/apple-icon.tsx`, `src/app/opengraph-image.tsx`, `src/app/sitemap.ts` |
| Komponen bersama | UI dasar | `src/components/ui.tsx` |

## Logika dan backend

- Konteks dan konfigurasi: `src/lib/context.tsx`, `src/lib/config.ts`, `src/lib/types.ts`, `src/lib/look.ts`.
- Dokumen dan slide: `src/lib/document.ts`, `src/lib/document-grouping.ts`, `src/lib/thesis-extract.ts`, `src/lib/thesis-context.ts`, `src/lib/autofill.ts`, `src/lib/pptx.ts`, `src/lib/slides.ts`, `src/lib/slide-render.ts`, `src/lib/presentation.ts`.
- Suara: `src/lib/voice.ts`, `src/lib/auto-voice.ts`.
- Model dan validasi: `src/lib/openrouter.ts`, `src/lib/validation.ts`, `src/lib/storage.ts`.
- Server sidang: `server/server.mjs`.
- Tes di samping modulnya, pola `*.test.ts` di `src/lib/` dan `src/components/`, plus `src/__tests__/`.

Aturan: agent yang mengubah UI wajib memperbarui peta ini di perubahan yang sama.
