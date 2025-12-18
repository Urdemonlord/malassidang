'use client';

import Link from 'next/link';

export default function TermsPage() {
  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-900 via-purple-900 to-slate-900">
      <div className="fixed inset-0 overflow-hidden pointer-events-none">
        <div className="absolute -top-40 -right-40 w-80 h-80 bg-purple-500 rounded-full mix-blend-multiply filter blur-3xl opacity-20 animate-pulse" />
      </div>

      <header className="relative z-10 border-b border-white/10 backdrop-blur-md bg-white/5">
        <div className="max-w-7xl mx-auto px-4 py-4 flex items-center gap-4">
          <Link href="/" className="text-purple-300 hover:text-white transition-colors">← Kembali</Link>
          <h1 className="text-xl font-bold text-white">Syarat & Ketentuan</h1>
        </div>
      </header>

      <main className="relative z-10 max-w-4xl mx-auto px-4 py-12">
        <div className="bg-white/5 backdrop-blur-sm rounded-2xl border border-white/10 p-8">
          <h1 className="text-3xl font-bold text-white mb-6">Syarat dan Ketentuan Penggunaan SidangAI</h1>
          <p className="text-purple-300 mb-8">Terakhir diperbarui: Desember 2025</p>

          <div className="space-y-8 text-purple-200">
            <section>
              <h2 className="text-xl font-semibold text-white mb-3">1. Penerimaan Syarat</h2>
              <p>Dengan mengakses dan menggunakan SidangAI, Anda menyetujui untuk terikat dengan syarat dan ketentuan ini. Jika Anda tidak setuju dengan bagian mana pun dari syarat ini, Anda tidak diperkenankan menggunakan layanan kami.</p>
            </section>

            <section>
              <h2 className="text-xl font-semibold text-white mb-3">2. Deskripsi Layanan</h2>
              <p className="mb-3">SidangAI adalah platform latihan sidang skripsi/tesis berbasis AI yang menyediakan:</p>
              <ul className="list-disc list-inside space-y-2 ml-4">
                <li>Simulasi sidang dengan AI sebagai dosen penguji</li>
                <li>Review dokumen skripsi/tesis</li>
                <li>Bank soal pertanyaan sidang</li>
                <li>Fitur voice call untuk latihan interaktif</li>
              </ul>
            </section>

            <section>
              <h2 className="text-xl font-semibold text-white mb-3">3. Persyaratan Penggunaan</h2>
              <p>Untuk menggunakan SidangAI, Anda harus:</p>
              <ul className="list-disc list-inside space-y-2 ml-4 mt-3">
                <li>Memiliki API key dari OpenRouter (gratis)</li>
                <li>Menggunakan browser modern yang mendukung Web Speech API</li>
                <li>Bertanggung jawab atas keamanan API key Anda sendiri</li>
              </ul>
            </section>

            <section>
              <h2 className="text-xl font-semibold text-white mb-3">4. Penggunaan yang Dilarang</h2>
              <p>Anda dilarang menggunakan SidangAI untuk:</p>
              <ul className="list-disc list-inside space-y-2 ml-4 mt-3">
                <li>Kegiatan ilegal atau melanggar hukum</li>
                <li>Menyebarkan konten berbahaya, menyinggung, atau tidak pantas</li>
                <li>Mencoba merusak atau mengganggu layanan</li>
                <li>Menggunakan untuk tujuan komersial tanpa izin</li>
                <li>Melanggar hak kekayaan intelektual pihak lain</li>
              </ul>
            </section>

            <section>
              <h2 className="text-xl font-semibold text-white mb-3">5. Batasan Tanggung Jawab</h2>
              <p className="mb-3">SidangAI disediakan &quot;sebagaimana adanya&quot; tanpa jaminan apapun:</p>
              <ul className="list-disc list-inside space-y-2 ml-4">
                <li>Kami tidak menjamin hasil sidang yang sebenarnya akan sama dengan simulasi</li>
                <li>Kami tidak bertanggung jawab atas keputusan yang diambil berdasarkan latihan di platform ini</li>
                <li>Kami tidak bertanggung jawab atas kerugian yang timbul dari penggunaan layanan</li>
                <li>Ketersediaan layanan bergantung pada layanan pihak ketiga (OpenRouter)</li>
              </ul>
            </section>

            <section>
              <h2 className="text-xl font-semibold text-white mb-3">6. Hak Kekayaan Intelektual</h2>
              <p>Semua konten, desain, dan kode SidangAI adalah milik Meowlabs.id. Anda tidak diperkenankan menyalin, memodifikasi, atau mendistribusikan tanpa izin tertulis.</p>
            </section>

            <section>
              <h2 className="text-xl font-semibold text-white mb-3">7. Konten Pengguna</h2>
              <p>Anda mempertahankan hak atas dokumen skripsi/tesis yang Anda unggah. Dengan mengunggah dokumen, Anda memberikan izin kepada sistem untuk memproses dokumen tersebut untuk keperluan simulasi.</p>
            </section>

            <section>
              <h2 className="text-xl font-semibold text-white mb-3">8. Layanan Pihak Ketiga</h2>
              <p>SidangAI menggunakan layanan pihak ketiga seperti OpenRouter. Penggunaan layanan tersebut tunduk pada syarat dan ketentuan masing-masing penyedia layanan.</p>
            </section>

            <section>
              <h2 className="text-xl font-semibold text-white mb-3">9. Perubahan Layanan</h2>
              <p>Kami berhak untuk mengubah, menangguhkan, atau menghentikan layanan kapan saja tanpa pemberitahuan sebelumnya.</p>
            </section>

            <section>
              <h2 className="text-xl font-semibold text-white mb-3">10. Perubahan Syarat</h2>
              <p>Kami dapat memperbarui syarat dan ketentuan ini sewaktu-waktu. Penggunaan berkelanjutan setelah perubahan berarti Anda menyetujui syarat yang diperbarui.</p>
            </section>

            <section>
              <h2 className="text-xl font-semibold text-white mb-3">11. Hukum yang Berlaku</h2>
              <p>Syarat dan ketentuan ini diatur oleh hukum Republik Indonesia. Setiap sengketa akan diselesaikan melalui pengadilan yang berwenang di Indonesia.</p>
            </section>

            <section>
              <h2 className="text-xl font-semibold text-white mb-3">12. Kontak</h2>
              <p>Untuk pertanyaan tentang syarat dan ketentuan ini:</p>
              <p className="mt-2">Email: <a href="mailto:hello@meowlabs.id" className="text-purple-400 hover:underline">hello@meowlabs.id</a></p>
              <p className="mt-1">Website: <a href="https://meowlabs.id" target="_blank" rel="noopener noreferrer" className="text-purple-400 hover:underline">meowlabs.id</a></p>
            </section>
          </div>
        </div>
      </main>
    </div>
  );
}
