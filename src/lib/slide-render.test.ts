import { describe, expect, it, vi } from 'vitest';
import { drawPresentationSlide, fontStackFor } from './slide-render';
import type { SlideRender } from './slides';

function fakeCtx() {
  const texts: string[] = [];
  const fills: string[] = [];
  const ctx = {
    fillStyle: '',
    strokeStyle: '',
    lineWidth: 1,
    font: '',
    textAlign: 'left',
    textBaseline: 'alphabetic',
    save: vi.fn(),
    restore: vi.fn(),
    beginPath: vi.fn(),
    rect: vi.fn(),
    roundRect: vi.fn(),
    ellipse: vi.fn(),
    moveTo: vi.fn(),
    lineTo: vi.fn(),
    closePath: vi.fn(),
    clip: vi.fn(),
    translate: vi.fn(),
    rotate: vi.fn(),
    scale: vi.fn(),
    fill: vi.fn(() => fills.push(String(ctx.fillStyle))),
    stroke: vi.fn(),
    fillRect: vi.fn(() => fills.push(String(ctx.fillStyle))),
    strokeRect: vi.fn(),
    drawImage: vi.fn(),
    fillText: vi.fn((text: string) => texts.push(text)),
    measureText: vi.fn((text: string) => ({ width: text.length * 10 })),
  };
  return { ctx: ctx as unknown as CanvasRenderingContext2D, texts, fills, raw: ctx };
}

const RENDER: SlideRender = {
  widthEmu: 12192000,
  heightEmu: 6858000,
  background: '#0F2A1D',
  shapes: [
    {
      kind: 'shape',
      geom: 'rect',
      x: 914400,
      y: 457200,
      w: 7315200,
      h: 914400,
      fill: '#4472C4',
      anchor: 'ctr',
      paragraphs: [
        {
          align: 'ctr',
          runs: [
            { text: 'Judul ', sizePt: 32, bold: true, color: '#FFFFFF', font: 'Georgia' },
            { text: 'Asli', sizePt: 32, italic: true, color: '#FFC000' },
          ],
        },
        { bullet: true, runs: [{ text: 'Poin satu', sizePt: 18, color: '#FFFFFF' }] },
      ],
    },
  ],
};

describe('drawPresentationSlide', () => {
  it('menggambar render asli: latar, bentuk, teks, bullet', () => {
    const { ctx, texts, fills } = fakeCtx();
    drawPresentationSlide(ctx, 1280, 720, {
      label: 'Slide 1',
      title: 'Judul Asli',
      bullets: ['Poin satu'],
      render: RENDER,
    });
    expect(fills).toContain('#0F2A1D');
    expect(fills).toContain('#4472C4');
    expect(texts).toContain('Judul');
    expect(texts).toContain('Asli');
    expect(texts).toContain('•');
    expect(texts).toContain('Poin');
    expect(texts).not.toContain('Gladi.');
  });

  it('tanpa render menggambar format Gladi lama', () => {
    const { ctx, texts } = fakeCtx();
    drawPresentationSlide(ctx, 1280, 720, {
      label: 'Latar Belakang',
      title: 'Judul Skripsi',
      bullets: ['Poin pertama'],
    });
    expect(texts).toContain('LATAR BELAKANG');
    expect(texts).toContain('Judul Skripsi');
    expect(texts).toContain('Poin pertama');
    expect(texts).toContain('Gladi.');
  });

  it('memanggil onImagesReady sekali saat gambar selesai dimuat', async () => {
    class FakeImage {
      onload: (() => void) | null = null;
      onerror: (() => void) | null = null;
      set src(_value: string) {
        queueMicrotask(() => this.onload?.());
      }
    }
    vi.stubGlobal('Image', FakeImage);
    try {
      const { ctx, raw } = fakeCtx();
      const onReady = vi.fn();
      const slide = {
        label: 'Slide 1',
        title: 'Foto',
        bullets: [],
        render: {
          ...RENDER,
          shapes: [
            {
              kind: 'picture' as const,
              x: 0,
              y: 0,
              w: 12192000,
              h: 6858000,
              imageDataUrl: 'data:image/png;base64,uji-callback-sekali',
            },
          ],
        },
      };
      drawPresentationSlide(ctx, 1280, 720, slide, onReady);
      expect(onReady).not.toHaveBeenCalled();
      await Promise.resolve();
      await Promise.resolve();
      expect(onReady).toHaveBeenCalledTimes(1);
      // Gambar ulang sesudah termuat tidak memicu callback lagi.
      drawPresentationSlide(ctx, 1280, 720, slide, onReady);
      expect(raw.drawImage).toHaveBeenCalled();
      expect(onReady).toHaveBeenCalledTimes(1);
    } finally {
      vi.unstubAllGlobals();
    }
  });

  it('memetakan typeface ke stack CSS', () => {
    expect(fontStackFor('Georgia')).toContain('serif');
    expect(fontStackFor('Times New Roman')).toContain('serif');
    expect(fontStackFor('Calibri')).toContain('sans-serif');
    expect(fontStackFor(undefined)).toContain('Arial');
  });
});
