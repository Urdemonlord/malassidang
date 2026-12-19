/**
 * Renderer slide PPTX setia-asli ke canvas.
 *
 * Bila slide membawa render dari parser PPTX, latar, bentuk,
 * gambar, dan teks digambar pada posisi aslinya, diskala contain
 * ke canvas. Bila tidak ada, format Gladi lama yang digambar:
 * label, judul, poin, dan tanda Gladi.
 */

import type {
  SlideImageCrop,
  SlideRender,
  SlideRenderParagraph,
  SlideRenderRun,
  SlideRenderShape,
} from './slides';

export interface DrawableSlide {
  label: string;
  title: string;
  bullets: string[];
  render?: SlideRender;
}

const EMU_PER_POINT = 12700;

// ---------------------------------------------------------------- gambar

interface ImageEntry {
  img: HTMLImageElement;
  loaded: boolean;
  failed: boolean;
  waiters: Set<() => void>;
  /** Panjang data URL, dipakai membatasi total ukuran cache. */
  size: number;
}

/**
 * Cache gambar slide dibatasi entri dan total ukuran. Deck lama
 * tidak menahan bitmap di memori sesudah upload deck baru:
 * clearSlideImageCache dipanggil tiap upload PPT baru.
 */
export const SLIDE_IMAGE_CACHE_MAX_ENTRIES = 40;
export const SLIDE_IMAGE_CACHE_MAX_BYTES = 32 * 1024 * 1024;

const imageCache = new Map<string, ImageEntry>();
let imageCacheBytes = 0;

function releaseImageEntry(entry: ImageEntry): void {
  entry.img.onload = null;
  entry.img.onerror = null;
  // Lepas bitmap: kosongkan src sesudah handler dicabut.
  try {
    entry.img.removeAttribute?.('src');
  } catch {
    // Abaikan, entri tetap dibuang dari cache.
  }
  entry.img.src = '';
  const waiters = [...entry.waiters];
  entry.waiters.clear();
  waiters.forEach((waiter) => waiter());
}

/** Buang semua gambar cache dan lepas bitmapnya. Antar upload PPT. */
export function clearSlideImageCache(): void {
  for (const entry of imageCache.values()) releaseImageEntry(entry);
  imageCache.clear();
  imageCacheBytes = 0;
}

/** Keadaan cache untuk tes dan diagnosis. */
export function slideImageCacheStats(): { entries: number; bytes: number } {
  return { entries: imageCache.size, bytes: imageCacheBytes };
}

function evictImageCache(keepKey: string): void {
  // Map menjaga urutan sisip, getImage memindah yang dipakai ke
  // ekor. Buang dari kepala, yang paling lama tidak dipakai.
  for (const [key, entry] of imageCache) {
    if (
      imageCache.size <= SLIDE_IMAGE_CACHE_MAX_ENTRIES &&
      imageCacheBytes <= SLIDE_IMAGE_CACHE_MAX_BYTES
    ) {
      break;
    }
    if (key === keepKey) continue;
    imageCache.delete(key);
    imageCacheBytes -= entry.size;
    releaseImageEntry(entry);
  }
}

/**
 * Ambil gambar dari cache. Bila belum termuat, onReady dipanggil
 * sekali saat gambar selesai dimuat atau gagal, supaya pemanggil
 * menggambar ulang. Gambar gagal tidak dicoba lagi.
 */
function getImage(dataUrl: string, onReady: () => void): HTMLImageElement | undefined {
  if (typeof Image === 'undefined') return undefined;
  let entry = imageCache.get(dataUrl);
  if (entry) {
    // Tandai baru dipakai, urutan LRU.
    imageCache.delete(dataUrl);
    imageCache.set(dataUrl, entry);
  }
  if (!entry) {
    const img = new Image();
    entry = { img, loaded: false, failed: false, waiters: new Set(), size: dataUrl.length };
    imageCache.set(dataUrl, entry);
    imageCacheBytes += entry.size;
    evictImageCache(dataUrl);
    const settle = (ok: boolean) => {
      if (!entry || entry.loaded || entry.failed) return;
      entry.loaded = ok;
      entry.failed = !ok;
      const waiters = [...entry.waiters];
      entry.waiters.clear();
      waiters.forEach((waiter) => waiter());
    };
    img.onload = () => settle(true);
    img.onerror = () => settle(false);
    img.src = dataUrl;
  }
  if (entry.loaded) return entry.img;
  if (!entry.failed) entry.waiters.add(onReady);
  return undefined;
}

