import type { Metadata, Viewport } from 'next';
import localFont from 'next/font/local';
import './globals.css';
import { AppProvider } from '@/lib/context';

const geistSans = localFont({
  src: './fonts/GeistVF.woff',
  variable: '--font-geist-sans',
  weight: '100 900',
});
const geistMono = localFont({
  src: './fonts/GeistMonoVF.woff',
  variable: '--font-geist-mono',
  weight: '100 900',
});

export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
  themeColor: '#F8F8F6',
};

export const metadata: Metadata = {
  metadataBase: new URL('https://sidangah.meowlabs.id'),
  title: {
    default: 'SidangAI - Latihan Sidang Skripsi dengan AI Penguji',
    template: '%s | SidangAI',
  },
  description: 'Latihan sidang skripsi dan tesis dengan AI sebagai dosen penguji. Gratis tanpa API key lewat mesin Meow Labs, atau pakai API key OpenRouter kamu sendiri. Tanpa akun, data tersimpan lokal di browser.',
  keywords: [
    'sidang skripsi',
    'latihan sidang',
    'simulasi sidang',
    'sidang tesis',
    'dosen penguji AI',
    'persiapan sidang',
    'bank soal sidang',
    'sidang online',
    'latihan presentasi skripsi',
    'tips sidang skripsi',
    'pertanyaan sidang',
    'mahasiswa Indonesia',
  ],
  authors: [{ name: 'Meowlabs.id', url: 'https://meowlabs.id' }],
  creator: 'Meowlabs.id',
  publisher: 'Meowlabs.id',
  robots: {
    index: true,
    follow: true,
    googleBot: {
      index: true,
      follow: true,
      'max-video-preview': -1,
      'max-image-preview': 'large',
      'max-snippet': -1,
    },
  },
  openGraph: {
    type: 'website',
    locale: 'id_ID',
    url: 'https://sidangah.meowlabs.id',
    siteName: 'SidangAI',
    title: 'SidangAI - Latihan Sidang Skripsi dengan AI Penguji',
    description: 'Latihan sidang skripsi dan tesis dengan AI sebagai dosen penguji. Gratis tanpa API key lewat mesin Meow Labs, atau pakai API key OpenRouter kamu sendiri. Tanpa akun, data tersimpan lokal di browser.',
  },
  twitter: {
    card: 'summary_large_image',
    title: 'SidangAI - Latihan Sidang Skripsi dengan AI Penguji',
    description: 'Latihan sidang skripsi dengan AI sebagai dosen penguji. Gratis tanpa API key, atau pakai API key OpenRouter kamu sendiri.',
    creator: '@meowlabsid',
  },
  icons: {
    icon: [
      { url: '/favicon.ico', sizes: 'any' },
      { url: '/icon.svg', type: 'image/svg+xml' },
    ],
  },
  manifest: '/manifest.json',
  alternates: {
    canonical: 'https://sidangah.meowlabs.id',
  },
  category: 'education',
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="id">
      <head>
        <link rel="icon" href="/favicon.ico" sizes="any" />
        <link rel="icon" href="/icon.svg" type="image/svg+xml" />
      </head>
      <body className={`${geistSans.variable} ${geistMono.variable} antialiased bg-paper`}>
        <AppProvider>{children}</AppProvider>
      </body>
    </html>
  );
}
