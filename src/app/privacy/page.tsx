'use client';

import Link from 'next/link';

export default function PrivacyPage() {
  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-900 via-purple-900 to-slate-900">
      <div className="fixed inset-0 overflow-hidden pointer-events-none">
        <div className="absolute -top-40 -right-40 w-80 h-80 bg-purple-500 rounded-full mix-blend-multiply filter blur-3xl opacity-20 animate-pulse" />
      </div>

      <header className="relative z-10 border-b border-white/10 backdrop-blur-md bg-white/5">
        <div className="max-w-7xl mx-auto px-4 py-4 flex items-center gap-4">
          <Link href="/" className="text-purple-300 hover:text-white transition-colors">← Kembali</Link>
          <h1 className="text-xl font-bold text-white">Kebijakan Privasi</h1>
        </div>
      </header>

      <main className="relative z-10 max-w-4xl mx-auto px-4 py-12">
        <div className="bg-white/5 backdrop-blur-sm rounded-2xl border border-white/10 p-8">
          <h1 className="text-3xl font-bold text-white mb-6">Kebijakan Privasi SidangAI</h1>
          <p className="text-purple-300 mb-8">Terakhir diperbarui: Desember 2025</p>

          <div className="space-y-8 text-purple-200">
            <section>
              <h2 className="text-xl font-semibold text-white mb-3">1. Informasi yang Kami Kumpulkan</h2>
              <p className="mb-3">SidangAI mengumpulkan informasi minimal untuk memberikan layanan terbaik:</p>
              <ul className="list-disc list-inside space-y-2 ml-4">
                <li>Data sesi latihan (disimpan lokal di browser Anda)</li>
                <li>Preferensi pengaturan aplikasi</li>
                <li>Riwayat percakapan dengan AI (disimpan lokal)</li>
              </ul>
            </section>

            <section>
              <h2 className="text-xl font-semibold text-white mb-3">2. Penyimpanan Data</h2>
              <p className="mb-3">Kami mengutamakan privasi Anda:</p>
              <ul className="list-disc list-inside space-y-2 ml-4">
                <li><strong className="text-white">Penyimpanan Lokal:</strong> Semua data disimpan di browser Anda menggunakan localStorage</li>
                <li><strong className="text-white">Tidak Ada Server:</strong> Kami tidak menyimpan dokumen skripsi atau data pribadi Anda di server kami</li>
                <li><strong className="text-white">API Key:</strong> API key OpenRouter Anda disimpan secara lokal dan tidak pernah dikirim ke server kami</li>
              </ul>
            </section>

            <section>
              <h2 className="text-xl font-semibold text-white mb-3">3. Penggunaan Data</h2>
              <p>Data yang dikumpulkan hanya digunakan untuk:</p>
              <ul className="list-disc list-inside space-y-2 ml-4 mt-3">
                <li>Menyediakan fitur simulasi sidang</li>
                <li>Menyimpan riwayat latihan Anda</li>
                <li>Meningkatkan pengalaman pengguna</li>
              </ul>
            </section>

            <section>
              <h2 className="text-xl font-semibold text-white mb-3">4. Layanan Pihak Ketiga</h2>
              <p className="mb-3">SidangAI menggunakan layanan pihak ketiga:</p>
              <ul className="list-disc list-inside space-y-2 ml-4">
                <li><strong className="text-white">OpenRouter:</strong> Untuk akses ke model AI. Data percakapan dikirim ke OpenRouter sesuai kebijakan privasi mereka.</li>
                <li><strong className="text-white">Web Speech API:</strong> Untuk fitur text-to-speech dan speech recognition (diproses oleh browser).</li>
              </ul>
            </section>

            <section>
              <h2 className="text-xl font-semibold text-white mb-3">5. Keamanan Data</h2>
              <p>Kami menerapkan langkah-langkah keamanan:</p>
              <ul className="list-disc list-inside space-y-2 ml-4 mt-3">
                <li>Koneksi HTTPS untuk semua komunikasi</li>
                <li>Tidak ada penyimpanan data sensitif di server</li>
                <li>Data lokal dapat dihapus kapan saja oleh pengguna</li>
              </ul>
            </section>

            <section>
              <h2 className="text-xl font-semibold text-white mb-3">6. Hak Pengguna</h2>
              <p>Anda memiliki hak untuk:</p>
              <ul className="list-disc list-inside space-y-2 ml-4 mt-3">
                <li>Mengakses data Anda yang tersimpan di browser</li>
                <li>Menghapus semua data dengan membersihkan localStorage browser</li>
                <li>Tidak menggunakan layanan jika tidak setuju dengan kebijakan ini</li>
              </ul>
            </section>

            <section>
              <h2 className="text-xl font-semibold text-white mb-3">7. Perubahan Kebijakan</h2>
              <p>Kami dapat memperbarui kebijakan privasi ini sewaktu-waktu. Perubahan akan diumumkan di halaman ini dengan tanggal pembaruan terbaru.</p>
            </section>

            <section>
              <h2 className="text-xl font-semibold text-white mb-3">8. Kontak</h2>
              <p>Jika Anda memiliki pertanyaan tentang kebijakan privasi ini, silakan hubungi kami melalui:</p>
              <p className="mt-2">Email: <a href="mailto:hello@meowlabs.id" className="text-purple-400 hover:underline">hello@meowlabs.id</a></p>
            </section>
          </div>
        </div>
      </main>
    </div>
  );
}