// ---------------------------------------------------------------- font

const SERIF_FONTS = [
  'georgia',
  'times',
  'garamond',
  'cambria',
  'book antiqua',
  'palatino',
  'century',
  'baskerville',
  'didot',
  'playfair',
  'merriweather',
  'libre baskerville',
  'source serif',
  'noto serif',
  'serif',
];

const MONO_FONTS = ['courier', 'consolas', 'menlo', 'monaco', 'mono'];

/** Typeface PPT dipetakan ke stack CSS yang masuk akal. */
export function fontStackFor(typeface: string | undefined): string {
  if (!typeface) return 'Arial, Helvetica, sans-serif';
  const name = typeface.trim();
  const lower = name.toLowerCase();
  const quoted = `"${name.replace(/"/g, '')}"`;
  if (MONO_FONTS.some((mono) => lower.includes(mono))) {
    return `${quoted}, "Courier New", monospace`;
  }
  if (SERIF_FONTS.some((serif) => lower.includes(serif))) {
    return `${quoted}, Georgia, "Times New Roman", serif`;
  }
  return `${quoted}, Arial, Helvetica, sans-serif`;
}

function runFont(run: SlideRenderRun, pxPerPoint: number): string {
  const sizePx = Math.max(1, (run.sizePt ?? 18) * pxPerPoint);
  const style = run.italic ? 'italic ' : '';
  const weight = run.bold ? '700 ' : '';
  return `${style}${weight}${sizePx}px ${fontStackFor(run.font)}`;
}

// ---------------------------------------------------------------- bentuk

function polygonPath(
  ctx: CanvasRenderingContext2D,
  points: [number, number][],
  w: number,
  h: number
): void {
  ctx.beginPath();
  points.forEach(([px, py], index) => {
    const x = -w / 2 + px * w;
    const y = -h / 2 + py * h;
    if (index === 0) ctx.moveTo(x, y);
    else ctx.lineTo(x, y);
  });
  ctx.closePath();
}

function starPoints(spikes: number): [number, number][] {
  const points: [number, number][] = [];
  for (let i = 0; i < spikes * 2; i++) {
    const radius = i % 2 === 0 ? 0.5 : 0.22;
    const angle = (i / (spikes * 2)) * Math.PI * 2 - Math.PI / 2;
    points.push([0.5 + Math.cos(angle) * radius, 0.5 + Math.sin(angle) * radius]);
  }
  return points;
}

