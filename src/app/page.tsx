'use client';

import Link from 'next/link';
import { useState } from 'react';
import { DEFAULT_PERSONAS } from '@/lib/config';
import { Icon, Monogram, PersonaAvatar, SiteFooter, SiteHeader } from '@/components/ui';
import VoxelHero from '@/components/VoxelHero';

const features = [
  {
    title: 'Simulasi Sidang',
    description: 'Latihan tanya jawab dengan AI yang berperan sebagai dosen penguji.',
    icon: 'video' as const,
    href: '/simulation',
  },
  {
    title: 'Beragam Dosen AI',
    description: 'Pilih penguji sesuai bidang dan karakter pertanyaan.',
    icon: 'users' as const,
    href: '/simulation',
  },
  {
    title: 'Analisis Jawaban',
    description: 'Dapatkan evaluasi dan saran setelah sesi selesai.',
    icon: 'chart' as const,
    href: '/simulation',
  },
  {
    title: 'Bank Soal',
    description: 'Latihan dengan kumpulan pertanyaan dari beberapa topik.',
    icon: 'book' as const,
    href: '/bank-soal',
  },
  {
    title: 'Review Dokumen (Opsional)',
    description: 'Unggah skripsi untuk pertanyaan yang lebih kontekstual.',
    icon: 'search' as const,
    href: '/review',
  },
  {
    title: 'Riwayat & Progress',
    description: 'Lihat perkembangan latihanmu dari waktu ke waktu.',
    icon: 'history' as const,
    href: '/history',
  },
];

const honestFacts = [
  { value: 'Gratis', label: 'Tanpa API key, mesin Meow Labs' },
  { value: 'Tanpa akun', label: 'Tidak ada pendaftaran di Gladi' },
  { value: 'Lokal', label: 'Data tersimpan di browser kamu' },
  { value: '6 persona', label: 'Karakter penguji siap pakai' },
];

const apiKeySteps = [
  {
    title: 'Kunjungi OpenRouter',
    desc: 'Buka openrouter.ai/keys di browser kamu.',
    link: 'https://openrouter.ai/keys',
  },
  { title: 'Daftar atau login', desc: 'Masuk dengan akun Google atau GitHub kamu.', link: '' },
  { title: 'Buat API key', desc: 'Klik tombol Create Key untuk membuat key baru.', link: '' },
  { title: 'Salin API key', desc: 'Key dimulai dengan sk-or-. Simpan di tempat aman.', link: '' },
  {
    title: 'Pakai di Gladi',
    desc: 'Tempel key saat diminta di halaman Simulasi. Key hanya tersimpan di browser kamu.',
    link: '',
  },
];

const faqs = [
  {
    question: 'Apa itu Gladi?',
    answer:
      'Gladi adalah alat latihan sidang skripsi dan tesis. AI berperan sebagai dosen penguji. Kamu menjawab lewat suara atau teks. Di akhir sesi kamu menerima evaluasi.',
  },
  {
    question: 'Apakah Gladi gratis?',
    answer:
      'Gratis. Mode bawaan memakai mesin Meow Labs, tanpa API key, dengan batas pemakaian per jam dan model yang dipilih server. Kalau mau memilih model sendiri, pakai API key OpenRouter kamu. Gladi tidak memungut biaya dan tidak punya akun berbayar.',
  },
  {
    question: 'Apakah saya harus punya API key?',
    answer:
      'Tidak. Mode gratis tanpa API key langsung bisa dipakai. API key OpenRouter hanya perlu kalau kamu mau memilih model sendiri, misalnya model berbayar dengan saldo key kamu.',
  },
  {
    question: 'Apakah data skripsi saya aman?',
    answer:
      'Dokumen dan riwayat tersimpan lokal di browser kamu. Pada mode gratis, isi yang kamu kirim diteruskan ke mesin Meow Labs untuk dijawab AI, tanpa disimpan sebagai riwayat di server. Pada mode API key sendiri, isi diteruskan langsung ke OpenRouter dengan key kamu.',
  },
  {
    question: 'Bidang studi apa saja yang didukung?',
    answer:
      'Kamu bisa memilih bidang studi saat memulai simulasi, dan persona penguji bisa kamu buat sendiri. Bank soal bawaan masih kecil dan akan ditambah bertahap.',
  },
  {
    question: 'Apakah bisa latihan dengan suara?',
    answer:
      'Bisa, di browser yang mendukung Web Speech API, misalnya Chrome. Kamu juga selalu bisa menjawab dengan teks.',
  },
];

