import { ImageResponse } from 'next/og';

export const dynamic = 'force-static';

export const alt = 'Gladi - Latihan Sidang Skripsi dengan AI';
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
          background: '#F7F2E4',
          color: '#111111',
          fontFamily: 'sans-serif',
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', marginBottom: 40 }}>
          <div style={{ display: 'flex', position: 'relative', width: 72, height: 72, marginRight: 18 }}>
          <div style={{ position: 'absolute', left: 22.3, top: 6.5, width: 11.5, height: 11.5, background: '#123B2E' }} />
          <div style={{ position: 'absolute', left: 33.8, top: 6.5, width: 11.5, height: 11.5, background: '#123B2E' }} />
          <div style={{ position: 'absolute', left: 45.4, top: 6.5, width: 11.5, height: 11.5, background: '#123B2E' }} />
          <div style={{ position: 'absolute', left: 10.8, top: 18.0, width: 11.5, height: 11.5, background: '#123B2E' }} />
          <div style={{ position: 'absolute', left: 10.8, top: 29.5, width: 11.5, height: 11.5, background: '#123B2E' }} />
          <div style={{ position: 'absolute', left: 33.8, top: 29.5, width: 11.5, height: 11.5, background: '#123B2E' }} />
          <div style={{ position: 'absolute', left: 45.4, top: 29.5, width: 11.5, height: 11.5, background: '#123B2E' }} />
          <div style={{ position: 'absolute', left: 56.9, top: 29.5, width: 11.5, height: 11.5, background: '#8E2A20' }} />
          <div style={{ position: 'absolute', left: 10.8, top: 41.0, width: 11.5, height: 11.5, background: '#123B2E' }} />
          <div style={{ position: 'absolute', left: 56.9, top: 41.0, width: 11.5, height: 11.5, background: '#123B2E' }} />
          <div style={{ position: 'absolute', left: 22.3, top: 52.6, width: 11.5, height: 11.5, background: '#123B2E' }} />
          <div style={{ position: 'absolute', left: 33.8, top: 52.6, width: 11.5, height: 11.5, background: '#123B2E' }} />
          <div style={{ position: 'absolute', left: 45.4, top: 52.6, width: 11.5, height: 11.5, background: '#123B2E' }} />
          <div style={{ position: 'absolute', left: 18.7, top: 10.1, width: 10.4, height: 10.4, background: '#1E5B4A' }} />
          <div style={{ position: 'absolute', left: 30.2, top: 10.1, width: 10.4, height: 10.4, background: '#1E5B4A' }} />
          <div style={{ position: 'absolute', left: 41.8, top: 10.1, width: 10.4, height: 10.4, background: '#1E5B4A' }} />
          <div style={{ position: 'absolute', left: 7.2, top: 21.6, width: 10.4, height: 10.4, background: '#1E5B4A' }} />
          <div style={{ position: 'absolute', left: 7.2, top: 33.1, width: 10.4, height: 10.4, background: '#1E5B4A' }} />
          <div style={{ position: 'absolute', left: 30.2, top: 33.1, width: 10.4, height: 10.4, background: '#1E5B4A' }} />
          <div style={{ position: 'absolute', left: 41.8, top: 33.1, width: 10.4, height: 10.4, background: '#1E5B4A' }} />
          <div style={{ position: 'absolute', left: 53.3, top: 33.1, width: 10.4, height: 10.4, background: '#C0392B' }} />
          <div style={{ position: 'absolute', left: 7.2, top: 44.6, width: 10.4, height: 10.4, background: '#1E5B4A' }} />
          <div style={{ position: 'absolute', left: 53.3, top: 44.6, width: 10.4, height: 10.4, background: '#1E5B4A' }} />
          <div style={{ position: 'absolute', left: 18.7, top: 56.2, width: 10.4, height: 10.4, background: '#1E5B4A' }} />
          <div style={{ position: 'absolute', left: 30.2, top: 56.2, width: 10.4, height: 10.4, background: '#1E5B4A' }} />
          <div style={{ position: 'absolute', left: 41.8, top: 56.2, width: 10.4, height: 10.4, background: '#1E5B4A' }} />
          </div>
          <div style={{ display: 'flex', fontSize: 44, fontWeight: 800 }}>
            Gladi<span style={{ color: '#C0392B' }}>.</span>
          </div>
        </div>
        <div style={{ display: 'flex', flexDirection: 'column', fontSize: 76, fontWeight: 800, lineHeight: 1.05 }}>
          SIDANG BESOK?
          <br />
          UJI DIRI SEBELUM
          <br />
          <span style={{ color: '#1E5B4A' }}>DIUJI DOSEN.</span>
        </div>
        <div style={{ fontSize: 28, color: '#666873', marginTop: 36 }}>
          Latihan sidang skripsi dengan AI sebagai dosen penguji. Gratis tanpa API key. Langsung latihan.
        </div>
      </div>
    ),
    size
  );
}