/** Jalur geometri preset, didekati untuk yang umum. Koordinat berpusat. */
function shapePath(ctx: CanvasRenderingContext2D, geom: string | undefined, w: number, h: number): void {
  const x = -w / 2;
  const y = -h / 2;
  switch (geom) {
    case 'ellipse':
    case 'oval':
    case 'circle':
    case 'arc':
    case 'blockArc':
    case 'chord':
    case 'pie':
      ctx.beginPath();
      ctx.ellipse(0, 0, w / 2, h / 2, 0, 0, Math.PI * 2);
      break;
    case 'donut':
      ctx.beginPath();
      ctx.ellipse(0, 0, w / 2, h / 2, 0, 0, Math.PI * 2);
      ctx.ellipse(0, 0, w / 4, h / 4, 0, 0, Math.PI * 2, true);
      break;
    case 'roundRect':
    case 'round1Rect':
    case 'round2SameRect':
    case 'round2DiagRect':
    case 'snipRoundRect': {
      const radius = Math.min(w, h) * 0.12;
      ctx.beginPath();
      ctx.roundRect(x, y, w, h, radius);
      break;
    }
    case 'triangle':
    case 'isoscelesTriangle':
      polygonPath(ctx, [[0.5, 0], [1, 1], [0, 1]], w, h);
      break;
    case 'rtTriangle':
      polygonPath(ctx, [[0, 0], [1, 1], [0, 1]], w, h);
      break;
    case 'diamond':
      polygonPath(ctx, [[0.5, 0], [1, 0.5], [0.5, 1], [0, 0.5]], w, h);
      break;
    case 'pentagon':
    case 'homePlate':
      polygonPath(ctx, [[0, 0], [0.72, 0], [1, 0.5], [0.72, 1], [0, 1]], w, h);
      break;
    case 'chevron':
      polygonPath(ctx, [[0, 0], [0.72, 0], [1, 0.5], [0.72, 1], [0, 1], [0.28, 0.5]], w, h);
      break;
    case 'rightArrow':
      polygonPath(ctx, [[0, 0.3], [0.62, 0.3], [0.62, 0], [1, 0.5], [0.62, 1], [0.62, 0.7], [0, 0.7]], w, h);
      break;
    case 'leftArrow':
      polygonPath(ctx, [[1, 0.3], [0.38, 0.3], [0.38, 0], [0, 0.5], [0.38, 1], [0.38, 0.7], [1, 0.7]], w, h);
      break;
    case 'upArrow':
      polygonPath(ctx, [[0.3, 1], [0.3, 0.38], [0, 0.38], [0.5, 0], [1, 0.38], [0.7, 0.38], [0.7, 1]], w, h);
      break;
    case 'downArrow':
      polygonPath(ctx, [[0.3, 0], [0.3, 0.62], [0, 0.62], [0.5, 1], [1, 0.62], [0.7, 0.62], [0.7, 0]], w, h);
      break;
    case 'hexagon':
      polygonPath(ctx, [[0.25, 0], [0.75, 0], [1, 0.5], [0.75, 1], [0.25, 1], [0, 0.5]], w, h);
      break;
    case 'octagon':
      polygonPath(ctx, [[0.3, 0], [0.7, 0], [1, 0.3], [1, 0.7], [0.7, 1], [0.3, 1], [0, 0.7], [0, 0.3]], w, h);
      break;
    case 'parallelogram':
      polygonPath(ctx, [[0.22, 0], [1, 0], [0.78, 1], [0, 1]], w, h);
      break;
    case 'trapezoid':
      polygonPath(ctx, [[0.22, 0], [0.78, 0], [1, 1], [0, 1]], w, h);
      break;
    case 'plus':
    case 'cross':
      polygonPath(
        ctx,
        [[0.36, 0], [0.64, 0], [0.64, 0.36], [1, 0.36], [1, 0.64], [0.64, 0.64], [0.64, 1], [0.36, 1], [0.36, 0.64], [0, 0.64], [0, 0.36], [0.36, 0.36]],
        w,
        h
      );
      break;
    case 'star4':
      polygonPath(ctx, starPoints(4), w, h);
      break;
    case 'star5':
      polygonPath(ctx, starPoints(5), w, h);
      break;
    case 'star6':
      polygonPath(ctx, starPoints(6), w, h);
      break;
    case 'line':
    case 'straightConnector1':
    case 'bentConnector2':
    case 'bentConnector3':
    case 'curvedConnector2':
    case 'curvedConnector3':
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.lineTo(x + w, y + h);
      break;
    default:
      ctx.beginPath();
      ctx.rect(x, y, w, h);
      break;
  }
}

const LINE_GEOMS = new Set([
  'line',
  'straightConnector1',
  'bentConnector2',
  'bentConnector3',
  'curvedConnector2',
  'curvedConnector3',
]);

// ---------------------------------------------------------------- teks

interface TextToken {
  text: string;
  run: SlideRenderRun;
  width: number;
  spaceAfter: number;
}

interface TextLine {
  tokens: TextToken[];
  width: number;
  height: number;
  fontPx: number;
}

