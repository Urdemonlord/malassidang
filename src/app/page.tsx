'use client';

import Link from 'next/link';
import { useState } from 'react';
import { DEFAULT_PERSONAS } from '@/lib/config';
import { Icon, Monogram, SiteFooter, SiteHeader } from '@/components/ui';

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
  { value: 'Tanpa akun', label: 'Tidak ada pendaftaran di SidangAI' },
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
    title: 'Pakai di SidangAI',
    desc: 'Tempel key saat diminta di halaman Simulasi. Key hanya tersimpan di browser kamu.',
    link: '',
  },
];

const faqs = [
  {
    question: 'Apa itu SidangAI?',
    answer:
      'SidangAI adalah alat latihan sidang skripsi dan tesis. AI berperan sebagai dosen penguji. Kamu menjawab lewat suara atau teks. Di akhir sesi kamu menerima evaluasi.',
  },
  {
    question: 'Apakah SidangAI gratis?',
    answer:
      'Gratis. Mode bawaan memakai mesin Meow Labs, tanpa API key, dengan batas pemakaian per jam dan model yang dipilih server. Kalau mau memilih model sendiri, pakai API key OpenRouter kamu. SidangAI tidak memungut biaya dan tidak punya akun berbayar.',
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
          className={`wave-bar w-[3px] rounded ${className}`}
          style={{ height: h, animationDelay: `${j * 90}ms` }}
        />
      ))}
    </div>
  );
}

function SessionPreview() {
  const [lead, ...others] = DEFAULT_PERSONAS.slice(0, 3);
  const leadField = lead.description.split('\u2022')[0].trim();
  return (
    <figure className="hero-frame overflow-hidden rounded-xl border border-ink bg-ink text-white shadow-subtle">
      <div className="flex items-center justify-between gap-3 border-b border-white/15 px-4 py-3 sm:px-5">
        <figcaption className="text-[11px] font-semibold uppercase tracking-[0.16em] text-white/70">
          Pratinjau ruang sidang
        </figcaption>
        <span className="flex items-center gap-2 text-xs text-white/70">
          <span className="hidden rounded-md border border-white/25 px-2 py-1 sm:inline">Tahap: Pendalaman</span>
          <span className="hidden rounded-md bg-danger px-2.5 py-1 font-medium text-white sm:inline">
            Akhiri Sesi
          </span>
        </span>
      </div>

      <div aria-hidden="true" className="grid min-w-0 gap-3 p-3 sm:p-4 lg:grid-cols-[1fr_300px]">
        {/* Tile penguji utama */}
        <div className="relative flex min-h-[320px] min-w-0 flex-col justify-between rounded-[10px] bg-[#1B1B1B] p-5 ring-2 ring-primary sm:min-h-[380px] sm:p-7">
          <div className="flex items-start justify-between gap-3">
            <span className="rounded-md bg-primary px-2.5 py-1 text-xs font-medium text-white">
              Berbicara
            </span>
            <WaveBars heights={[8, 18, 24, 12, 20, 9, 15, 22, 11, 17, 7, 13]} />
          </div>
          <div className="flex flex-col items-center py-6 text-center">
            <Monogram name={lead.name} size="xl" tone={0} />
            <p className="mt-4 text-xl font-semibold leading-tight sm:text-2xl">{lead.name}</p>
            <p className="mt-1 text-sm text-white/60">{leadField}</p>
          </div>
          <div className="rounded-[10px] bg-surface p-4 text-ink sm:p-5">
            <p className="text-xs font-medium uppercase tracking-[0.12em] text-muted">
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
          <div className="flex flex-col justify-between rounded-[10px] bg-[#1B1B1B] p-4">
            <div className="flex items-center justify-between">
              <Monogram name="Kamu" size="md" tone={3} />
              <span className="rounded-md border border-white/25 px-2 py-0.5 text-[11px] text-white/80">
                Mendengarkan
              </span>
            </div>
            <div className="mt-6">
              <p className="font-semibold">Kamu</p>
              <p className="text-xs text-white/60">Jawab dengan suara atau teks</p>
            </div>
          </div>
          {others.map((persona, i) => (
            <div key={persona.id} className="flex flex-col justify-between rounded-[10px] bg-[#1B1B1B] p-4">
              <Monogram name={persona.name} size="md" tone={i + 1} />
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
            className="flex min-h-[44px] flex-col items-center justify-center gap-0.5 rounded-[10px] border border-white/20 px-3 py-1.5 text-[11px] text-white/80"
          >
            <Icon name={control.icon} className="h-4 w-4" />
            {control.label}
          </span>
        ))}
        <span className="inline-flex min-h-[44px] items-center rounded-[10px] bg-danger px-3 text-[11px] font-medium text-white sm:hidden">
          Akhiri
        </span>
      </div>
    </figure>
  );
}

function SectionHeading({
  index,
  label,
  note,
}: {
  index: string;
  label: string;
  note: string;
}) {
  return (
    <div className="flex flex-wrap items-baseline gap-x-6 gap-y-1 border-t border-ink pt-4">
      <span className="text-lg font-bold tabular-nums">{index}</span>
      <h2 className="text-xs font-semibold uppercase tracking-[0.14em]">{label}</h2>
      <p className="ml-auto text-sm text-secondary">{note}</p>
    </div>
  );
}

