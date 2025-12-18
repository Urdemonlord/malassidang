'use client';

import Link from 'next/link';
import { useState } from 'react';

const features = [
  {
    title: 'Simulasi Sidang',
    description: 'Latihan sidang interaktif dengan AI penguji, fitur voice call seperti Zoom',
    icon: '🎓',
    href: '/simulation',
    gradient: 'from-violet-500 to-purple-600',
  },
  {
    title: 'Review Dokumen',
    description: 'AI menganalisis skripsi/tesis untuk menemukan kelemahan',
    icon: '📄',
    href: '/review',
    gradient: 'from-cyan-500 to-blue-600',
  },
  {
    title: 'Bank Soal',
    description: 'Kumpulan pertanyaan sidang per bidang studi',
    icon: '📚',
    href: '/bank-soal',
    gradient: 'from-amber-500 to-orange-600',
  },
  {
    title: 'Riwayat Latihan',
    description: 'Lihat hasil dan progress latihan sidang sebelumnya',
    icon: '📜',
    href: '/history',
    gradient: 'from-pink-500 to-rose-600',
  },
];

const stats = [
  { value: '6+', label: 'Dosen Penguji', icon: '👨‍🏫' },
  { value: '12+', label: 'Bidang Studi', icon: '📖' },
  { value: '100%', label: 'Gratis', icon: '🆓' },
];

const testimonials = [
  {
    name: 'Rina Safitri',
    university: 'Universitas Indonesia',
    avatar: '👩‍🎓',
    text: 'SidangAI sangat membantu! Saya jadi lebih percaya diri saat sidang karena sudah latihan dengan berbagai tipe penguji.',
    rating: 5,
  },
  {
    name: 'Ahmad Fauzi',
    university: 'ITB',
    avatar: '👨‍🎓',
    text: 'Fitur voice call-nya keren banget, berasa sidang beneran. Pertanyaan AI-nya juga relevan dengan skripsi saya.',
    rating: 5,
  },
  {
    name: 'Dewi Lestari',
    university: 'UGM',
    avatar: '👩‍🎓',
    text: 'Bank soalnya lengkap dan tips jawabannya sangat membantu. Recommended untuk semua mahasiswa tingkat akhir!',
    rating: 5,
  },
  {
    name: 'Budi Santoso',
    university: 'Unpad',
    avatar: '👨‍🎓',
    text: 'Gratis tapi kualitasnya premium. AI penguji galaknya bikin saya siap mental menghadapi dosen killer.',
    rating: 5,
  },
];

const faqs = [
  {
    question: 'Apa itu SidangAI?',
    answer: 'SidangAI adalah platform latihan sidang skripsi/tesis berbasis AI yang mensimulasikan berbagai karakter dosen penguji. Anda bisa berlatih menjawab pertanyaan sidang dengan fitur voice call interaktif.',
  },
  {
    question: 'Apakah SidangAI gratis?',
    answer: 'Ya, SidangAI 100% gratis! Anda hanya perlu mendaftar API key gratis dari OpenRouter untuk menggunakan fitur AI.',
  },
  {
    question: 'Bagaimana cara mendapatkan API Key?',
    answer: '1. Kunjungi openrouter.ai/keys\n2. Daftar atau login dengan akun Google\n3. Klik "Create Key"\n4. Copy API key yang muncul\n5. Paste di SidangAI saat diminta',
  },
  {
    question: 'Apakah data skripsi saya aman?',
    answer: 'Ya, data Anda aman. Kami tidak menyimpan dokumen skripsi Anda di server. Semua data disimpan secara lokal di browser Anda.',
  },
  {
    question: 'Bidang studi apa saja yang didukung?',
    answer: 'SidangAI mendukung 12+ bidang studi termasuk Teknik Informatika, Manajemen, Hukum, Kedokteran, Psikologi, dan lainnya.',
  },
  {
    question: 'Apakah bisa latihan dengan suara?',
    answer: 'Ya! SidangAI memiliki fitur voice call seperti Zoom. AI penguji akan berbicara dan Anda bisa menjawab dengan suara.',
  },
];