function tokenizeParagraph(
  ctx: CanvasRenderingContext2D,
  paragraph: SlideRenderParagraph,
  pxPerPoint: number
): TextToken[][] {
  // Pisah per baris paksa dulu, lalu per kata lintas run.
  const segments: TextToken[][] = [[]];
  for (const run of paragraph.runs) {
    ctx.font = runFont(run, pxPerPoint);
    const parts = run.text.split('\n');
    parts.forEach((part, partIndex) => {
      if (partIndex > 0) segments.push([]);
      const words = part.split(/(\s+)/).filter((piece) => piece !== '');
      for (const piece of words) {
        if (/^\s+$/.test(piece)) {
          const segment = segments[segments.length - 1];
          const last = segment[segment.length - 1];
          if (last) last.spaceAfter += ctx.measureText(piece).width;
          continue;
        }
        segments[segments.length - 1].push({
          text: piece,
          run,
          width: ctx.measureText(piece).width,
          spaceAfter: 0,
        });
      }
    });
  }
  return segments;
}

function breakLongToken(
  ctx: CanvasRenderingContext2D,
  token: TextToken,
  maxWidth: number,
  pxPerPoint: number
): TextToken[] {
  if (token.width <= maxWidth || token.text.length <= 1) return [token];
  ctx.font = runFont(token.run, pxPerPoint);
  const pieces: TextToken[] = [];
  let current = '';
  for (const char of token.text) {
    const test = current + char;
    if (current && ctx.measureText(test).width > maxWidth) {
      pieces.push({ ...token, text: current, width: ctx.measureText(current).width, spaceAfter: 0 });
      current = char;
    } else {
      current = test;
    }
  }
  if (current) {
    pieces.push({ ...token, text: current, width: ctx.measureText(current).width, spaceAfter: token.spaceAfter });
  }
  return pieces;
}

function layoutParagraph(
  ctx: CanvasRenderingContext2D,
  paragraph: SlideRenderParagraph,
  maxWidth: number,
  pxPerPoint: number
): TextLine[] {
  const lines: TextLine[] = [];
  const fallbackPx = 18 * pxPerPoint;
  for (const segment of tokenizeParagraph(ctx, paragraph, pxPerPoint)) {
    if (segment.length === 0) {
      lines.push({ tokens: [], width: 0, height: fallbackPx * 1.2, fontPx: fallbackPx });
      continue;
    }
    let current: TextToken[] = [];
    let currentWidth = 0;
    const flush = () => {
      if (current.length === 0) return;
      const fontPx = Math.max(...current.map((t) => (t.run.sizePt ?? 18) * pxPerPoint));
      const width = current.reduce((sum, t) => sum + t.width, 0) +
        current.slice(0, -1).reduce((sum, t) => sum + t.spaceAfter, 0);
      lines.push({
        tokens: current,
        width,
        height: fontPx * (paragraph.lineSpacing ?? 1.2),
        fontPx,
      });
      current = [];
      currentWidth = 0;
    };
    for (const rawToken of segment) {
      for (const token of breakLongToken(ctx, rawToken, maxWidth, pxPerPoint)) {
        const needed = (current.length > 0 ? current[current.length - 1].spaceAfter : 0) + token.width;
        if (current.length > 0 && currentWidth + needed > maxWidth) flush();
        if (current.length > 0) currentWidth += current[current.length - 1].spaceAfter;
        current.push(token);
        currentWidth += token.width;
      }
    }
    flush();
  }
  return lines;
}

