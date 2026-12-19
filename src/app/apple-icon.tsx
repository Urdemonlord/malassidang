import { ImageResponse } from 'next/og';

export const dynamic = 'force-static';

export const size = { width: 180, height: 180 };
export const contentType = 'image/png';

// Ikon A G voxel, blok sama persis public/logo/gladi-a-icon.svg.
export default function AppleIcon() {
  return new ImageResponse(
    (
      <div style={{ width: '100%', height: '100%', display: 'flex', position: 'relative', background: '#F7F2E4' }}>
        <div style={{ position: 'absolute', left: 55.8, top: 16.2, width: 28.8, height: 28.8, background: '#123B2E' }} />
        <div style={{ position: 'absolute', left: 84.6, top: 16.2, width: 28.8, height: 28.8, background: '#123B2E' }} />
        <div style={{ position: 'absolute', left: 113.4, top: 16.2, width: 28.8, height: 28.8, background: '#123B2E' }} />
        <div style={{ position: 'absolute', left: 27.0, top: 45.0, width: 28.8, height: 28.8, background: '#123B2E' }} />
        <div style={{ position: 'absolute', left: 27.0, top: 73.8, width: 28.8, height: 28.8, background: '#123B2E' }} />
        <div style={{ position: 'absolute', left: 84.6, top: 73.8, width: 28.8, height: 28.8, background: '#123B2E' }} />
        <div style={{ position: 'absolute', left: 113.4, top: 73.8, width: 28.8, height: 28.8, background: '#123B2E' }} />
        <div style={{ position: 'absolute', left: 142.2, top: 73.8, width: 28.8, height: 28.8, background: '#8E2A20' }} />
        <div style={{ position: 'absolute', left: 27.0, top: 102.6, width: 28.8, height: 28.8, background: '#123B2E' }} />
        <div style={{ position: 'absolute', left: 142.2, top: 102.6, width: 28.8, height: 28.8, background: '#123B2E' }} />
        <div style={{ position: 'absolute', left: 55.8, top: 131.4, width: 28.8, height: 28.8, background: '#123B2E' }} />
        <div style={{ position: 'absolute', left: 84.6, top: 131.4, width: 28.8, height: 28.8, background: '#123B2E' }} />
        <div style={{ position: 'absolute', left: 113.4, top: 131.4, width: 28.8, height: 28.8, background: '#123B2E' }} />
        <div style={{ position: 'absolute', left: 46.8, top: 25.2, width: 26.1, height: 26.1, background: '#1E5B4A' }} />
        <div style={{ position: 'absolute', left: 75.6, top: 25.2, width: 26.1, height: 26.1, background: '#1E5B4A' }} />
        <div style={{ position: 'absolute', left: 104.4, top: 25.2, width: 26.1, height: 26.1, background: '#1E5B4A' }} />
        <div style={{ position: 'absolute', left: 18.0, top: 54.0, width: 26.1, height: 26.1, background: '#1E5B4A' }} />
        <div style={{ position: 'absolute', left: 18.0, top: 82.8, width: 26.1, height: 26.1, background: '#1E5B4A' }} />
        <div style={{ position: 'absolute', left: 75.6, top: 82.8, width: 26.1, height: 26.1, background: '#1E5B4A' }} />
        <div style={{ position: 'absolute', left: 104.4, top: 82.8, width: 26.1, height: 26.1, background: '#1E5B4A' }} />
        <div style={{ position: 'absolute', left: 133.2, top: 82.8, width: 26.1, height: 26.1, background: '#C0392B' }} />
        <div style={{ position: 'absolute', left: 18.0, top: 111.6, width: 26.1, height: 26.1, background: '#1E5B4A' }} />
        <div style={{ position: 'absolute', left: 133.2, top: 111.6, width: 26.1, height: 26.1, background: '#1E5B4A' }} />
        <div style={{ position: 'absolute', left: 46.8, top: 140.4, width: 26.1, height: 26.1, background: '#1E5B4A' }} />
        <div style={{ position: 'absolute', left: 75.6, top: 140.4, width: 26.1, height: 26.1, background: '#1E5B4A' }} />
        <div style={{ position: 'absolute', left: 104.4, top: 140.4, width: 26.1, height: 26.1, background: '#1E5B4A' }} />
      </div>
    ),
    size
  );
}
