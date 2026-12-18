import { ImageResponse } from 'next/og';

export const dynamic = 'force-static';

export const alt = 'SidangAI - Latihan Sidang Skripsi dengan AI';
export const size = { width: 1200, height: 630 };
export const contentType = 'image/png';

export default function OpenGraphImage() {
  return new ImageResponse(
    (
      <div
        style={{
          width: '100%',
          height: '100%',
          display: 'flex',
          flexDirection: 'column',
          justifyContent: 'center',
          padding: '72px',
          background: '#F8F8F6',
          color: '#111111',
          fontFamily: 'sans-serif',
        }}
      >
        <div style={{ display: 'flex', fontSize: 34, fontWeight: 700, marginBottom: 40 }}>
          Sidang<span style={{ color: '#1769FF' }}>AI</span>
        </div>
        <div style={{ display: 'flex', flexDirection: 'column', fontSize: 76, fontWeight: 800, lineHeight: 1.05 }}>
          SIDANG BESOK?
          <br />
          UJI DIRI SEBELUM
          <br />
          <span style={{ color: '#1769FF' }}>DIUJI DOSEN.</span>
        </div>
        <div style={{ fontSize: 28, color: '#666873', marginTop: 36 }}>
          Latihan sidang skripsi dengan AI sebagai dosen penguji. Gratis tanpa API key. Langsung latihan.
        </div>
      </div>
    ),
    size
  );
}