function drawShapeText(
  ctx: CanvasRenderingContext2D,
  shape: SlideRenderShape,
  w: number,
  h: number,
  pxPerPoint: number
): void {
  const paragraphs = shape.paragraphs ?? [];
  if (paragraphs.length === 0) return;
  const insetX = Math.min(91440 * (pxPerPoint / EMU_PER_POINT), w * 0.2);
  const insetY = Math.min(45720 * (pxPerPoint / EMU_PER_POINT), h * 0.2);

  interface LaidParagraph {
    paragraph: SlideRenderParagraph;
    lines: TextLine[];
    indent: number;
    bulletWidth: number;
    height: number;
  }
  const laid: LaidParagraph[] = paragraphs.map((paragraph) => {
    const level = paragraph.level ?? 0;
    const firstSizePx = (paragraph.runs[0]?.sizePt ?? 18) * pxPerPoint;
    const indent = level * firstSizePx * 1.1;
    const bulletWidth = paragraph.bullet ? firstSizePx * 0.9 : 0;
    const maxWidth = Math.max(8, w - insetX * 2 - indent - bulletWidth);
    const lines = layoutParagraph(ctx, paragraph, maxWidth, pxPerPoint);
    const height =
      (paragraph.spaceBeforePt ?? 0) * pxPerPoint +
      lines.reduce((sum, line) => sum + line.height, 0) +
      (paragraph.spaceAfterPt ?? 0) * pxPerPoint;
    return { paragraph, lines, indent, bulletWidth, height };
  });

  const totalHeight = laid.reduce((sum, item) => sum + item.height, 0);
  let y = -h / 2 + insetY;
  if (shape.anchor === 'ctr') y = -totalHeight / 2;
  else if (shape.anchor === 'b') y = h / 2 - insetY - totalHeight;

  ctx.textAlign = 'left';
  ctx.textBaseline = 'alphabetic';
  for (const item of laid) {
    y += (item.paragraph.spaceBeforePt ?? 0) * pxPerPoint;
    const textLeft = -w / 2 + insetX + item.indent + item.bulletWidth;
    const textWidth = Math.max(8, w - insetX * 2 - item.indent - item.bulletWidth);
    item.lines.forEach((line, lineIndex) => {
      const baseline = y + line.fontPx * 0.92;
      if (item.paragraph.bullet && lineIndex === 0 && line.tokens.length > 0) {
        const firstRun = line.tokens[0].run;
        ctx.font = runFont(firstRun, pxPerPoint);
        ctx.fillStyle = firstRun.color ?? '#000000';
        ctx.fillText('•', -w / 2 + insetX + item.indent, baseline);
      }
      const align = item.paragraph.align ?? 'l';
      let x = textLeft;
      let extraPerGap = 0;
      if (align === 'ctr') x = textLeft + (textWidth - line.width) / 2;
      else if (align === 'r') x = textLeft + textWidth - line.width;
      else if (align === 'just' && lineIndex < item.lines.length - 1 && line.tokens.length > 1) {
        extraPerGap = Math.max(0, textWidth - line.width) / (line.tokens.length - 1);
      }
      line.tokens.forEach((token, tokenIndex) => {
        ctx.font = runFont(token.run, pxPerPoint);
        ctx.fillStyle = token.run.color ?? '#000000';
        ctx.fillText(token.text, x, baseline);
        if (token.run.underline) {
          const underlineY = baseline + line.fontPx * 0.12;
          ctx.strokeStyle = token.run.color ?? '#000000';
          ctx.lineWidth = Math.max(1, line.fontPx * 0.05);
          ctx.beginPath();
          ctx.moveTo(x, underlineY);
          ctx.lineTo(x + token.width, underlineY);
          ctx.stroke();
        }
        x += token.width;
        if (tokenIndex < line.tokens.length - 1) x += token.spaceAfter + extraPerGap;
      });
      y += line.height;
    });
    y += (item.paragraph.spaceAfterPt ?? 0) * pxPerPoint;
  }
}

const ARROW_GEOMS = new Set([
  'rightArrow',
  'leftArrow',
  'upArrow',
  'downArrow',
  'leftRightArrow',
  'upDownArrow',
  'bentArrow',
  'curvedRightArrow',
  'curvedLeftArrow',
  'curvedUpArrow',
  'curvedDownArrow',
  'stripedRightArrow',
  'notchedRightArrow',
]);

/**
 * Gambar dengan crop a:srcRect. Sumber dipotong pecahan tiap sisi,
 * tujuan tetap kotak bentuk. Tanpa crop, gambar utuh.
 */
function drawCroppedImage(
  ctx: CanvasRenderingContext2D,
  img: HTMLImageElement,
  crop: SlideImageCrop | undefined,
  dx: number,
  dy: number,
  dw: number,
  dh: number
): void {
  const naturalW = img.naturalWidth || img.width;
  const naturalH = img.naturalHeight || img.height;
  if (!crop || !naturalW || !naturalH) {
    ctx.drawImage(img, dx, dy, dw, dh);
    return;
  }
  const sx = crop.left * naturalW;
  const sy = crop.top * naturalH;
  const sw = Math.max(1, (1 - crop.left - crop.right) * naturalW);
  const sh = Math.max(1, (1 - crop.top - crop.bottom) * naturalH);
  ctx.drawImage(img, sx, sy, sw, sh, dx, dy, dw, dh);
}

