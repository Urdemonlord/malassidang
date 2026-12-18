'use client';

import Link from 'next/link';

export default function PrivacyPage() {
  return (
    <div className="min-h-screen bg-paper text-ink">

      <header className="border-b border-line bg-paper">
        <div className="max-w-7xl mx-auto px-4 py-4 flex items-center gap-4">
          <Link href="/" className="inline-flex min-h-[44px] items-center pr-2 text-secondary hover:text-ink transition-colors">Kembali</Link>
          <h1 className="text-xl font-bold text-ink">Kebijakan Privasi</h1>
        </div>
      </header>

      <main className="max-w-4xl mx-auto px-4 py-12">
        <div className="bg-surface rounded-[10px] border border-line shadow-subtle p-8">
          <h1 className="text-3xl font-bold text-ink mb-6">Kebijakan Privasi SidangAI</h1>
          <p className="text-secondary mb-8">Terakhir diperbarui: Desember 2026</p>

          <div className="space-y-8 text-secondary">
            <section>
              <h2 className="text-xl font-semibold text-ink mb-3">1. Informasi yang Kami Kumpulkan</h2>
              <p className="mb-3">SidangAI mengumpulkan informasi minimal untuk memberikan layanan terbaik:</p>
              <ul className="list-disc list-inside space-y-2 ml-4">
                <li>Data sesi latihan (disimpan lokal di browser Anda)</li>
                <li>Preferensi pengaturan aplikasi</li>
                <li>Riwayat percakapan dengan AI (disimpan lokal)</li>
              </ul>
            </section>

            <section>
              <h2 className="text-xl font-semibold text-ink mb-3">2. Penyimpanan Data</h2>
              <p className="mb-3">Kami mengutamakan privasi Anda:</p>
              <ul className="list-disc list-inside space-y-2 ml-4">
                <li><strong className="text-ink">Penyimpanan Lokal:</strong> Semua data disimpan di browser Anda menggunakan localStorage</li>
                <li><strong className="text-ink">Mode Gratis:</strong> Isi yang Anda kirim diteruskan ke mesin Meow Labs untuk dijawab AI. Kami tidak menyimpan dokumen atau riwayat Anda di server</li>
                <li><strong className="text-ink">API Key:</strong> API key OpenRouter Anda disimpan secara lokal dan tidak pernah dikirim ke server kami</li>
              </ul>
            </section>

            <section>
              <h2 className="text-xl font-semibold text-ink mb-3">3. Penggunaan Data</h2>
              <p>Data yang dikumpulkan hanya digunakan untuk:</p>
              <ul className="list-disc list-inside space-y-2 ml-4 mt-3">
                <li>Menyediakan fitur simulasi sidang</li>
                <li>Menyimpan riwayat latihan Anda</li>
                <li>Meningkatkan pengalaman pengguna</li>
              </ul>
            </section>

            <section>
              <h2 className="text-xl font-semibold text-ink mb-3">4. Layanan Pihak Ketiga</h2>
              <p className="mb-3">SidangAI menggunakan layanan pihak ketiga:</p>
              <ul className="list-disc list-inside space-y-2 ml-4">
                <li><strong className="text-ink">OpenRouter:</strong> Untuk akses ke model AI. Data percakapan dikirim ke OpenRouter sesuai kebijakan privasi mereka.</li>
                <li><strong className="text-ink">Suara penguji:</strong> Teks pertanyaan penguji dikirim ke server Meow Labs untuk dibuatkan suara, termasuk di mode API key sendiri. Teks itu diteruskan ke layanan text-to-speech untuk disintesis dan tidak disimpan di server kami.</li>
                <li><strong className="text-ink">Rekaman jawaban:</strong> Bila Anda menjawab dengan suara, rekaman jawaban dikirim ke server Meow Labs untuk ditranskrip menjadi teks, lalu diteruskan ke layanan transkripsi. Rekaman dan transkrip tidak disimpan di server kami. Ini berlaku juga di mode API key sendiri.</li>
                <li><strong className="text-ink">Web Speech API:</strong> Hanya sebagai cadangan pengenalan suara bila browser tidak mendukung rekaman, dan suara cadangan bila server suara gagal.</li>
              </ul>
            </section>

            <section>
              <h2 className="text-xl font-semibold text-ink mb-3">5. Keamanan Data</h2>
              <p>Kami menerapkan langkah-langkah keamanan:</p>
              <ul className="list-disc list-inside space-y-2 ml-4 mt-3">
                <li>Koneksi HTTPS untuk semua komunikasi</li>
                <li>Tidak ada penyimpanan data sensitif di server</li>
                <li>Data lokal dapat dihapus kapan saja oleh pengguna</li>
              </ul>
            </section>

            <section>
              <h2 className="text-xl font-semibold text-ink mb-3">6. Hak Pengguna</h2>
              <p>Anda memiliki hak untuk:</p>
              <ul className="list-disc list-inside space-y-2 ml-4 mt-3">
                <li>Mengakses data Anda yang tersimpan di browser</li>
                <li>Menghapus semua data dengan membersihkan localStorage browser</li>
                <li>Tidak menggunakan layanan jika tidak setuju dengan kebijakan ini</li>
              </ul>
            </section>

            <section>
              <h2 className="text-xl font-semibold text-ink mb-3">7. Perubahan Kebijakan</h2>
              <p>Kami dapat memperbarui kebijakan privasi ini sewaktu-waktu. Perubahan akan diumumkan di halaman ini dengan tanggal pembaruan terbaru.</p>
            </section>

            <section>
              <h2 className="text-xl font-semibold text-ink mb-3">8. Kontak</h2>
              <p>Jika Anda memiliki pertanyaan tentang kebijakan privasi ini, silakan hubungi kami melalui:</p>
              <p className="mt-2">Email: <a href="mailto:hello@meowlabs.id" className="text-muted hover:underline">hello@meowlabs.id</a></p>
            </section>
          </div>
        </div>
      </main>
    </div>
  );
}