const personas = [
  { emoji: '👨‍🏫', name: 'Prof. Dr. Hardono, M.Kom', expertise: 'Metodologi Penelitian', style: 'Tegas dan Kritis', color: 'from-red-500/20 to-orange-500/20 border-red-500/30' },
  { emoji: '👩‍🏫', name: 'Dr. Sari Dewi, M.Pd', expertise: 'Pendidikan dan Psikologi', style: 'Ramah dan Supportif', color: 'from-green-500/20 to-emerald-500/20 border-green-500/30' },
  { emoji: '🧑‍💼', name: 'Dr. Ir. Wijaya, M.T', expertise: 'Statistik dan Analisis Data', style: 'Detail dan Teknis', color: 'from-blue-500/20 to-cyan-500/20 border-blue-500/30' },
  { emoji: '👩‍💼', name: 'Prof. Ratna Kusuma, Ph.D', expertise: 'Manajemen dan Bisnis', style: 'Praktis dan Aplikatif', color: 'from-purple-500/20 to-pink-500/20 border-purple-500/30' },
  { emoji: '👨‍⚖️', name: 'Dr. Ahmad Faisal, S.H., M.H', expertise: 'Hukum dan Regulasi', style: 'Kritis dan Analitis', color: 'from-amber-500/20 to-yellow-500/20 border-amber-500/30' },
  { emoji: '👩‍🔬', name: 'Dr. Maya Indira, M.Sc', expertise: 'Teknologi dan Inovasi', style: 'Modern dan Open-minded', color: 'from-violet-500/20 to-indigo-500/20 border-violet-500/30' },
];