// ---------------------------------------------------------------- render asli

function drawRender(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  render: SlideRender,
  onImagesReady?: () => void
): void {
  const scale = Math.min(width / render.widthEmu, height / render.heightEmu);
  const slideW = render.widthEmu * scale;
  const slideH = render.heightEmu * scale;
  const offsetX = (width - slideW) / 2;
  const offsetY = (height - slideH) / 2;
  const pxPerPoint = EMU_PER_POINT * scale;

  // Latar mengisi sisa canvas di luar slide.
  ctx.fillStyle = render.background ?? '#FFFFFF';
  ctx.fillRect(0, 0, width, height);

  // Callback gambar: sekali, setelah semua gambar tertunda selesai.
  let pending = 0;
  let fired = false;
  const imageReady = () => {
    pending -= 1;
    if (pending <= 0 && !fired && onImagesReady) {
      fired = true;
      onImagesReady();
    }
  };
  const loadImage = (dataUrl: string): HTMLImageElement | undefined => {
    pending += 1;
    let settled = false;
    const img = getImage(dataUrl, () => {
      if (!settled) {
        settled = true;
        imageReady();
      }
    });
    if (img || typeof Image === 'undefined') {
      pending -= 1;
      return img;
    }
    // Gambar gagal yang sudah tercatat tidak menambah penantian.
    const entry = imageCache.get(dataUrl);
    if (entry?.failed) pending -= 1;
    return undefined;
  };

  ctx.save();
  ctx.beginPath();
  ctx.rect(offsetX, offsetY, slideW, slideH);
  ctx.clip();
  ctx.translate(offsetX, offsetY);

  if (render.backgroundImageDataUrl) {
    const bg = loadImage(render.backgroundImageDataUrl);
    if (bg) drawCroppedImage(ctx, bg, render.backgroundImageCrop, 0, 0, slideW, slideH);
  }

  for (const shape of render.shapes) {
    const w = shape.w * scale;
    const h = shape.h * scale;
    if (w <= 0 || h <= 0) continue;
    ctx.save();
    ctx.translate((shape.x + shape.w / 2) * scale, (shape.y + shape.h / 2) * scale);
    if (shape.rotation) ctx.rotate((shape.rotation * Math.PI) / 180);
    // flipH dan flipV untuk gambar, konektor, dan panah. Teks
    // bentuk tidak ikut dicerminkan, tetap terbaca.
    const flipped =
      (shape.flipH || shape.flipV) &&
      (shape.kind === 'picture' || LINE_GEOMS.has(shape.geom ?? '') || ARROW_GEOMS.has(shape.geom ?? ''));
    if (flipped) ctx.scale(shape.flipH ? -1 : 1, shape.flipV ? -1 : 1);

    if (shape.kind === 'picture') {
      const img = shape.imageDataUrl ? loadImage(shape.imageDataUrl) : undefined;
      if (img) {
        if (shape.geom && shape.geom !== 'rect') {
          shapePath(ctx, shape.geom, w, h);
          ctx.clip();
        }
        drawCroppedImage(ctx, img, shape.imageCrop, -w / 2, -h / 2, w, h);
      } else {
        ctx.fillStyle = '#E8E4DA';
        ctx.fillRect(-w / 2, -h / 2, w, h);
        ctx.strokeStyle = '#B8B2A4';
        ctx.lineWidth = 1;
        ctx.strokeRect(-w / 2, -h / 2, w, h);
      }
      if (shape.line) {
        shapePath(ctx, shape.geom, w, h);
        ctx.strokeStyle = shape.line;
        ctx.lineWidth = Math.max(1, (shape.lineWidthPt ?? 1) * pxPerPoint);
        ctx.stroke();
      }
    } else {
      const isLine = LINE_GEOMS.has(shape.geom ?? '');
      shapePath(ctx, shape.geom, w, h);
      if (!isLine && shape.fill) {
        ctx.fillStyle = shape.fill;
        ctx.fill();
      }
      if (shape.imageDataUrl) {
        const img = loadImage(shape.imageDataUrl);
        if (img) {
          ctx.save();
          shapePath(ctx, shape.geom, w, h);
          ctx.clip();
          drawCroppedImage(ctx, img, shape.imageCrop, -w / 2, -h / 2, w, h);
          ctx.restore();
        }
      }
      if (shape.line || isLine) {
        shapePath(ctx, shape.geom, w, h);
        ctx.strokeStyle = shape.line ?? shape.fill ?? '#000000';
        ctx.lineWidth = Math.max(1, (shape.lineWidthPt ?? 1) * pxPerPoint);
        ctx.stroke();
      }
      if (flipped) ctx.scale(shape.flipH ? -1 : 1, shape.flipV ? -1 : 1);
      drawShapeText(ctx, shape, w, h, pxPerPoint);
    }
    ctx.restore();
  }
  ctx.restore();
}