function WaveBars({ heights, className = 'bg-primary' }: { heights: number[]; className?: string }) {
  return (
    <div className="flex h-6 items-center gap-[3px]" aria-hidden="true">
      {heights.map((h, j) => (
        <span
          key={j}
          className={`w-[3px] ${className}`}
          style={{ height: h }}
        />
      ))}
    </div>
  );
}

function SessionPreview() {
  const [lead, ...others] = DEFAULT_PERSONAS.slice(0, 3);
  const leadField = lead.description.split('\u2022')[0].trim();
  return (
    <figure className="hero-frame overflow-hidden border-2 border-ink bg-ink text-white">
      <div className="flex items-center justify-between gap-3 border-b border-white/15 px-4 py-3 sm:px-5">
        <figcaption className="text-sm font-semibold text-white/80">
          Pratinjau ruang sidang
        </figcaption>
        <span className="flex items-center gap-2 text-xs text-white/70">
          <span className="hidden border border-white/25 px-2 py-1 sm:inline">Tahap: Pendalaman</span>
          <span className="hidden bg-danger px-2.5 py-1 font-medium text-white sm:inline">
            Akhiri Sesi
          </span>
        </span>
      </div>

      <div aria-hidden="true" className="grid min-w-0 gap-3 p-3 sm:p-4 lg:grid-cols-[1fr_300px]">
        {/* Tile penguji utama */}
        <div className="relative flex min-h-[320px] min-w-0 flex-col justify-between bg-[#1B1B1B] p-5 ring-2 ring-primary sm:min-h-[380px] sm:p-7">
          <div className="flex items-start justify-between gap-3">
            <span className="bg-primary px-2.5 py-1 text-xs font-medium text-white">
              Berbicara
            </span>
            <WaveBars heights={[8, 18, 24, 12, 20, 9, 15, 22, 11, 17, 7, 13]} />
          </div>
          <div className="flex flex-col items-center py-6 text-center">
            <PersonaAvatar personaId={lead.id} name={lead.name} size="xl" tone={0} />
            <p className="mt-4 text-xl font-semibold leading-tight sm:text-2xl">{lead.name}</p>
            <p className="mt-1 text-sm text-white/60">{leadField}</p>
          </div>
          <div className="bg-surface p-4 text-ink sm:p-5">
            <p className="text-sm font-medium text-muted">
              Pertanyaan penguji
            </p>
            <p className="mt-1.5 text-base font-medium leading-snug sm:text-lg">
              Jelaskan alasan pemilihan metode penelitianmu. Apa kelemahannya dibanding metode
              lain?
            </p>
          </div>
        </div>

        {/* Kolom samping: Kamu + penguji lain */}
        <div className="grid gap-3 sm:grid-cols-3 lg:grid-cols-1">
          <div className="flex flex-col justify-between bg-[#1B1B1B] p-4">
            <div className="flex items-center justify-between">
              <Monogram name="Kamu" size="md" tone={3} />
              <span className="border border-white/25 px-2 py-0.5 text-[11px] text-white/80">
                Mendengarkan
              </span>
            </div>
            <div className="mt-6">
              <p className="font-semibold">Kamu</p>
              <p className="text-xs text-white/60">Jawab dengan suara atau teks</p>
            </div>
          </div>
          {others.map((persona, i) => (
            <div key={persona.id} className="flex flex-col justify-between bg-[#1B1B1B] p-4">
              <PersonaAvatar personaId={persona.id} name={persona.name} size="md" tone={i + 1} />
              <div className="mt-6">
                <p className="font-semibold leading-tight">{persona.name}</p>
                <p className="mt-0.5 line-clamp-1 text-xs text-white/60">
                  {persona.description.split('\u2022')[0].trim()}
                </p>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Bar kontrol */}
      <div
        aria-hidden="true"
        className="flex flex-wrap items-center justify-center gap-2 border-t border-white/15 px-4 py-3 sm:gap-3"
      >
        <span className="inline-flex h-11 w-11 items-center justify-center rounded-full bg-primary text-white">
          <Icon name="mic" />
        </span>
        {[
          { icon: 'mic-off' as const, label: 'Mute' },
          { icon: 'pause' as const, label: 'Jeda' },
          { icon: 'refresh' as const, label: 'Ulangi' },
          { icon: 'message' as const, label: 'Penjelasan' },
        ].map((control) => (
          <span
            key={control.label}
            className="flex min-h-[44px] flex-col items-center justify-center gap-0.5 border border-white/20 px-3 py-1.5 text-[11px] text-white/80"
          >
            <Icon name={control.icon} className="h-4 w-4" />
            {control.label}
          </span>
        ))}
        <span className="inline-flex min-h-[44px] items-center bg-danger px-3 text-[11px] font-medium text-white sm:hidden">
          Akhiri
        </span>
      </div>
    </figure>
  );
}

function SectionHeading({ label, note }: { label: string; note: string }) {
  return (
    <div className="flex flex-wrap items-baseline gap-x-6 gap-y-1 border-t-2 border-ink pt-4">
      <h2 className="text-2xl font-bold tracking-tight">{label}</h2>
      <p className="ml-auto max-w-md text-sm text-secondary">{note}</p>
    </div>
  );
}

export default function HomePage() {
  const [openFaq, setOpenFaq] = useState<number | null>(null);

  return (
    <div className="min-h-screen bg-paper text-ink">
      <SiteHeader active="Beranda" />

      <VoxelHero
        fallback={
          <div className="mx-auto max-w-[1440px] px-4 sm:px-6 lg:px-10">
        {/* Hero statis: fallback WebGL gagal / reduced motion */}
        <section className="pt-10 lg:pt-16">
          <h1 className="text-[clamp(48px,9vw,128px)] font-extrabold leading-[0.98] tracking-[-0.03em]">
            Sidang besok?
            <span className="block text-[0.42em] font-bold leading-[1.1] tracking-[-0.02em]">
              Uji diri sebelum diuji <span className="text-primary">dosen.</span>
            </span>
          </h1>
          <div className="mt-8 flex flex-col gap-6 lg:flex-row lg:items-end lg:justify-between">
            <p className="max-w-xl text-base leading-relaxed text-secondary sm:text-lg">
              AI berperan sebagai dosen penguji dan menekan titik lemah skripsimu, lewat suara
              atau teks. Gratis tanpa API key, tanpa akun. Langsung mulai.
            </p>
            <div className="flex flex-wrap items-center gap-3">
              <Link
                href="/simulation"
                className="inline-flex min-h-[52px] items-center gap-2 bg-ink px-7 py-3 font-medium text-white transition-colors hover:bg-black"
              >
                Mulai Simulasi
                <Icon name="arrow-right" className="h-4 w-4" />
              </Link>
              <a
                href="#cara-kerja"
                className="inline-flex min-h-[52px] items-center border border-ink bg-transparent px-7 py-3 font-medium text-ink transition-colors hover:border-ink"
              >
                Lihat Cara Kerja
              </a>
            </div>
          </div>
          <div className="mt-10 lg:mt-14">
            <SessionPreview />
            <p className="mt-3 text-sm text-muted">
              Penguji bicara, kamu menjawab, evaluasi di akhir sesi.
            </p>
          </div>
        </section>

          </div>
        }
      />
      <main className="mx-auto max-w-[1440px] px-4 sm:px-6 lg:px-10">
        {/* Features */}
        <section className="py-10">
          <SectionHeading
            label="Fitur Utama"
            note="Semua yang kamu butuhkan untuk latihan sidang, dalam satu tempat."
          />
          <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {features.map((feature) => (
              <Link
                key={feature.title}
                href={feature.href}
                className="group border border-line bg-surface p-5 transition-colors hover:border-ink"
              >
                <span className="inline-flex h-11 w-11 items-center justify-center bg-[#EAF2EC] text-primary">
                  <Icon name={feature.icon} />
                </span>
                <h3 className="mt-4 font-semibold">{feature.title}</h3>
                <p className="mt-1 text-sm leading-relaxed text-secondary">{feature.description}</p>
              </Link>
            ))}
          </div>
        </section>

        {/* Honest facts, replaces invented statistics */}
        <section className="py-10">
          <SectionHeading
            label="Cara Gladi Bekerja"
            note="Tanpa akun, tanpa server penyimpanan. Key dan data milikmu."
          />
          <div className="mt-6 grid grid-cols-2 gap-px border border-line bg-line lg:grid-cols-4">
            {honestFacts.map((fact) => (
              <div key={fact.value} className="bg-surface p-6 text-center">
                <p className="text-2xl font-bold tracking-tight sm:text-3xl">{fact.value}</p>
                <p className="mt-1 text-sm text-secondary">{fact.label}</p>
              </div>
            ))}
          </div>
        </section>

        {/* Examiners */}
        <section className="py-10">
          <SectionHeading
            label="Pilih Dosen Penguji"
            note="Berbagai karakter penguji untuk pengalaman yang lebih realistis."
          />
          <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {DEFAULT_PERSONAS.slice(0, 4).map((persona, i) => {
              const [field, ...traits] = persona.description.split('•').map((s) => s.trim());
              return (
                <Link
                  key={persona.id}
                  href="/simulation"
                  className="group border border-line bg-surface p-5 transition-colors hover:border-ink"
                >
                  <PersonaAvatar personaId={persona.id} name={persona.name} size="lg" tone={i} />
                  <h3 className="mt-3 font-semibold leading-snug">{persona.name}</h3>
                  <p className="mt-0.5 text-sm text-secondary">{field}</p>
                  <div className="mt-3 flex flex-wrap gap-1.5">
                    {traits.slice(0, 2).map((trait) => (
                      <span
                        key={trait}
                        className="border border-line px-2 py-0.5 text-[11px] text-secondary"
                      >
                        {trait}
                      </span>
                    ))}
                  </div>
                  <span className="mt-4 inline-block text-sm font-medium text-primary underline-offset-4 group-hover:underline">
                    Latihan
                  </span>
                </Link>
              );
            })}
          </div>
        </section>

        {/* How it works / API key */}
        <section id="cara-kerja" className="scroll-mt-24 py-10">
          <SectionHeading
            label="Cara Kerja"
            note="Mode gratis langsung jalan tanpa API key. Langkah di bawah hanya untuk yang mau pakai key sendiri."
          />
          <ol className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
            {apiKeySteps.map((step, i) => (
              <li key={step.title} className="border border-line bg-surface p-5">
                <span className="text-sm font-bold tabular-nums text-primary">
                  {String(i + 1).padStart(2, '0')}
                </span>
                <h3 className="mt-2 font-semibold">{step.title}</h3>
                <p className="mt-1 text-sm leading-relaxed text-secondary">{step.desc}</p>
                {step.link && (
                  <a
                    href={step.link}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="mt-1 inline-flex min-h-[44px] items-center gap-1 text-sm font-medium text-primary hover:underline"
                  >
                    openrouter.ai/keys
                  </a>
                )}
              </li>
            ))}
          </ol>
          <p className="mt-4 text-sm text-secondary">
            Di halaman Simulasi, mode gratis tanpa API key adalah bawaan. Mode API key sendiri
            membuka pilihan model OpenRouter, dan daftar model gratisnya diperbarui langsung dari
            katalog OpenRouter.
          </p>
        </section>

        {/* FAQ */}
        <section id="faq" className="scroll-mt-24 py-10">
          <div className="mt-6 divide-y divide-line border border-line bg-surface">
            {faqs.map((faq, i) => (
              <div key={faq.question}>
                <button
                  onClick={() => setOpenFaq(openFaq === i ? null : i)}
                  aria-expanded={openFaq === i}
                  className="flex min-h-[52px] w-full items-center justify-between gap-4 px-5 py-4 text-left font-medium"
                >
                  {faq.question}
                  <span className="text-muted" aria-hidden="true">
                    {openFaq === i ? '−' : '+'}
                  </span>
                </button>
                {openFaq === i && (
                  <p className="px-5 pb-5 text-sm leading-relaxed text-secondary">{faq.answer}</p>
                )}
              </div>
            ))}
          </div>
        </section>

        {/* CTA */}
        <section className="py-10 pb-16">
          <div className="flex flex-col items-start justify-between gap-6 bg-ink px-6 py-10 text-white sm:px-10 lg:flex-row lg:items-center">
            <div>
              <h2 className="max-w-xl text-2xl font-bold leading-snug sm:text-3xl">
                Jangan tunggu hari sidang. Latihan sekarang.
              </h2>
            </div>
            <div className="shrink-0 text-center">
              <Link
                href="/simulation"
                className="inline-flex min-h-[48px] items-center bg-primary px-6 py-3 font-medium text-white transition-colors hover:bg-primary-hover"
              >
                Mulai Simulasi
              </Link>
              <p className="mt-2 text-xs text-white/60">Gratis tanpa API key. Langsung mulai.</p>
            </div>
          </div>
        </section>
      </main>

      <SiteFooter />
    </div>
  );
}
