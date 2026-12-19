import { describe, expect, it, vi } from 'vitest';
import {
  clearSlideImageCache,
  drawPresentationSlide,
  fontStackFor,
  slideImageCacheStats,
  SLIDE_IMAGE_CACHE_MAX_ENTRIES,
} from './slide-render';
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

describe('temuan pakem PR #22 renderer', () => {
  class FakeImage {
    static instances: FakeImage[] = [];
    onload: (() => void) | null = null;
    onerror: (() => void) | null = null;
    naturalWidth = 1000;
    naturalHeight = 500;
    width = 1000;
    height = 500;
    removedSrc = false;
    private currentSrc = '';
    constructor() {
      FakeImage.instances.push(this);
    }
    set src(value: string) {
      this.currentSrc = value;
      if (value) queueMicrotask(() => this.onload?.());
    }
    get src() {
      return this.currentSrc;
    }
    removeAttribute(name: string) {
      if (name === 'src') this.removedSrc = true;
    }
  }

  const pictureSlide = (dataUrl: string, extra: object = {}) => ({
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
          imageDataUrl: dataUrl,
          ...extra,
        },
      ],
    },
  });

  it('cache gambar dibatasi entri, yang lama dilepas, clear antar upload', async () => {
    FakeImage.instances = [];
    vi.stubGlobal('Image', FakeImage);
    try {
      clearSlideImageCache();
      const { ctx } = fakeCtx();
      for (let i = 0; i < SLIDE_IMAGE_CACHE_MAX_ENTRIES + 5; i++) {
        drawPresentationSlide(ctx, 1280, 720, pictureSlide(`data:image/png;base64,gambar-${i}`));
      }
      await Promise.resolve();
      expect(slideImageCacheStats().entries).toBeLessThanOrEqual(SLIDE_IMAGE_CACHE_MAX_ENTRIES);
      // Gambar tertua sudah dievakuasi dan bitmapnya dilepas.
      expect(FakeImage.instances[0].removedSrc).toBe(true);
      expect(FakeImage.instances[0].src).toBe('');

      clearSlideImageCache();
      expect(slideImageCacheStats()).toEqual({ entries: 0, bytes: 0 });
      const last = FakeImage.instances[FakeImage.instances.length - 1];
      expect(last.removedSrc).toBe(true);
      expect(last.src).toBe('');
    } finally {
      clearSlideImageCache();
      vi.unstubAllGlobals();
    }
  });

  it('crop digambar dari rect sumber, flip mencerminkan gambar', async () => {
    FakeImage.instances = [];
    vi.stubGlobal('Image', FakeImage);
    try {
      clearSlideImageCache();
      const { ctx, raw } = fakeCtx();
      const slide = pictureSlide('data:image/png;base64,crop-flip', {
        flipH: true,
        imageCrop: { left: 0.25, top: 0.1, right: 0.05, bottom: 0.2 },
      });
      drawPresentationSlide(ctx, 1280, 720, slide);
      await Promise.resolve();
      await Promise.resolve();
      drawPresentationSlide(ctx, 1280, 720, slide);
      expect(raw.scale).toHaveBeenCalledWith(-1, 1);
      // Sumber 1000x500 dipotong kiri 250, atas 50, lebar 700, tinggi 350.
      const cropped = raw.drawImage.mock.calls.find((call: unknown[]) => call.length === 9);
      expect(cropped?.slice(1, 5)).toEqual([250, 50, 700, 350]);
    } finally {
      clearSlideImageCache();
      vi.unstubAllGlobals();
    }
  });
});