// ---------------------------------------------------------------- format Gladi lama

function wrapGladiText(
  ctx: CanvasRenderingContext2D,
  text: string,
  x: number,
  y: number,
  maxW: number,
  lineH: number,
  maxLines: number
): number {
  const words = String(text || '').split(/\s+/).filter(Boolean);
  let line = '';
  let lines = 0;
  for (const word of words) {
    const test = line ? `${line} ${word}` : word;
    if (ctx.measureText(test).width > maxW && line) {
      ctx.fillText(line, x, y);
      y += lineH;
      lines++;
      if (lines >= maxLines) return y;
      line = word;
    } else {
      line = test;
    }
  }
  if (line && lines < maxLines) {
    ctx.fillText(line, x, y);
    y += lineH;
  }
  return y;
}

/** Format Gladi lama persis, pada koordinat acuan 1280x720. */
function drawGladiFormat(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  slide: DrawableSlide
): void {
  ctx.save();
  ctx.scale(width / 1280, height / 720);
  const w = 1280;
  const h = 720;
  ctx.fillStyle = '#fffdf4';
  ctx.fillRect(0, 0, w, h);
  ctx.fillStyle = '#1e5b4a';
  ctx.fillRect(0, 0, w, 26);
  ctx.fillStyle = '#c0392b';
  ctx.fillRect(0, 26, w, 8);
  ctx.textAlign = 'left';
  ctx.fillStyle = '#6b6250';
  ctx.font = '600 34px Arial, sans-serif';
  ctx.fillText(String(slide.label || '').toUpperCase(), 72, 108);
  ctx.fillStyle = '#1a1a18';
  ctx.font = '700 76px Arial, sans-serif';
  let y = wrapGladiText(ctx, slide.title || 'Sidang Skripsi', 72, 196, w - 144, 88, 2);
  y += 26;
  ctx.font = '44px Arial, sans-serif';
  ctx.fillStyle = '#3d3a33';
  (slide.bullets || []).slice(0, 4).forEach((bullet) => {
    if (y > h - 70) return;
    ctx.fillStyle = '#c0392b';
    ctx.fillRect(72, y - 26, 20, 20);
    ctx.fillStyle = '#3d3a33';
    y = wrapGladiText(ctx, bullet, 124, y, w - 196, 56, 2) + 18;
  });
  ctx.fillStyle = '#1e5b4a';
  ctx.font = '700 36px Arial, sans-serif';
  ctx.fillText('Gladi.', 72, h - 44);
  ctx.restore();
}

/**
 * Gambar satu slide ke canvas. Dengan render, tampilan asli PPT.
 * Tanpa render, format Gladi lama. onImagesReady dipanggil sekali
 * saat semua gambar tertanam selesai dimuat, untuk gambar ulang.
 */
export function drawPresentationSlide(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  slide: DrawableSlide,
  onImagesReady?: () => void
): void {
  if (slide.render && (slide.render.shapes.length > 0 || slide.render.backgroundImageDataUrl)) {
    drawRender(ctx, width, height, slide.render, onImagesReady);
  } else {
    drawGladiFormat(ctx, width, height, slide);
  }
}