export default function HomePage() {
  const [openFaq, setOpenFaq] = useState<number | null>(null);

  return (
    <div className="min-h-screen bg-paper text-ink">
      <SiteHeader active="Beranda" />

      <main className="mx-auto max-w-[1440px] px-4 sm:px-6 lg:px-10">
        {/* Hero: tipografi raksasa + frame ruang sidang membesar */}
        <section className="pt-10 lg:pt-16">
          <div className="flex items-center gap-4">
            <p className="text-xs font-semibold uppercase tracking-[0.18em] text-secondary">
              Simulasi sidang skripsi dengan AI
            </p>
            <span className="h-px flex-1 bg-line" aria-hidden="true" />
            <p className="hidden text-xs font-semibold uppercase tracking-[0.18em] text-secondary sm:block">
              Gratis, tanpa API key
            </p>
          </div>
          <h1 className="mt-6 font-bold uppercase leading-[0.95] tracking-tight text-[clamp(30px,8.6vw,132px)]">
            <span className="hero-line">
              <span>Sidang besok?</span>
            </span>
            <span className="hero-line">
              <span style={{ animationDelay: '90ms' }}>Uji diri sebelum</span>
            </span>
            <span className="hero-line">
              <span style={{ animationDelay: '180ms' }}>
                diuji <span className="text-primary">dosen.</span>
              </span>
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
                className="inline-flex min-h-[52px] items-center gap-2 rounded-lg bg-ink px-7 py-3 font-medium text-white transition-colors hover:bg-black"
              >
                Mulai Simulasi
                <Icon name="arrow-right" className="h-4 w-4" />
              </Link>
              <a
                href="#cara-kerja"
                className="inline-flex min-h-[52px] items-center rounded-lg border border-line bg-surface px-7 py-3 font-medium text-ink transition-colors hover:border-ink"
              >
                Lihat Cara Kerja
              </a>
            </div>
          </div>
          <div className="mt-10 lg:mt-14">
            <SessionPreview />
            <p className="mt-3 flex flex-wrap justify-between gap-2 text-[11px] uppercase tracking-[0.14em] text-muted">
              <span>Penguji bicara, kamu menjawab, evaluasi di akhir sesi.</span>
              <span>Latih. Evaluasi. Tingkatkan.</span>
            </p>
          </div>
        </section>

        {/* Features */}
        <section className="py-10">
          <SectionHeading
            index="01"
            label="Fitur Utama"
            note="Semua yang kamu butuhkan untuk latihan sidang, dalam satu tempat."
          />
          <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {features.map((feature) => (
              <Link
                key={feature.title}
                href={feature.href}
                className="group rounded-[10px] border border-line bg-surface p-5 shadow-subtle transition-colors hover:border-primary"
              >
                <span className="inline-flex h-11 w-11 items-center justify-center rounded-full bg-[#EAF1FF] text-primary">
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
            index="02"
            label="Cara SidangAI Bekerja"
            note="Tanpa akun, tanpa server penyimpanan. Key dan data milikmu."
          />
          <div className="mt-6 grid grid-cols-2 gap-px overflow-hidden rounded-[10px] border border-line bg-line lg:grid-cols-4">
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
            index="03"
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
                  className="group rounded-[10px] border border-line bg-surface p-5 shadow-subtle transition-colors hover:border-primary"
                >
                  <Monogram name={persona.name} size="lg" tone={i} />
                  <h3 className="mt-3 font-semibold leading-snug">{persona.name}</h3>
                  <p className="mt-0.5 text-sm text-secondary">{field}</p>
                  <div className="mt-3 flex flex-wrap gap-1.5">
                    {traits.slice(0, 2).map((trait) => (
                      <span
                        key={trait}
                        className="rounded-md border border-line px-2 py-0.5 text-[11px] text-secondary"
                      >
                        {trait}
                      </span>
                    ))}
                  </div>
                  <span className="mt-4 inline-flex items-center gap-1 text-sm font-medium text-primary">
                    Latihan
                    <Icon name="arrow-right" className="h-4 w-4 transition-transform group-hover:translate-x-0.5" />
                  </span>
                </Link>
              );
            })}
          </div>
        </section>

        {/* How it works / API key */}
        <section id="cara-kerja" className="scroll-mt-24 py-10">
          <SectionHeading
            index="04"
            label="Cara Kerja"
            note="Mode gratis langsung jalan tanpa API key. Langkah di bawah hanya untuk yang mau pakai key sendiri."
          />
          <ol className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
            {apiKeySteps.map((step, i) => (
              <li key={step.title} className="rounded-[10px] border border-line bg-surface p-5">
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
                    <Icon name="arrow-right" className="h-3.5 w-3.5" />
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
          <SectionHeading index="05" label="FAQ" note="Pertanyaan yang sering ditanyakan." />
          <div className="mt-6 divide-y divide-line rounded-[10px] border border-line bg-surface">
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
          <div className="flex flex-col items-start justify-between gap-6 rounded-xl bg-ink px-6 py-10 text-white sm:px-10 lg:flex-row lg:items-center">
            <div>
              <p className="text-xs font-semibold uppercase tracking-[0.18em] text-white/60">
                Jangan tunggu hari sidang.
              </p>
              <h2 className="mt-3 max-w-xl text-2xl font-bold leading-snug sm:text-3xl">
                Latihan sekarang, versi terbaik dari dirimu sudah menunggu.
              </h2>
            </div>
            <div className="shrink-0 text-center">
              <Link
                href="/simulation"
                className="inline-flex min-h-[48px] items-center gap-2 rounded-lg bg-primary px-6 py-3 font-medium text-white transition-colors hover:bg-primary-hover"
              >
                Mulai Simulasi
                <Icon name="arrow-right" className="h-4 w-4" />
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
