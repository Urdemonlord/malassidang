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
  themeColor: '#7c3aed',
};

export const metadata: Metadata = {
  metadataBase: new URL('https://sidangah.meowlabs.id'),
  title: {
    default: 'SidangAI - Platform #1 Latihan Sidang Skripsi Gratis di Indonesia',
    template: '%s | SidangAI',
  },
  description: 'Latihan sidang skripsi dan tesis dengan AI sebagai dosen penguji. Fitur voice call interaktif, berbagai karakter penguji, bank soal lengkap. 100% Gratis!',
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
    title: 'SidangAI - Platform #1 Latihan Sidang Skripsi Gratis di Indonesia',
    description: 'Latihan sidang skripsi dan tesis dengan AI sebagai dosen penguji. Fitur voice call interaktif, berbagai karakter penguji, bank soal lengkap. 100% Gratis!',
    images: [
      {
        url: '/og-image.png',
        width: 1200,
        height: 630,
        alt: 'SidangAI - Latihan Sidang Skripsi dengan AI',
      },
    ],
  },
  twitter: {
    card: 'summary_large_image',
    title: 'SidangAI - Platform #1 Latihan Sidang Skripsi Gratis',
    description: 'Latihan sidang skripsi dengan AI sebagai dosen penguji. Voice call interaktif, bank soal lengkap. 100% Gratis!',
    images: ['/og-image.png'],
    creator: '@meowlabsid',
  },
  icons: {
    icon: [
      { url: '/favicon.ico', sizes: 'any' },
      { url: '/icon.svg', type: 'image/svg+xml' },
    ],
    apple: '/apple-touch-icon.png',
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
        <link rel="apple-touch-icon" href="/apple-touch-icon.png" />
      </head>
      <body className={`${geistSans.variable} ${geistMono.variable} antialiased bg-gray-50`}>
        <AppProvider>{children}</AppProvider>
      </body>
    </html>
  );
}