export default function HomePage() {
  const [openFaq, setOpenFaq] = useState<number | null>(null);

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-900 via-purple-900 to-slate-900">
      <div className="fixed inset-0 overflow-hidden pointer-events-none">
        <div className="absolute -top-40 -right-40 w-80 h-80 bg-purple-500 rounded-full mix-blend-multiply filter blur-3xl opacity-20 animate-pulse" />
        <div className="absolute -bottom-40 -left-40 w-80 h-80 bg-pink-500 rounded-full mix-blend-multiply filter blur-3xl opacity-20 animate-pulse delay-1000" />
      </div>

      <header className="relative z-10 border-b border-white/10 backdrop-blur-md bg-white/5">
        <div className="max-w-7xl mx-auto px-4 py-4">
          <div className="flex items-center justify-between">
            <Link href="/" className="flex items-center gap-3">
              <div className="w-10 h-10 bg-gradient-to-br from-violet-500 to-purple-600 rounded-xl flex items-center justify-center text-xl">🎓</div>
              <div>
                <h1 className="text-xl font-bold text-white">SidangAI</h1>
                <p className="text-xs text-purple-300">Persiapan Sidang Cerdas</p>
              </div>
            </Link>
            <nav className="flex items-center gap-2">
              <Link href="/personas" className="px-4 py-2 text-sm text-purple-200 hover:text-white hover:bg-white/10 rounded-lg transition-all">Persona</Link>
              <Link href="/history" className="px-4 py-2 text-sm text-purple-200 hover:text-white hover:bg-white/10 rounded-lg transition-all">Riwayat</Link>
              <Link href="/simulation" className="px-4 py-2 text-sm bg-gradient-to-r from-violet-500 to-purple-600 text-white rounded-lg hover:opacity-90 transition-all font-medium">Mulai Latihan</Link>
            </nav>
          </div>
        </div>
      </header>

      <main className="relative z-10">
        <section className="max-w-7xl mx-auto px-4 pt-20 pb-16 text-center">
          <div className="inline-flex items-center gap-2 px-4 py-2 bg-gradient-to-r from-amber-500/20 to-orange-500/20 backdrop-blur-sm rounded-full text-amber-300 text-sm mb-6 border border-amber-500/30">
            <span>🏆</span>
            Platform #1 Latihan Sidang Skripsi Gratis di Indonesia
          </div>
          
          <div className="inline-flex items-center gap-2 px-4 py-2 bg-white/10 backdrop-blur-sm rounded-full text-purple-200 text-sm mb-8">
            <span className="w-2 h-2 bg-green-400 rounded-full animate-pulse" />
            Powered by AI - 100% Gratis
          </div>
          
          <h1 className="text-5xl md:text-6xl font-bold text-white mb-6 leading-tight">
            Siap Menghadapi
            <span className="block bg-gradient-to-r from-violet-400 via-purple-400 to-pink-400 bg-clip-text text-transparent">Sidang Skripsi?</span>
          </h1>
          
          <p className="text-xl text-purple-200 max-w-2xl mx-auto mb-10">
            Latih kemampuan presentasi dan jawab pertanyaan penguji dengan AI yang mensimulasikan berbagai karakter dosen penguji.
          </p>

          <div className="flex flex-col sm:flex-row gap-4 justify-center">
            <Link href="/simulation" className="px-8 py-4 bg-gradient-to-r from-violet-500 to-purple-600 text-white text-lg font-semibold rounded-xl hover:opacity-90 transition-all shadow-lg shadow-purple-500/25">🚀 Mulai Simulasi Gratis</Link>
            <Link href="/bank-soal" className="px-8 py-4 bg-white/10 backdrop-blur-sm text-white text-lg font-semibold rounded-xl hover:bg-white/20 transition-all border border-white/20">📚 Lihat Bank Soal</Link>
          </div>
        </section>

        <section className="max-w-4xl mx-auto px-4 pb-16">
          <div className="grid grid-cols-3 gap-4">
            {stats.map((stat) => (
              <div key={stat.label} className="text-center p-6 bg-white/5 backdrop-blur-sm rounded-2xl border border-white/10">
                <div className="text-3xl mb-2">{stat.icon}</div>
                <div className="text-3xl font-bold text-white">{stat.value}</div>
                <div className="text-sm text-purple-300">{stat.label}</div>
              </div>
            ))}
          </div>
        </section>

        <section className="max-w-7xl mx-auto px-4 pb-20">
          <h2 className="text-3xl font-bold text-white text-center mb-4">Fitur Lengkap untuk Persiapan Sidang</h2>
          <p className="text-purple-300 text-center mb-12 max-w-2xl mx-auto">Semua yang kamu butuhkan untuk mempersiapkan sidang skripsi/tesis dalam satu platform</p>
          
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
            {features.map((feature) => (
              <Link key={feature.href} href={feature.href} className="group relative bg-white/5 backdrop-blur-sm rounded-2xl border border-white/10 overflow-hidden hover:border-purple-500/50 transition-all duration-300">
                <div className={`absolute inset-0 bg-gradient-to-br ${feature.gradient} opacity-0 group-hover:opacity-10 transition-opacity`} />
                <div className="p-6">
                  <div className={`w-14 h-14 bg-gradient-to-br ${feature.gradient} rounded-xl flex items-center justify-center text-2xl mb-4 shadow-lg`}>{feature.icon}</div>
                  <h3 className="text-xl font-semibold text-white mb-2 group-hover:text-purple-300 transition-colors">{feature.title}</h3>
                  <p className="text-purple-300 text-sm leading-relaxed">{feature.description}</p>
                </div>
                <div className="px-6 pb-6">
                  <span className="text-purple-400 text-sm font-medium group-hover:text-purple-300 transition-colors">Mulai →</span>
                </div>
              </Link>
            ))}
          </div>
        </section>

        <section id="tutorial" className="max-w-4xl mx-auto px-4 pb-20">
          <div className="bg-gradient-to-r from-cyan-500/10 to-blue-500/10 backdrop-blur-sm rounded-3xl border border-cyan-500/30 p-8">
            <h2 className="text-2xl font-bold text-white mb-2 flex items-center gap-3">
              <span className="text-3xl">🔑</span>
              Cara Mendapatkan API Key (Gratis)
            </h2>
            <p className="text-cyan-200 mb-6">Ikuti langkah mudah berikut untuk mendapatkan API key gratis dari OpenRouter:</p>
            
            <div className="space-y-4">
              {[
                { step: 1, title: 'Kunjungi OpenRouter', desc: 'Buka website openrouter.ai/keys di browser Anda', link: 'https://openrouter.ai/keys' },
                { step: 2, title: 'Daftar / Login', desc: 'Klik "Sign In" dan login dengan akun Google atau GitHub Anda', link: '' },
                { step: 3, title: 'Buat API Key', desc: 'Klik tombol "Create Key" untuk membuat API key baru', link: '' },
                { step: 4, title: 'Copy API Key', desc: 'Salin API key yang muncul (dimulai dengan sk-or-...)', link: '' },
                { step: 5, title: 'Gunakan di SidangAI', desc: 'Paste API key saat diminta di halaman Simulasi Sidang', link: '' },
              ].map((item) => (
                <div key={item.step} className="flex items-start gap-4 p-4 bg-white/5 rounded-xl border border-white/10">
                  <div className="w-8 h-8 bg-gradient-to-br from-cyan-500 to-blue-600 rounded-full flex items-center justify-center text-white font-bold text-sm flex-shrink-0">{item.step}</div>
                  <div>
                    <h4 className="font-semibold text-white">{item.title}</h4>
                    <p className="text-cyan-200 text-sm">{item.desc}</p>
                    {item.link && <a href={item.link} target="_blank" rel="noopener noreferrer" className="text-cyan-400 text-sm hover:underline mt-1 inline-block">{item.link} →</a>}
                  </div>
                </div>
              ))}
            </div>
            
            <div className="mt-6 p-4 bg-green-500/10 rounded-xl border border-green-500/30">
              <p className="text-green-300 text-sm">💡 <strong>Tips:</strong> OpenRouter menyediakan kredit gratis untuk pengguna baru. Gunakan model gratis seperti Gemini 2.0 Flash atau DeepSeek untuk latihan tanpa biaya!</p>
            </div>
          </div>
        </section>

        <section className="max-w-7xl mx-auto px-4 pb-20">
          <h2 className="text-3xl font-bold text-white text-center mb-4">Kata Mereka yang Sudah Mencoba</h2>
          <p className="text-purple-300 text-center mb-12 max-w-2xl mx-auto">Ribuan mahasiswa sudah terbantu mempersiapkan sidang dengan SidangAI</p>
          
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
            {testimonials.map((testimonial, i) => (
              <div key={i} className="bg-white/5 backdrop-blur-sm rounded-2xl border border-white/10 p-6">
                <div className="flex items-center gap-3 mb-4">
                  <span className="text-4xl">{testimonial.avatar}</span>
                  <div>
                    <h4 className="font-semibold text-white">{testimonial.name}</h4>
                    <p className="text-purple-400 text-xs">{testimonial.university}</p>
                  </div>
                </div>
                <div className="flex gap-1 mb-3">
                  {[...Array(testimonial.rating)].map((_, j) => (<span key={j} className="text-yellow-400">⭐</span>))}
                </div>
                <p className="text-purple-200 text-sm leading-relaxed">&quot;{testimonial.text}&quot;</p>
              </div>
            ))}
          </div>
        </section>

        <section className="max-w-7xl mx-auto px-4 pb-20">
          <div className="bg-white/5 backdrop-blur-sm rounded-3xl border border-white/10 p-8 md:p-12">
            <h2 className="text-3xl font-bold text-white mb-4 text-center">Pilih Dosen Penguji</h2>
            <p className="text-purple-300 mb-8 text-center max-w-2xl mx-auto">Latihan dengan berbagai karakter dosen penguji yang memiliki keahlian dan gaya berbeda</p>
            
            <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-4">
              {personas.map((persona) => (
                <div key={persona.name} className={`p-4 bg-gradient-to-br ${persona.color} rounded-xl border`}>
                  <div className="flex items-start gap-3">
                    <span className="text-4xl">{persona.emoji}</span>
                    <div className="flex-1 min-w-0">
                      <div className="font-semibold text-white text-sm">{persona.name}</div>
                      <div className="text-xs text-purple-300 mt-1">🎯 {persona.expertise}</div>
                      <div className="text-xs text-purple-400 mt-0.5">💬 {persona.style}</div>
                    </div>
                  </div>
                </div>
              ))}
            </div>
            
            <div className="text-center mt-8">
              <Link href="/simulation" className="inline-block px-6 py-3 bg-gradient-to-r from-violet-500 to-purple-600 text-white font-semibold rounded-xl hover:opacity-90 transition-all">Mulai Latihan dengan Dosen Pilihan →</Link>
            </div>
          </div>
        </section>

        <section id="faq" className="max-w-4xl mx-auto px-4 pb-20">
          <h2 className="text-3xl font-bold text-white text-center mb-4">Pertanyaan yang Sering Diajukan</h2>
          <p className="text-purple-300 text-center mb-12">Temukan jawaban untuk pertanyaan umum tentang SidangAI</p>
          
          <div className="space-y-4">
            {faqs.map((faq, i) => (
              <div key={i} className="bg-white/5 backdrop-blur-sm rounded-xl border border-white/10 overflow-hidden">
                <button onClick={() => setOpenFaq(openFaq === i ? null : i)} className="w-full px-6 py-4 flex items-center justify-between text-left">
                  <span className="font-semibold text-white">{faq.question}</span>
                  <span className={`text-purple-400 transition-transform ${openFaq === i ? 'rotate-180' : ''}`}>▼</span>
                </button>
                {openFaq === i && <div className="px-6 pb-4"><p className="text-purple-200 text-sm whitespace-pre-line">{faq.answer}</p></div>}
              </div>
            ))}
          </div>
        </section>

        <section className="max-w-4xl mx-auto px-4 pb-20 text-center">
          <div className="bg-gradient-to-r from-violet-500/20 to-purple-600/20 backdrop-blur-sm rounded-3xl border border-purple-500/30 p-12">
            <h2 className="text-3xl font-bold text-white mb-4">Siap Latihan Sidang?</h2>
            <p className="text-purple-200 mb-8 max-w-xl mx-auto">Mulai sekarang dan tingkatkan kepercayaan diri kamu untuk menghadapi sidang skripsi/tesis.</p>
            <Link href="/simulation" className="inline-block px-8 py-4 bg-gradient-to-r from-violet-500 to-purple-600 text-white text-lg font-semibold rounded-xl hover:opacity-90 transition-all shadow-lg shadow-purple-500/25">Mulai Simulasi Sekarang →</Link>
          </div>
        </section>
      </main>

      <footer className="relative z-10 border-t border-white/10 bg-black/30 backdrop-blur-md">
        <div className="max-w-7xl mx-auto px-4 py-12">
          <div className="grid grid-cols-1 md:grid-cols-4 gap-8 mb-8">
            <div className="md:col-span-1">
              <div className="flex items-center gap-3 mb-4">
                <div className="w-10 h-10 bg-gradient-to-br from-violet-500 to-purple-600 rounded-xl flex items-center justify-center text-xl">🎓</div>
                <span className="text-white font-bold text-xl">SidangAI</span>
              </div>
              <p className="text-purple-300 text-sm mb-4">Platform #1 Latihan Sidang Skripsi Gratis di Indonesia</p>
            </div>
            
            <div>
              <h4 className="font-semibold text-white mb-4">Fitur</h4>
              <div className="space-y-2">
                <Link href="/simulation" className="block text-purple-300 text-sm hover:text-white transition-colors">Simulasi Sidang</Link>
                <Link href="/review" className="block text-purple-300 text-sm hover:text-white transition-colors">Review Dokumen</Link>
                <Link href="/bank-soal" className="block text-purple-300 text-sm hover:text-white transition-colors">Bank Soal</Link>
                <Link href="/history" className="block text-purple-300 text-sm hover:text-white transition-colors">Riwayat</Link>
              </div>
            </div>
            
            <div>
              <h4 className="font-semibold text-white mb-4">Bantuan</h4>
              <div className="space-y-2">
                <a href="#tutorial" className="block text-purple-300 text-sm hover:text-white transition-colors">Cara Dapat API Key</a>
                <a href="#faq" className="block text-purple-300 text-sm hover:text-white transition-colors">FAQ</a>
                <Link href="/personas" className="block text-purple-300 text-sm hover:text-white transition-colors">Kelola Persona</Link>
              </div>
            </div>
            
            <div>
              <h4 className="font-semibold text-white mb-4">Legal</h4>
              <div className="space-y-2">
                <Link href="/privacy" className="block text-purple-300 text-sm hover:text-white transition-colors">Kebijakan Privasi</Link>
                <Link href="/terms" className="block text-purple-300 text-sm hover:text-white transition-colors">Syarat dan Ketentuan</Link>
              </div>
            </div>
          </div>
          
          <div className="border-t border-white/10 pt-8 flex flex-col md:flex-row items-center justify-between gap-4">
            <p className="text-purple-400 text-sm">© 2025 SidangAI. All rights reserved. Developed by <a href="https://meowlabs.id" target="_blank" rel="noopener noreferrer" className="text-purple-300 hover:text-white">Meowlabs.id</a></p>
          </div>
        </div>
      </footer>
    </div>
  );
}
