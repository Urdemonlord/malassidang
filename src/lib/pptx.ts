/**
 * Parser .pptx di browser, tanpa server dan tanpa dependensi.
 *
 * PPTX adalah zip berisi XML. Parser ini membaca central directory
 * zip, menginflate entri dengan DecompressionStream bawaan browser.
 * Hasilnya dua lapis: judul dan poin teks untuk penguji, plus
 * render setia-asli (latar, bentuk, gambar, gaya teks) untuk
 * proyektor. XML diurai parser kecil sendiri supaya jalan juga
 * di node untuk tes, tanpa DOMParser.
 */

import type {
  PresentationSlide,
  SlideImageCrop,
  SlideRender,
  SlideRenderParagraph,
  SlideRenderRun,
  SlideRenderShape,
} from './slides';

export const PPTX_MAX_BYTES = 20 * 1024 * 1024;
export const PPTX_MAX_SLIDES = 60;
/** Gambar di atas batas ini dilewati, slide tetap tampil tanpa gambar itu. */
export const PPTX_MAX_IMAGE_BYTES = 6 * 1024 * 1024;
/**
 * Budget total data URL gambar satu deck. Batas per gambar saja
 * tidak cukup: 60 slide bergambar 6 MB bisa menghabiskan memori HP.
 * Gambar yang melewati budget dilewati, dicatat di imageNote slide.
 */
export const PPTX_MAX_TOTAL_IMAGE_DATA_URL_BYTES = 24 * 1024 * 1024;
/** Batas hasil dekompresi satu entri zip, penahan zip bomb. */
export const PPTX_MAX_ENTRY_BYTES = 32 * 1024 * 1024;

const ERR_NOT_PPTX = 'File ini bukan PPTX yang valid. Upload file presentasi .pptx dari PowerPoint atau Google Slides.';
const ERR_EMPTY = 'Tidak ada slide yang terbaca dari PPT ini. Periksa file-nya, atau lanjut tanpa PPT.';

const DEFAULT_SLIDE_WIDTH_EMU = 12192000;
const DEFAULT_SLIDE_HEIGHT_EMU = 6858000;
/** Ukuran slide sah: positif dan tidak absurd. 100 juta EMU sekitar 2,8 meter. */
const MAX_SLIDE_EMU = 100 * 1000 * 1000;

/**
 * Ukuran slide dari sldSz. cx atau cy rusak, nol, negatif, atau
 * absurd berarti pasangan itu dibuang, jatuh ke ukuran standar
 * 16:9. Satu sumbu sah dan satu rusak tidak dicampur.
 */
export function validSlideSize(
  cx: number | undefined,
  cy: number | undefined
): { widthEmu: number; heightEmu: number } {
  const ok = (v: number | undefined): v is number =>
    v !== undefined && Number.isFinite(v) && v > 0 && v <= MAX_SLIDE_EMU;
  if (ok(cx) && ok(cy)) return { widthEmu: cx, heightEmu: cy };
  return { widthEmu: DEFAULT_SLIDE_WIDTH_EMU, heightEmu: DEFAULT_SLIDE_HEIGHT_EMU };
}
const EMU_PER_POINT = 12700;

// ---------------------------------------------------------------- zip

interface ZipEntry {
  name: string;
  method: number;
  compressedSize: number;
  uncompressedSize: number;
  localOffset: number;
}

function readZipEntries(view: DataView, bytes: Uint8Array): ZipEntry[] {
  // End of central directory: tanda tangan 0x06054b50, dicari dari
  // belakang karena komentar zip bisa ada sesudahnya.
  let eocd = -1;
  const minPos = Math.max(0, bytes.length - 22 - 65536);
  for (let i = bytes.length - 22; i >= minPos; i--) {
    if (view.getUint32(i, true) === 0x06054b50) {
      eocd = i;
      break;
    }
  }
  if (eocd === -1) throw new Error(ERR_NOT_PPTX);

  const count = view.getUint16(eocd + 10, true);
  let pos = view.getUint32(eocd + 16, true);
  const decoder = new TextDecoder();
  const entries: ZipEntry[] = [];
  for (let n = 0; n < count; n++) {
    if (pos + 46 > bytes.length || view.getUint32(pos, true) !== 0x02014b50) {
      throw new Error(ERR_NOT_PPTX);
    }
    const method = view.getUint16(pos + 10, true);
    const compressedSize = view.getUint32(pos + 20, true);
    const uncompressedSize = view.getUint32(pos + 24, true);
    const nameLen = view.getUint16(pos + 28, true);
    const extraLen = view.getUint16(pos + 30, true);
    const commentLen = view.getUint16(pos + 32, true);
    const localOffset = view.getUint32(pos + 42, true);
    const name = decoder.decode(bytes.subarray(pos + 46, pos + 46 + nameLen));
    entries.push({ name, method, compressedSize, uncompressedSize, localOffset });
    pos += 46 + nameLen + extraLen + commentLen;
  }
  return entries;
}

/**
 * Inflate dengan batas hasil. Entri yang mengembang melewati
 * maxBytes dibatalkan di tengah jalan, tidak ditunggu sampai
 * selesai mengembang. Ukuran deklarasi zip yang bohong tertangkap
 * di sini, karena pemanggil memberi maxBytes dari deklarasi itu.
 */
export async function inflateRawCapped(data: Uint8Array, maxBytes: number): Promise<Uint8Array> {
  const stream = new DecompressionStream('deflate-raw');
  const writer = stream.writable.getWriter();
  void writer.write(data as BufferSource).catch(() => undefined);
  void writer.close().catch(() => undefined);
  const chunks: Uint8Array[] = [];
  const reader = stream.readable.getReader();
  let total = 0;
  for (;;) {
    const { done, value } = await reader.read();
    if (done) break;
    if (value) {
      total += value.length;
      if (total > maxBytes) {
        await reader.cancel().catch(() => undefined);
        throw new Error(ERR_NOT_PPTX);
      }
      chunks.push(value);
    }
  }
  const out = new Uint8Array(total);
  let offset = 0;
  for (const chunk of chunks) {
    out.set(chunk, offset);
    offset += chunk.length;
  }
  return out;
}

async function readEntry(
  view: DataView,
  bytes: Uint8Array,
  entry: ZipEntry,
  maxEntryBytes: number = PPTX_MAX_ENTRY_BYTES
): Promise<Uint8Array> {
  const pos = entry.localOffset;
  if (pos + 30 > bytes.length || view.getUint32(pos, true) !== 0x04034b50) {
    throw new Error(ERR_NOT_PPTX);
  }
  // Deklarasi ukuran hasil yang sudah melewati batas ditolak
  // sebelum dekompresi mulai, bukan sesudah mengembang.
  if (entry.uncompressedSize > maxEntryBytes) throw new Error(ERR_NOT_PPTX);
  const nameLen = view.getUint16(pos + 26, true);
  const extraLen = view.getUint16(pos + 28, true);
  const start = pos + 30 + nameLen + extraLen;
  if (start + entry.compressedSize > bytes.length) throw new Error(ERR_NOT_PPTX);
  const compressed = bytes.subarray(start, start + entry.compressedSize);
  if (entry.method === 0) {
    if (compressed.length !== entry.uncompressedSize) throw new Error(ERR_NOT_PPTX);
    return compressed;
  }
  if (entry.method === 8) {
    try {
      // Hasil harus persis sebesar deklarasi. Entri bohong yang
      // mengembang lebih besar dibatalkan saat melewati deklarasi.
      const out = await inflateRawCapped(compressed, entry.uncompressedSize);
      if (out.length !== entry.uncompressedSize) throw new Error(ERR_NOT_PPTX);
      return out;
    } catch {
      throw new Error(ERR_NOT_PPTX);
    }
  }
  throw new Error(ERR_NOT_PPTX);
}

// ---------------------------------------------------------------- XML kecil

const XML_ENTITIES: Record<string, string> = {
  amp: '&',
  lt: '<',
  gt: '>',
  quot: '"',
  apos: "'",
};

export function decodeXmlText(text: string): string {
  return text.replace(/&(#x?[0-9a-fA-F]+|[a-z]+);/g, (whole, body: string) => {
    if (body.startsWith('#x') || body.startsWith('#X')) {
      const code = parseInt(body.slice(2), 16);
      return Number.isNaN(code) ? whole : String.fromCodePoint(code);
    }
    if (body.startsWith('#')) {
      const code = parseInt(body.slice(1), 10);
      return Number.isNaN(code) ? whole : String.fromCodePoint(code);
    }
    return XML_ENTITIES[body] ?? whole;
  });
}

interface XmlNode {
  tag: string;
  local: string;
  attrs: Record<string, string>;
  children: XmlNode[];
  text: string;
}

function localName(tag: string): string {
  const colon = tag.indexOf(':');
  return colon === -1 ? tag : tag.slice(colon + 1);
}

/** Parser XML minimal: elemen, atribut, teks, CDATA, komentar. */
export function parseXml(xml: string): XmlNode | null {
  const root: XmlNode = { tag: '#root', local: '#root', attrs: {}, children: [], text: '' };
  const stack: XmlNode[] = [root];
  let i = 0;
  while (i < xml.length) {
    const lt = xml.indexOf('<', i);
    if (lt === -1) {
      stack[stack.length - 1].text += decodeXmlText(xml.slice(i));
      break;
    }
    if (lt > i) stack[stack.length - 1].text += decodeXmlText(xml.slice(i, lt));

    if (xml.startsWith('<!--', lt)) {
      const end = xml.indexOf('-->', lt + 4);
      i = end === -1 ? xml.length : end + 3;
      continue;
    }
    if (xml.startsWith('<![CDATA[', lt)) {
      const end = xml.indexOf(']]>', lt + 9);
      const stop = end === -1 ? xml.length : end;
      stack[stack.length - 1].text += xml.slice(lt + 9, stop);
      i = end === -1 ? xml.length : end + 3;
      continue;
    }
    if (xml.startsWith('<?', lt) || xml.startsWith('<!', lt)) {
      const end = xml.indexOf('>', lt + 2);
      i = end === -1 ? xml.length : end + 1;
      continue;
    }

    // Cari '>' penutup tag, hormati tanda kutip atribut.
    let j = lt + 1;
    let quote = '';
    while (j < xml.length) {
      const ch = xml[j];
      if (quote) {
        if (ch === quote) quote = '';
      } else if (ch === '"' || ch === "'") {
        quote = ch;
      } else if (ch === '>') {
        break;
      }
      j++;
    }
    if (j >= xml.length) break;
    const inside = xml.slice(lt + 1, j);
    i = j + 1;

    if (inside.startsWith('/')) {
      const tag = inside.slice(1).trim();
      for (let s = stack.length - 1; s > 0; s--) {
        if (stack[s].tag === tag) {
          stack.length = s;
          break;
        }
      }
      continue;
    }

    const selfClosing = inside.endsWith('/');
    const body = selfClosing ? inside.slice(0, -1) : inside;
    const spaceAt = body.search(/\s/);
    const tag = (spaceAt === -1 ? body : body.slice(0, spaceAt)).trim();
    if (!tag) continue;
    const attrs: Record<string, string> = {};
    if (spaceAt !== -1) {
      const attrPattern = /([^\s=]+)\s*=\s*(?:"([^"]*)"|'([^']*)')/g;
      let attr: RegExpExecArray | null;
      while ((attr = attrPattern.exec(body.slice(spaceAt))) !== null) {
        attrs[attr[1]] = decodeXmlText(attr[2] ?? attr[3] ?? '');
      }
    }
    const node: XmlNode = { tag, local: localName(tag), attrs, children: [], text: '' };
    stack[stack.length - 1].children.push(node);
    if (!selfClosing) stack.push(node);
  }
  return root.children[0] ?? null;
}

function kids(node: XmlNode | undefined, local: string): XmlNode[] {
  return node ? node.children.filter((c) => c.local === local) : [];
}

function kid(node: XmlNode | undefined, local: string): XmlNode | undefined {
  return node?.children.find((c) => c.local === local);
}

/** Atribut menurut nama lokal, mis. r:embed dicari sebagai embed. */
function attrLocal(node: XmlNode | undefined, local: string): string | undefined {
  if (!node) return undefined;
  if (node.attrs[local] !== undefined) return node.attrs[local];
  for (const key of Object.keys(node.attrs)) {
    if (localName(key) === local) return node.attrs[key];
  }
  return undefined;
}

function numAttr(node: XmlNode | undefined, name: string): number | undefined {
  const raw = node?.attrs[name];
  if (raw === undefined) return undefined;
  const value = Number(raw);
  return Number.isFinite(value) ? value : undefined;
}

function boolAttr(node: XmlNode | undefined, name: string): boolean | undefined {
  const raw = node?.attrs[name];
  if (raw === undefined) return undefined;
  return raw === '1' || raw === 'true';
}

// ---------------------------------------------------------------- teks lama

/** Teks per paragraf dari XML satu slide, urut tampil. */
export function slideParagraphs(xml: string): string[] {
  const paragraphs: string[] = [];
  const paragraphPattern = /<a:p(?:\s[^>]*)?>([\s\S]*?)<\/a:p>/g;
  let match: RegExpExecArray | null;
  while ((match = paragraphPattern.exec(xml)) !== null) {
    const runs: string[] = [];
    const runPattern = /<a:t(?:\s[^>]*)?>([\s\S]*?)<\/a:t>/g;
    let run: RegExpExecArray | null;
    while ((run = runPattern.exec(match[1])) !== null) {
      runs.push(decodeXmlText(run[1]));
    }
    const text = runs.join('').replace(/\s+/g, ' ').trim();
    if (text) paragraphs.push(text);
  }
  return paragraphs;
}

function slideNumber(name: string): number {
  const match = name.match(/slide(\d+)\.xml$/);
  return match ? parseInt(match[1], 10) : 0;
}

interface RelTarget {
  target: string;
  type: string;
}

function parseRels(relsXml: string): Map<string, RelTarget> {
  const root = parseXml(relsXml);
  const map = new Map<string, RelTarget>();
  for (const rel of kids(root ?? undefined, 'Relationship')) {
    const id = rel.attrs.Id;
    const target = rel.attrs.Target;
    if (id && target) map.set(id, { target, type: rel.attrs.Type ?? '' });
  }
  return map;
}

/**
 * Urutan slide asli dari ppt/presentation.xml dan relasinya.
 * Nomor file slide tidak selalu urut tampil. Bila relasi tidak
 * terbaca, jatuh ke urutan nomor file.
 */
export function orderedSlideNames(
  presentationXml: string,
  relsXml: string,
  available: string[]
): string[] {
  const relTargets = parseRels(relsXml);
  const ordered: string[] = [];
  const idPattern = /<p:sldId[^>]*r:id="([^"]+)"/g;
  let id: RegExpExecArray | null;
  while ((id = idPattern.exec(presentationXml)) !== null) {
    const rel = relTargets.get(id[1]);
    if (!rel) continue;
    const name = `ppt/${rel.target.replace(/^\//, '').replace(/^ppt\//, '')}`;
    if (available.includes(name) && !ordered.includes(name)) ordered.push(name);
  }
  if (ordered.length > 0) return ordered;
  return [...available].sort((a, b) => slideNumber(a) - slideNumber(b));
}

/** Selesaikan target relasi relatif terhadap folder pemilik relasi. */
function resolveTarget(baseDir: string, target: string): string {
  if (target.startsWith('/')) return target.slice(1);
  const parts = `${baseDir}/${target}`.split('/');
  const out: string[] = [];
  for (const part of parts) {
    if (part === '' || part === '.') continue;
    if (part === '..') out.pop();
    else out.push(part);
  }
  return out.join('/');
}

function dirOf(path: string): string {
  const slash = path.lastIndexOf('/');
  return slash === -1 ? '' : path.slice(0, slash);
}

function relsPathFor(path: string): string {
  const dir = dirOf(path);
  const base = path.slice(dir.length + 1);
  return `${dir}/_rels/${base}.rels`;
}

// ---------------------------------------------------------------- tema dan warna

const DEFAULT_THEME_COLORS: Record<string, string> = {
  dk1: '#000000',
  lt1: '#FFFFFF',
  dk2: '#44546A',
  lt2: '#E7E6E6',
  accent1: '#4472C4',
  accent2: '#ED7D31',
  accent3: '#A5A5A5',
  accent4: '#FFC000',
  accent5: '#5B9BD5',
  accent6: '#70AD47',
  hlink: '#0563C1',
  folHlink: '#954F72',
};

const SCHEME_ALIASES: Record<string, string> = {
  bg1: 'lt1',
  tx1: 'dk1',
  bg2: 'lt2',
  tx2: 'dk2',
};

interface ThemeInfo {
  colors: Record<string, string>;
  majorFont?: string;
  minorFont?: string;
}

function rawColorValue(node: XmlNode): string | undefined {
  if (node.local === 'srgbClr') return node.attrs.val ? `#${node.attrs.val.toUpperCase()}` : undefined;
  if (node.local === 'sysClr') return node.attrs.lastClr ? `#${node.attrs.lastClr.toUpperCase()}` : undefined;
  return undefined;
}

/** Warna tema dari clrScheme, mis. accent1 ke #4472C4. */
export function parseThemeColors(themeXml: string): Record<string, string> {
  return { ...parseTheme(themeXml).colors };
}

function parseTheme(themeXml: string | undefined): ThemeInfo {
  const colors = { ...DEFAULT_THEME_COLORS };
  const info: ThemeInfo = { colors };
  if (!themeXml) return info;
  const root = parseXml(themeXml);
  if (!root) return info;
  const scheme = findDescendant(root, 'clrScheme');
  for (const entry of scheme?.children ?? []) {
    const colorNode = entry.children[0];
    const value = colorNode ? rawColorValue(colorNode) : undefined;
    if (value) colors[entry.local] = value;
  }
  const major = findDescendant(root, 'majorFont');
  const minor = findDescendant(root, 'minorFont');
  info.majorFont = kid(major, 'latin')?.attrs.typeface || undefined;
  info.minorFont = kid(minor, 'latin')?.attrs.typeface || undefined;
  return info;
}

function findDescendant(node: XmlNode, local: string): XmlNode | undefined {
  for (const child of node.children) {
    if (child.local === local) return child;
    const found = findDescendant(child, local);
    if (found) return found;
  }
  return undefined;
}

interface Rgb {
  r: number;
  g: number;
  b: number;
}

function hexToRgb(hex: string): Rgb | undefined {
  const match = hex.match(/^#?([0-9a-fA-F]{6})$/);
  if (!match) return undefined;
  const value = parseInt(match[1], 16);
  return { r: (value >> 16) & 255, g: (value >> 8) & 255, b: value & 255 };
}

function clamp255(value: number): number {
  return Math.max(0, Math.min(255, Math.round(value)));
}

function rgbToCss(rgb: Rgb, alpha: number): string {
  const r = clamp255(rgb.r);
  const g = clamp255(rgb.g);
  const b = clamp255(rgb.b);
  if (alpha < 1) return `rgba(${r},${g},${b},${Math.max(0, alpha).toFixed(3)})`;
  const hex = (n: number) => n.toString(16).padStart(2, '0').toUpperCase();
  return `#${hex(r)}${hex(g)}${hex(b)}`;
}

function rgbToHsl(rgb: Rgb): { h: number; s: number; l: number } {
  const r = rgb.r / 255;
  const g = rgb.g / 255;
  const b = rgb.b / 255;
  const max = Math.max(r, g, b);
  const min = Math.min(r, g, b);
  const l = (max + min) / 2;
  if (max === min) return { h: 0, s: 0, l };
  const d = max - min;
  const s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
  let h = 0;
  if (max === r) h = ((g - b) / d + (g < b ? 6 : 0)) / 6;
  else if (max === g) h = ((b - r) / d + 2) / 6;
  else h = ((r - g) / d + 4) / 6;
  return { h, s, l };
}

function hslToRgb(h: number, s: number, l: number): Rgb {
  if (s === 0) {
    const v = l * 255;
    return { r: v, g: v, b: v };
  }
  const q = l < 0.5 ? l * (1 + s) : l + s - l * s;
  const p = 2 * l - q;
  const channel = (t: number) => {
    let tt = t;
    if (tt < 0) tt += 1;
    if (tt > 1) tt -= 1;
    if (tt < 1 / 6) return p + (q - p) * 6 * tt;
    if (tt < 1 / 2) return q;
    if (tt < 2 / 3) return p + (q - p) * (2 / 3 - tt) * 6;
    return p;
  };
  return {
    r: channel(h + 1 / 3) * 255,
    g: channel(h) * 255,
    b: channel(h - 1 / 3) * 255,
  };
}

const PRESET_COLORS: Record<string, string> = {
  black: '#000000',
  white: '#FFFFFF',
  red: '#FF0000',
  green: '#008000',
  blue: '#0000FF',
  yellow: '#FFFF00',
  gray: '#808080',
  grey: '#808080',
  orange: '#FFA500',
  purple: '#800080',
};

/**
 * Warna dari elemen srgbClr, sysClr, schemeClr, atau prstClr.
 * tint, shade, lumMod, lumOff, satMod, satOff, dan alpha didekati.
 */
function resolveColorNode(node: XmlNode, theme: ThemeInfo): string | undefined {
  let hex: string | undefined;
  if (node.local === 'schemeClr') {
    const name = node.attrs.val ?? '';
    hex = theme.colors[SCHEME_ALIASES[name] ?? name] ?? (name === 'phClr' ? theme.colors.accent1 : undefined);
  } else if (node.local === 'prstClr') {
    hex = PRESET_COLORS[node.attrs.val ?? ''];
  } else {
    hex = rawColorValue(node);
  }
  if (!hex) return undefined;
  let rgb = hexToRgb(hex);
  if (!rgb) return undefined;
  let alpha = 1;
  for (const transform of node.children) {
    const val = (numAttr(transform, 'val') ?? 0) / 100000;
    if (transform.local === 'tint') {
      rgb = {
        r: rgb.r * val + 255 * (1 - val),
        g: rgb.g * val + 255 * (1 - val),
        b: rgb.b * val + 255 * (1 - val),
      };
    } else if (transform.local === 'shade') {
      rgb = { r: rgb.r * val, g: rgb.g * val, b: rgb.b * val };
    } else if (transform.local === 'lumMod' || transform.local === 'lumOff' || transform.local === 'satMod' || transform.local === 'satOff') {
      const hsl = rgbToHsl(rgb);
      if (transform.local === 'lumMod') hsl.l *= val;
      if (transform.local === 'lumOff') hsl.l += val;
      if (transform.local === 'satMod') hsl.s *= val;
      if (transform.local === 'satOff') hsl.s += val;
      hsl.l = Math.max(0, Math.min(1, hsl.l));
      hsl.s = Math.max(0, Math.min(1, hsl.s));
      rgb = hslToRgb(hsl.h, hsl.s, hsl.l);
    } else if (transform.local === 'alpha') {
      alpha = val;
    }
  }
  return rgbToCss(rgb, alpha);
}

const COLOR_ELEMENTS = new Set(['srgbClr', 'sysClr', 'schemeClr', 'prstClr']);

/** Warna dari wadah seperti solidFill, atau anak warna langsung. */
function colorFromContainer(container: XmlNode | undefined, theme: ThemeInfo): string | undefined {
  if (!container) return undefined;
  if (COLOR_ELEMENTS.has(container.local)) return resolveColorNode(container, theme);
  for (const child of container.children) {
    if (COLOR_ELEMENTS.has(child.local)) return resolveColorNode(child, theme);
  }
  return undefined;
}

type FillResult =
  | { type: 'color'; color: string }
  | { type: 'image'; relId: string; crop?: SlideImageCrop }
  | { type: 'none' }
  | undefined;

/**
 * Crop a:srcRect di dalam blipFill. Nilai PPTX seperseratus ribu
 * persen, 100000 berarti 100 persen. Nilai rusak atau crop yang
 * menghabiskan gambar diabaikan, gambar tampil utuh.
 */
export function parseSrcRect(blipFill: XmlNode | undefined): SlideImageCrop | undefined {
  const srcRect = kid(blipFill, 'srcRect');
  if (!srcRect) return undefined;
  const frac = (name: string) => {
    const value = (numAttr(srcRect, name) ?? 0) / 100000;
    return Number.isFinite(value) ? Math.max(0, Math.min(1, value)) : 0;
  };
  const crop: SlideImageCrop = {
    left: frac('l'),
    top: frac('t'),
    right: frac('r'),
    bottom: frac('b'),
  };
  if (crop.left + crop.right >= 1 || crop.top + crop.bottom >= 1) return undefined;
  if (crop.left === 0 && crop.top === 0 && crop.right === 0 && crop.bottom === 0) return undefined;
  return crop;
}

/** Isi dari solidFill, gradFill, blipFill, patternFill, atau noFill. */
function fillFromParent(parent: XmlNode | undefined, theme: ThemeInfo): FillResult {
  if (!parent) return undefined;
  for (const child of parent.children) {
    if (child.local === 'noFill') return { type: 'none' };
    if (child.local === 'solidFill') {
      const color = colorFromContainer(child, theme);
      return color ? { type: 'color', color } : undefined;
    }
    if (child.local === 'gradFill') {
      // Gradien didekati warna stop pertama.
      const stops = findDescendant(child, 'gsLst');
      for (const stop of kids(stops, 'gs')) {
        const color = colorFromContainer(stop, theme);
        if (color) return { type: 'color', color };
      }
      return undefined;
    }
    if (child.local === 'blipFill') {
      const blip = kid(child, 'blip');
      const relId = attrLocal(blip, 'embed') ?? attrLocal(blip, 'link');
      return relId ? { type: 'image', relId, crop: parseSrcRect(child) } : undefined;
    }
    if (child.local === 'patternFill') {
      const color = colorFromContainer(kid(child, 'fgClr'), theme) ?? colorFromContainer(kid(child, 'bgClr'), theme);
      return color ? { type: 'color', color } : undefined;
    }
  }
  return undefined;
}

// ---------------------------------------------------------------- gaya teks

interface RunStyle {
  sizePt?: number;
  bold?: boolean;
  italic?: boolean;
  underline?: boolean;
  color?: string;
  font?: string;
}

interface LevelStyle {
  style: RunStyle;
  align?: SlideRenderParagraph['align'];
  bullet?: boolean;
}

function resolveTypeface(typeface: string | undefined, theme: ThemeInfo): string | undefined {
  if (!typeface) return undefined;
  if (typeface.startsWith('+mj')) return theme.majorFont;
  if (typeface.startsWith('+mn')) return theme.minorFont;
  return typeface;
}

function styleFromRPr(rPr: XmlNode | undefined, theme: ThemeInfo): RunStyle {
  if (!rPr) return {};
  const style: RunStyle = {};
  const sz = numAttr(rPr, 'sz');
  if (sz !== undefined) style.sizePt = sz / 100;
  const bold = boolAttr(rPr, 'b');
  if (bold !== undefined) style.bold = bold;
  const italic = boolAttr(rPr, 'i');
  if (italic !== undefined) style.italic = italic;
  const underline = rPr.attrs.u;
  if (underline !== undefined) style.underline = underline !== 'none';
  const color = colorFromContainer(kid(rPr, 'solidFill'), theme);
  if (color) style.color = color;
  const latin = kid(rPr, 'latin') ?? kid(rPr, 'ea') ?? kid(rPr, 'cs');
  const font = resolveTypeface(latin?.attrs.typeface, theme);
  if (font) style.font = font;
  return style;
}

function mergeStyle(base: RunStyle, override: RunStyle): RunStyle {
  return { ...base, ...Object.fromEntries(Object.entries(override).filter(([, v]) => v !== undefined)) };
}

function alignFromValue(value: string | undefined): SlideRenderParagraph['align'] {
  if (value === 'l' || value === 'ctr' || value === 'r') return value;
  if (value === 'just' || value === 'dist') return 'just';
  return undefined;
}

function levelStyleFromPPr(pPr: XmlNode | undefined, theme: ThemeInfo): LevelStyle {
  if (!pPr) return { style: {} };
  const result: LevelStyle = {
    style: styleFromRPr(kid(pPr, 'defRPr'), theme),
    align: alignFromValue(pPr.attrs.algn),
  };
  if (kid(pPr, 'buNone')) result.bullet = false;
  else if (kid(pPr, 'buChar') || kid(pPr, 'buAutoNum') || kid(pPr, 'buBlip')) result.bullet = true;
  return result;
}

/** lstStyle per level 0..8 dari txBody atau placeholder layout. */
function parseLstStyle(parent: XmlNode | undefined, theme: ThemeInfo): Map<number, LevelStyle> {
  const map = new Map<number, LevelStyle>();
  const lstStyle = kid(parent, 'lstStyle');
  for (const child of lstStyle?.children ?? []) {
    const match = child.local.match(/^lvl(\d)pPr$/);
    if (match) map.set(parseInt(match[1], 10) - 1, levelStyleFromPPr(child, theme));
  }
  return map;
}

interface TxStyles {
  title: Map<number, LevelStyle>;
  body: Map<number, LevelStyle>;
  other: Map<number, LevelStyle>;
}

function parseTxStyles(masterRoot: XmlNode | undefined, theme: ThemeInfo): TxStyles {
  const txStyles = masterRoot ? findDescendant(masterRoot, 'txStyles') : undefined;
  const read = (name: string) => {
    const map = new Map<number, LevelStyle>();
    for (const child of kid(txStyles, name)?.children ?? []) {
      const match = child.local.match(/^lvl(\d)pPr$/);
      if (match) map.set(parseInt(match[1], 10) - 1, levelStyleFromPPr(child, theme));
    }
    return map;
  };
  return { title: read('titleStyle'), body: read('bodyStyle'), other: read('otherStyle') };
}

function defaultSizeForPlaceholder(type: string | undefined): number | undefined {
  if (type === 'title' || type === 'ctrTitle') return 40;
  if (type === 'subTitle') return 24;
  if (type === 'body') return 24;
  if (type === 'dt' || type === 'ftr' || type === 'sldNum') return 12;
  return undefined;
}

// ---------------------------------------------------------------- transformasi

interface Xfrm {
  x: number;
  y: number;
  w: number;
  h: number;
  rotation: number;
  flipH: boolean;
  flipV: boolean;
  chX?: number;
  chY?: number;
  chW?: number;
  chH?: number;
}

function parseXfrm(node: XmlNode | undefined): Xfrm | undefined {
  if (!node) return undefined;
  const off = kid(node, 'off');
  const ext = kid(node, 'ext');
  const chOff = kid(node, 'chOff');
  const chExt = kid(node, 'chExt');
  const x = numAttr(off, 'x');
  const y = numAttr(off, 'y');
  const w = numAttr(ext, 'cx');
  const h = numAttr(ext, 'cy');
  if (x === undefined || y === undefined || w === undefined || h === undefined) return undefined;
  return {
    x,
    y,
    w,
    h,
    rotation: (numAttr(node, 'rot') ?? 0) / 60000,
    flipH: boolAttr(node, 'flipH') === true,
    flipV: boolAttr(node, 'flipV') === true,
    chX: numAttr(chOff, 'x'),
    chY: numAttr(chOff, 'y'),
    chW: numAttr(chExt, 'cx'),
    chH: numAttr(chExt, 'cy'),
  };
}

/** Matriks afin x' = a x + c y + e, y' = b x + d y + f. */
interface Affine {
  a: number;
  b: number;
  c: number;
  d: number;
  e: number;
  f: number;
}

const IDENTITY: Affine = { a: 1, b: 0, c: 0, d: 1, e: 0, f: 0 };

function composeAffine(outer: Affine, inner: Affine): Affine {
  return {
    a: outer.a * inner.a + outer.c * inner.b,
    b: outer.b * inner.a + outer.d * inner.b,
    c: outer.a * inner.c + outer.c * inner.d,
    d: outer.b * inner.c + outer.d * inner.d,
    e: outer.a * inner.e + outer.c * inner.f + outer.e,
    f: outer.b * inner.e + outer.d * inner.f + outer.f,
  };
}

/** Pemetaan ruang anak grup ke ruang induk lewat chOff dan chExt. */
function groupAffine(xfrm: Xfrm): Affine {
  const chX = xfrm.chX ?? xfrm.x;
  const chY = xfrm.chY ?? xfrm.y;
  const chW = xfrm.chW && xfrm.chW !== 0 ? xfrm.chW : xfrm.w;
  const chH = xfrm.chH && xfrm.chH !== 0 ? xfrm.chH : xfrm.h;
  const scaleX = (xfrm.w / chW) * (xfrm.flipH ? -1 : 1);
  const scaleY = (xfrm.h / chH) * (xfrm.flipV ? -1 : 1);
  const rad = (xfrm.rotation * Math.PI) / 180;
  const cos = Math.cos(rad);
  const sin = Math.sin(rad);
  const a = cos * scaleX;
  const b = sin * scaleX;
  const c = -sin * scaleY;
  const d = cos * scaleY;
  const centerX = xfrm.x + xfrm.w / 2;
  const centerY = xfrm.y + xfrm.h / 2;
  const chCenterX = chX + chW / 2;
  const chCenterY = chY + chH / 2;
  return {
    a,
    b,
    c,
    d,
    e: centerX - (a * chCenterX + c * chCenterY),
    f: centerY - (b * chCenterX + d * chCenterY),
  };
}

interface Placement {
  x: number;
  y: number;
  w: number;
  h: number;
  rotation?: number;
  flipH?: boolean;
  flipV?: boolean;
}

function placeShape(xfrm: Xfrm, affine: Affine): Placement {
  const centerLocalX = xfrm.x + xfrm.w / 2;
  const centerLocalY = xfrm.y + xfrm.h / 2;
  const centerX = affine.a * centerLocalX + affine.c * centerLocalY + affine.e;
  const centerY = affine.b * centerLocalX + affine.d * centerLocalY + affine.f;
  // Matriks efektif bentuk: affine induk, rotasi sendiri, flip
  // sendiri. Diuraikan jadi rotasi plus cermin supaya renderer
  // cukup menggambar dengan rotate lalu scale(-1, 1) atau (1, -1).
  // Flip grup induk ikut terbawa lewat determinan affine.
  const rad = (xfrm.rotation * Math.PI) / 180;
  const cos = Math.cos(rad);
  const sin = Math.sin(rad);
  const sx = xfrm.flipH ? -1 : 1;
  const sy = xfrm.flipV ? -1 : 1;
  const local: Affine = { a: cos * sx, b: sin * sx, c: -sin * sy, d: cos * sy, e: 0, f: 0 };
  const m = composeAffine(affine, local);
  const w = Math.abs(xfrm.w) * Math.hypot(m.a, m.b);
  const h = Math.abs(xfrm.h) * Math.hypot(m.c, m.d);
  let rotation = (Math.atan2(m.b, m.a) * 180) / Math.PI;
  rotation = ((rotation % 360) + 360) % 360;
  // Determinan negatif berarti ada cermin. Ditulis sebagai flipV
  // sesudah rotasi, setara matriks yang sama untuk gambar dan garis.
  const mirrored = m.a * m.d - m.b * m.c < 0;
  return {
    x: centerX - w / 2,
    y: centerY - h / 2,
    w,
    h,
    rotation: Math.abs(rotation) > 0.01 && Math.abs(rotation - 360) > 0.01 ? rotation : undefined,
    flipV: mirrored || undefined,
  };
}

// ---------------------------------------------------------------- konteks render

export type SlideRenderSource = 'slide' | 'layout' | 'master';

export interface SlideRenderOptions {
  widthEmu?: number;
  heightEmu?: number;
  /** XML ppt/theme/theme1.xml untuk warna dan font tema. */
  themeXml?: string;
  /** Warna tema siap pakai, menimpa themeXml bila diberikan. */
  themeColors?: Record<string, string>;
  /** XML slideLayout untuk placeholder, latar, dan bentuk desain. */
  layoutXml?: string;
  /** XML slideMaster untuk latar, bentuk desain, dan txStyles. */
  masterXml?: string;
  /** Data URL gambar dari id relasi r:embed pada sumbernya. */
  resolveImage?: (relId: string, source: SlideRenderSource) => string | undefined;
}

interface PlaceholderInfo {
  type: string;
  idx?: string;
  xfrm?: Xfrm;
  levels: Map<number, LevelStyle>;
  anchor?: SlideRenderShape['anchor'];
}

interface RenderContext {
  theme: ThemeInfo;
  widthEmu: number;
  heightEmu: number;
  layoutPlaceholders: PlaceholderInfo[];
  masterPlaceholders: PlaceholderInfo[];
  txStyles: TxStyles;
  resolveImage?: SlideRenderOptions['resolveImage'];
  source: SlideRenderSource;
}

function anchorFromBodyPr(bodyPr: XmlNode | undefined): SlideRenderShape['anchor'] {
  const anchor = bodyPr?.attrs.anchor;
  if (anchor === 'ctr' || anchor === 'dist' || anchor === 'just') return 'ctr';
  if (anchor === 'b') return 'b';
  if (anchor === 't') return 't';
  return undefined;
}

function placeholderOf(shape: XmlNode): { type: string; idx?: string } | undefined {
  const nvPr = shape.children
    .flatMap((c) => c.children)
    .find((c) => c.local === 'nvPr');
  const ph = kid(nvPr, 'ph');
  if (!ph) return undefined;
  return { type: ph.attrs.type ?? 'body', idx: ph.attrs.idx };
}

function collectPlaceholders(spTree: XmlNode | undefined, theme: ThemeInfo): PlaceholderInfo[] {
  const out: PlaceholderInfo[] = [];
  for (const shape of kids(spTree, 'sp')) {
    const ph = placeholderOf(shape);
    if (!ph) continue;
    const txBody = kid(shape, 'txBody');
    out.push({
      type: ph.type,
      idx: ph.idx,
      xfrm: parseXfrm(kid(kid(shape, 'spPr'), 'xfrm')),
      levels: parseLstStyle(txBody, theme),
      anchor: anchorFromBodyPr(kid(txBody, 'bodyPr')),
    });
  }
  return out;
}

function matchPlaceholder(
  placeholders: PlaceholderInfo[],
  ph: { type: string; idx?: string }
): PlaceholderInfo | undefined {
  const typeMatches = (a: string, b: string) =>
    a === b ||
    ((a === 'title' || a === 'ctrTitle') && (b === 'title' || b === 'ctrTitle'));
  return (
    placeholders.find((p) => ph.idx !== undefined && p.idx === ph.idx && typeMatches(p.type, ph.type)) ??
    placeholders.find((p) => ph.idx !== undefined && p.idx === ph.idx) ??
    placeholders.find((p) => typeMatches(p.type, ph.type) && (ph.idx === undefined || p.idx === undefined || p.idx === ph.idx)) ??
    placeholders.find((p) => typeMatches(p.type, ph.type))
  );
}

function defaultPlaceholderBox(type: string, ctx: RenderContext): Xfrm {
  const w = ctx.widthEmu;
  const h = ctx.heightEmu;
  if (type === 'title') return { x: w * 0.05, y: h * 0.04, w: w * 0.9, h: h * 0.18, rotation: 0, flipH: false, flipV: false };
  if (type === 'ctrTitle') return { x: w * 0.08, y: h * 0.3, w: w * 0.84, h: h * 0.25, rotation: 0, flipH: false, flipV: false };
  if (type === 'subTitle') return { x: w * 0.1, y: h * 0.56, w: w * 0.8, h: h * 0.16, rotation: 0, flipH: false, flipV: false };
  if (type === 'body') return { x: w * 0.06, y: h * 0.25, w: w * 0.88, h: h * 0.68, rotation: 0, flipH: false, flipV: false };
  return { x: w * 0.05, y: h * 0.05, w: w * 0.9, h: h * 0.9, rotation: 0, flipH: false, flipV: false };
}

// ---------------------------------------------------------------- paragraf

function spacingPt(node: XmlNode | undefined, sizePt: number): number | undefined {
  if (!node) return undefined;
  const pts = numAttr(kid(node, 'spcPts'), 'val');
  if (pts !== undefined) return pts / 100;
  const pct = numAttr(kid(node, 'spcPct'), 'val');
  if (pct !== undefined) return (sizePt * 1.2 * pct) / 100000;
  return undefined;
}

function parseParagraphs(
  txBody: XmlNode | undefined,
  ctx: RenderContext,
  ph: { type: string; idx?: string } | undefined,
  layoutPh: PlaceholderInfo | undefined,
  fontRefColor: string | undefined,
  defaultSizePt: number
): SlideRenderParagraph[] {
  if (!txBody) return [];
  const bodyPr = kid(txBody, 'bodyPr');
  const autofit = kid(bodyPr, 'normAutofit');
  const fontScale = (numAttr(autofit, 'fontScale') ?? 100000) / 100000;
  const ownLevels = parseLstStyle(txBody, ctx.theme);
  const txStyleLevels =
    ph?.type === 'title' || ph?.type === 'ctrTitle'
      ? ctx.txStyles.title
      : ph?.type === 'body' || ph?.type === 'subTitle'
        ? ctx.txStyles.body
        : ctx.txStyles.other;

  const paragraphs: SlideRenderParagraph[] = [];
  for (const p of kids(txBody, 'p')) {
    const pPr = kid(p, 'pPr');
    const level = Math.max(0, Math.min(8, numAttr(pPr, 'lvl') ?? 0));
    const ownLevel = ownLevels.get(level);
    const layoutLevel = layoutPh?.levels.get(level);
    const txLevel = txStyleLevels.get(level) ?? txStyleLevels.get(0);

    let base: RunStyle = {};
    if (txLevel) base = mergeStyle(base, txLevel.style);
    if (layoutLevel) base = mergeStyle(base, layoutLevel.style);
    if (ownLevel) base = mergeStyle(base, ownLevel.style);
    base = mergeStyle(base, levelStyleFromPPr(pPr, ctx.theme).style);
    base = mergeStyle(base, styleFromRPr(kid(p, 'endParaRPr'), ctx.theme));
    if (base.sizePt === undefined) base.sizePt = defaultSizeForPlaceholder(ph?.type) ?? defaultSizePt;
    if (base.color === undefined && fontRefColor) base.color = fontRefColor;
    if (base.color === undefined) base.color = ctx.theme.colors.dk1;
    if (base.font === undefined) {
      base.font =
        ph?.type === 'title' || ph?.type === 'ctrTitle'
          ? ctx.theme.majorFont
          : ctx.theme.minorFont;
    }

    const runs: SlideRenderRun[] = [];
    for (const child of p.children) {
      if (child.local === 'r' || child.local === 'fld') {
        const text = kid(child, 't')?.text ?? '';
        if (!text) continue;
        const style = mergeStyle(base, styleFromRPr(kid(child, 'rPr'), ctx.theme));
        runs.push({
          text,
          sizePt: style.sizePt !== undefined ? style.sizePt * fontScale : undefined,
          bold: style.bold,
          italic: style.italic,
          underline: style.underline,
          color: style.color,
          font: style.font,
        });
      } else if (child.local === 'br') {
        runs.push({ text: '\n', sizePt: (base.sizePt ?? defaultSizePt) * fontScale });
      }
    }

    const sizePt = runs[0]?.sizePt ?? base.sizePt ?? defaultSizePt;
    const paragraph: SlideRenderParagraph = { runs };
    const align =
      alignFromValue(pPr?.attrs.algn) ??
      ownLevel?.align ??
      layoutLevel?.align ??
      txLevel?.align ??
      (ph?.type === 'ctrTitle' || ph?.type === 'subTitle' ? 'ctr' : undefined);
    if (align) paragraph.align = align;
    if (level > 0) paragraph.level = level;
    const before = spacingPt(kid(pPr, 'spcBef'), sizePt);
    const after = spacingPt(kid(pPr, 'spcAft'), sizePt);
    if (before !== undefined) paragraph.spaceBeforePt = before;
    if (after !== undefined) paragraph.spaceAfterPt = after;
    const lnSpc = kid(pPr, 'lnSpc');
    const lnPct = numAttr(kid(lnSpc, 'spcPct'), 'val');
    const lnPts = numAttr(kid(lnSpc, 'spcPts'), 'val');
    if (lnPct !== undefined) paragraph.lineSpacing = lnPct / 100000;
    else if (lnPts !== undefined && sizePt > 0) paragraph.lineSpacing = lnPts / 100 / sizePt;

    let bullet = levelStyleFromPPr(pPr, ctx.theme).bullet;
    if (bullet === undefined) bullet = ownLevel?.bullet;
    if (bullet === undefined) bullet = layoutLevel?.bullet;
    if (bullet === undefined) bullet = txLevel?.bullet;
    if (bullet === undefined) bullet = ph?.type === 'body';
    if (bullet) paragraph.bullet = true;

    paragraphs.push(paragraph);
  }
  // Paragraf kosong di ekor tidak menambah tampilan.
  while (paragraphs.length > 0 && paragraphs[paragraphs.length - 1].runs.length === 0) {
    paragraphs.pop();
  }
  return paragraphs;
}

function paragraphsHaveText(paragraphs: SlideRenderParagraph[]): boolean {
  return paragraphs.some((p) => p.runs.some((r) => r.text.trim() !== ''));
}

// ---------------------------------------------------------------- bentuk

function styleRefColor(shape: XmlNode, refName: string, ctx: RenderContext): string | undefined {
  const style = kid(shape, 'style');
  const ref = kid(style, refName);
  if (!ref) return undefined;
  const idx = numAttr(ref, 'idx') ?? 0;
  if (refName !== 'fontRef' && idx === 0) return undefined;
  return colorFromContainer(ref, ctx.theme);
}

function lineFromSpPr(
  spPr: XmlNode | undefined,
  shape: XmlNode,
  ctx: RenderContext
): { line?: string; lineWidthPt?: number } {
  const ln = kid(spPr, 'ln');
  if (ln) {
    if (kid(ln, 'noFill')) return {};
    const fill = fillFromParent(ln, ctx.theme);
    const width = numAttr(ln, 'w');
    if (fill?.type === 'color') {
      return { line: fill.color, lineWidthPt: width !== undefined ? width / EMU_PER_POINT : 1 };
    }
    if (width !== undefined) {
      return { line: ctx.theme.colors.dk1, lineWidthPt: width / EMU_PER_POINT };
    }
    return {};
  }
  const refColor = styleRefColor(shape, 'lnRef', ctx);
  if (refColor) return { line: refColor, lineWidthPt: 1 };
  return {};
}

function parseShapeNode(
  shape: XmlNode,
  affine: Affine,
  ctx: RenderContext,
  out: SlideRenderShape[],
  isConnector: boolean
): void {
  const ph = placeholderOf(shape);
  const spPr = kid(shape, 'spPr');
  const layoutPh = ph
    ? matchPlaceholder(ctx.layoutPlaceholders, ph) ?? matchPlaceholder(ctx.masterPlaceholders, ph)
    : undefined;
  let xfrm = parseXfrm(kid(spPr, 'xfrm'));
  if (!xfrm && ph) xfrm = layoutPh?.xfrm ?? defaultPlaceholderBox(ph.type, ctx);
  if (!xfrm) return;
  const placement = placeShape(xfrm, affine);
  if (placement.w <= 0 || placement.h <= 0) return;

  const prstGeom = kid(spPr, 'prstGeom');
  const geom = prstGeom?.attrs.prst ?? (kid(spPr, 'custGeom') ? 'custGeom' : undefined);

  let fill: string | undefined;
  let imageDataUrl: string | undefined;
  let imageCrop: SlideImageCrop | undefined;
  const fillResult = fillFromParent(spPr, ctx.theme);
  if (fillResult?.type === 'color') fill = fillResult.color;
  else if (fillResult?.type === 'image') {
    imageDataUrl = ctx.resolveImage?.(fillResult.relId, ctx.source);
    imageCrop = fillResult.crop;
  }
  else if (fillResult === undefined && !isConnector) fill = styleRefColor(shape, 'fillRef', ctx);

  const { line, lineWidthPt } = lineFromSpPr(spPr, shape, ctx);
  const txBody = kid(shape, 'txBody');
  const fontRefColor = styleRefColor(shape, 'fontRef', ctx);
  const paragraphs = parseParagraphs(txBody, ctx, ph, layoutPh, fontRefColor, 18);
  const hasText = paragraphsHaveText(paragraphs);

  if (!fill && !line && !imageDataUrl && !hasText) return;

  const cNvSpPr = shape.children.find((c) => c.local === 'nvSpPr')?.children.find((c) => c.local === 'cNvSpPr');
  const isTextBox = boolAttr(cNvSpPr, 'txBox') === true;
  const anchor =
    anchorFromBodyPr(kid(txBody, 'bodyPr')) ??
    layoutPh?.anchor ??
    (ph || isTextBox ? 't' : fill || imageDataUrl ? 'ctr' : 't');

  out.push({
    kind: 'shape',
    geom: geom ?? (isConnector ? 'line' : 'rect'),
    ...placement,
    fill,
    line: line ?? (isConnector && !fill ? ctx.theme.colors.dk1 : undefined),
    lineWidthPt: lineWidthPt ?? (isConnector ? 1 : undefined),
    anchor,
    paragraphs: hasText ? paragraphs : undefined,
    imageDataUrl,
    imageCrop,
  });
}

function parsePictureNode(
  pic: XmlNode,
  affine: Affine,
  ctx: RenderContext,
  out: SlideRenderShape[]
): void {
  const spPr = kid(pic, 'spPr');
  const xfrm = parseXfrm(kid(spPr, 'xfrm'));
  if (!xfrm) return;
  const placement = placeShape(xfrm, affine);
  if (placement.w <= 0 || placement.h <= 0) return;
  const blipFill = kid(pic, 'blipFill');
  const blip = kid(blipFill, 'blip');
  const relId = attrLocal(blip, 'embed') ?? attrLocal(blip, 'link');
  const geom = kid(spPr, 'prstGeom')?.attrs.prst;
  const { line, lineWidthPt } = lineFromSpPr(spPr, pic, ctx);
  out.push({
    kind: 'picture',
    geom,
    ...placement,
    line,
    lineWidthPt,
    imageDataUrl: relId ? ctx.resolveImage?.(relId, ctx.source) : undefined,
    imageCrop: parseSrcRect(blipFill),
  });
}

function parseTableFrame(
  frame: XmlNode,
  affine: Affine,
  ctx: RenderContext,
  out: SlideRenderShape[]
): void {
  const xfrm = parseXfrm(kid(frame, 'xfrm'));
  if (!xfrm) return;
  const tbl = findDescendant(frame, 'tbl');
  if (!tbl) {
    // SmartArt menyimpan bentuk fallback. Chart belum digambar.
    const fallback = findDescendant(frame, 'Fallback');
    if (fallback) walkSpTree(fallback, affine, ctx, out, false);
    return;
  }
  const placement = placeShape(xfrm, affine);
  const tblPr = kid(tbl, 'tblPr');
  const firstRow = boolAttr(tblPr, 'firstRow') === true;
  const bandRow = boolAttr(tblPr, 'bandRow') === true;

  const colWidths = kids(kid(tbl, 'tblGrid'), 'gridCol').map((c) => numAttr(c, 'w') ?? 0);
  const rows = kids(tbl, 'tr');
  const rowHeights = rows.map((r) => numAttr(r, 'h') ?? 0);
  const totalCol = colWidths.reduce((s, v) => s + v, 0) || placement.w;
  const totalRow = rowHeights.reduce((s, v) => s + v, 0) || placement.h;
  const scaleX = placement.w / totalCol;
  const scaleY = placement.h / totalRow;

  let y = placement.y;
  rows.forEach((row, rowIndex) => {
    const rowH = (rowHeights[rowIndex] || totalRow / Math.max(1, rows.length)) * scaleY;
    let x = placement.x;
    let colIndex = 0;
    for (const cell of kids(row, 'tc')) {
      const span = Math.max(1, numAttr(cell, 'gridSpan') ?? 1);
      const cellW = colWidths.slice(colIndex, colIndex + span).reduce((s, v) => s + v, 0) * scaleX;
      const merged = boolAttr(cell, 'hMerge') === true || boolAttr(cell, 'vMerge') === true;
      if (!merged && cellW > 0) {
        const tcPr = kid(cell, 'tcPr');
        const fillResult = fillFromParent(tcPr, ctx.theme);
        let fill = fillResult?.type === 'color' ? fillResult.color : undefined;
        if (!fill && firstRow && rowIndex === 0) fill = ctx.theme.colors.accent1;
        else if (!fill && bandRow && rowIndex % 2 === 0 && rowIndex > 0) {
          fill = resolveColorNode(
            { tag: 'a:schemeClr', local: 'schemeClr', attrs: { val: 'accent1' }, children: [{ tag: 'a:tint', local: 'tint', attrs: { val: '20000' }, children: [], text: '' }], text: '' },
            ctx.theme
          );
        }
        let line: string | undefined;
        for (const borderName of ['lnL', 'lnR', 'lnT', 'lnB']) {
          const border = kid(tcPr, borderName);
          const borderFill = border ? fillFromParent(border, ctx.theme) : undefined;
          if (borderFill?.type === 'color') {
            line = borderFill.color;
            break;
          }
        }
        const paragraphs = parseParagraphs(kid(cell, 'txBody'), ctx, undefined, undefined, undefined, 18);
        if (firstRow && rowIndex === 0) {
          for (const paragraph of paragraphs) {
            for (const run of paragraph.runs) {
              if (run.bold === undefined) run.bold = true;
              if (!kid(kid(cell, 'tcPr'), 'solidFill')) run.color = '#FFFFFF';
            }
          }
        }
        out.push({
          kind: 'shape',
          geom: 'rect',
          x,
          y,
          w: cellW,
          h: rowH,
          rotation: placement.rotation,
          fill,
          line: line ?? '#BFBFBF',
          lineWidthPt: 0.75,
          anchor: anchorFromBodyPr(tcPr) ?? 'ctr',
          paragraphs: paragraphsHaveText(paragraphs) ? paragraphs : undefined,
        });
      }
      x += cellW;
      colIndex += span;
    }
    y += rowH;
  });
}

function walkSpTree(
  spTree: XmlNode | undefined,
  affine: Affine,
  ctx: RenderContext,
  out: SlideRenderShape[],
  skipPlaceholders: boolean
): void {
  for (const child of spTree?.children ?? []) {
    if (child.local === 'sp' || child.local === 'cxnSp') {
      if (skipPlaceholders && placeholderOf(child)) continue;
      parseShapeNode(child, affine, ctx, out, child.local === 'cxnSp');
    } else if (child.local === 'pic') {
      parsePictureNode(child, affine, ctx, out);
    } else if (child.local === 'grpSp') {
      const xfrm = parseXfrm(kid(kid(child, 'grpSpPr'), 'xfrm'));
      const childAffine = xfrm ? composeAffine(affine, groupAffine(xfrm)) : affine;
      walkSpTree(child, childAffine, ctx, out, skipPlaceholders);
    } else if (child.local === 'graphicFrame') {
      parseTableFrame(child, affine, ctx, out);
    } else if (child.local === 'AlternateContent') {
      const fallback = kid(child, 'Fallback');
      if (fallback) walkSpTree(fallback, affine, ctx, out, skipPlaceholders);
    }
  }
}

function parseBackground(
  cSld: XmlNode | undefined,
  ctx: RenderContext
): { background?: string; backgroundImageDataUrl?: string; backgroundImageCrop?: SlideImageCrop } | undefined {
  const bg = kid(cSld, 'bg');
  if (!bg) return undefined;
  const bgPr = kid(bg, 'bgPr');
  if (bgPr) {
    const fill = fillFromParent(bgPr, ctx.theme);
    if (fill?.type === 'color') return { background: fill.color };
    if (fill?.type === 'image') {
      const url = ctx.resolveImage?.(fill.relId, ctx.source);
      if (url) return { backgroundImageDataUrl: url, backgroundImageCrop: fill.crop };
      return undefined;
    }
    if (fill?.type === 'none') return { background: '#FFFFFF' };
    return undefined;
  }
  const bgRef = kid(bg, 'bgRef');
  const color = colorFromContainer(bgRef, ctx.theme);
  return color ? { background: color } : undefined;
}

function cSldOf(root: XmlNode | undefined): XmlNode | undefined {
  if (!root) return undefined;
  return kid(root, 'cSld') ?? root;
}

function spTreeOf(root: XmlNode | undefined): XmlNode | undefined {
  return kid(cSldOf(root), 'spTree');
}

/**
 * Render setia-asli satu slide dari XML-nya. Fungsi murni untuk tes.
 * Bentuk desain master dan layout ikut digambar di bawah bentuk
 * slide, placeholder layout dan master tidak ikut.
 */
export function parseSlideRender(xml: string, opts: SlideRenderOptions = {}): SlideRender {
  const { widthEmu, heightEmu } = validSlideSize(opts.widthEmu, opts.heightEmu);
  const theme = parseTheme(opts.themeXml);
  if (opts.themeColors) Object.assign(theme.colors, opts.themeColors);

  const slideRoot = parseXml(xml) ?? undefined;
  const layoutRoot = opts.layoutXml ? parseXml(opts.layoutXml) ?? undefined : undefined;
  const masterRoot = opts.masterXml ? parseXml(opts.masterXml) ?? undefined : undefined;

  const baseCtx: RenderContext = {
    theme,
    widthEmu,
    heightEmu,
    layoutPlaceholders: collectPlaceholders(spTreeOf(layoutRoot), theme),
    masterPlaceholders: collectPlaceholders(spTreeOf(masterRoot), theme),
    txStyles: parseTxStyles(masterRoot, theme),
    resolveImage: opts.resolveImage,
    source: 'slide',
  };

  const slideCSld = cSldOf(slideRoot);
  const layoutCSld = cSldOf(layoutRoot);
  const showMaster = slideCSld?.attrs.showMasterSp !== '0' && slideCSld?.attrs.showMasterSp !== 'false';
  const layoutShowsMaster =
    layoutCSld?.attrs.showMasterSp !== '0' && layoutCSld?.attrs.showMasterSp !== 'false';

  const shapes: SlideRenderShape[] = [];
  if (showMaster && layoutShowsMaster && masterRoot) {
    walkSpTree(spTreeOf(masterRoot), IDENTITY, { ...baseCtx, source: 'master' }, shapes, true);
  }
  if (showMaster && layoutRoot) {
    walkSpTree(spTreeOf(layoutRoot), IDENTITY, { ...baseCtx, source: 'layout' }, shapes, true);
  }
  walkSpTree(spTreeOf(slideRoot), IDENTITY, baseCtx, shapes, false);

  const background =
    parseBackground(slideCSld, baseCtx) ??
    parseBackground(layoutCSld, { ...baseCtx, source: 'layout' }) ??
    parseBackground(cSldOf(masterRoot), { ...baseCtx, source: 'master' }) ??
    { background: theme.colors.lt1 };

  return { widthEmu, heightEmu, ...background, shapes };
}

// ---------------------------------------------------------------- parsePptx

const IMAGE_MIME: Record<string, string> = {
  png: 'image/png',
  jpg: 'image/jpeg',
  jpeg: 'image/jpeg',
  gif: 'image/gif',
  bmp: 'image/bmp',
  svg: 'image/svg+xml',
  webp: 'image/webp',
  tif: 'image/tiff',
  tiff: 'image/tiff',
  emf: 'image/x-emf',
  wmf: 'image/x-wmf',
};

function bytesToBase64(bytes: Uint8Array): string {
  let binary = '';
  const chunkSize = 0x8000;
  for (let i = 0; i < bytes.length; i += chunkSize) {
    binary += String.fromCharCode(...bytes.subarray(i, i + chunkSize));
  }
  return btoa(binary);
}

function embedIds(xml: string): string[] {
  const ids: string[] = [];
  const pattern = /r:(?:embed|link)="([^"]+)"/g;
  let match: RegExpExecArray | null;
  while ((match = pattern.exec(xml)) !== null) ids.push(match[1]);
  return ids;
}

export interface ParsePptxOptions {
  /** Budget total data URL gambar, untuk tes dan penyesuaian. */
  maxTotalImageDataUrlBytes?: number;
  maxImageBytes?: number;
  maxEntryBytes?: number;
}

export async function parsePptx(
  buffer: ArrayBuffer,
  opts: ParsePptxOptions = {}
): Promise<PresentationSlide[]> {
  const maxTotalImageDataUrlBytes =
    opts.maxTotalImageDataUrlBytes ?? PPTX_MAX_TOTAL_IMAGE_DATA_URL_BYTES;
  const maxImageBytes = opts.maxImageBytes ?? PPTX_MAX_IMAGE_BYTES;
  const maxEntryBytes = opts.maxEntryBytes ?? PPTX_MAX_ENTRY_BYTES;
  if (buffer.byteLength > PPTX_MAX_BYTES) {
    throw new Error('File PPT terlalu besar. Maksimal 20 MB, kecilkan gambar di dalamnya dulu.');
  }
  const bytes = new Uint8Array(buffer);
  if (bytes.length < 4 || bytes[0] !== 0x50 || bytes[1] !== 0x4b) {
    throw new Error(ERR_NOT_PPTX);
  }
  const view = new DataView(buffer);
  const entries = readZipEntries(view, bytes);
  const byName = new Map(entries.map((e) => [e.name, e]));
  const slideNames = entries
    .map((e) => e.name)
    .filter((name) => /^ppt\/slides\/slide\d+\.xml$/.test(name));
  if (slideNames.length === 0) throw new Error(ERR_NOT_PPTX);

  const decoder = new TextDecoder();
  const textCache = new Map<string, Promise<string | undefined>>();
  const readText = (name: string): Promise<string | undefined> => {
    let cached = textCache.get(name);
    if (!cached) {
      const entry = byName.get(name);
      cached = entry
        ? readEntry(view, bytes, entry, maxEntryBytes).then(
            (data) => decoder.decode(data),
            () => undefined
          )
        : Promise.resolve(undefined);
      textCache.set(name, cached);
    }
    return cached;
  };
  const relsCache = new Map<string, Promise<Map<string, RelTarget>>>();
  const readRels = (ownerPath: string): Promise<Map<string, RelTarget>> => {
    let cached = relsCache.get(ownerPath);
    if (!cached) {
      cached = readText(relsPathFor(ownerPath)).then((xml) =>
        xml ? parseRels(xml) : new Map<string, RelTarget>()
      );
      relsCache.set(ownerPath, cached);
    }
    return cached;
  };
  const imageCache = new Map<string, Promise<string | undefined>>();
  /** Path gambar yang dilewati karena batas per gambar atau budget total. */
  const skippedImages = new Set<string>();
  let imageBudgetUsed = 0;
  const readImageDataUrl = (path: string): Promise<string | undefined> => {
    let cached = imageCache.get(path);
    if (!cached) {
      const entry = byName.get(path);
      // Reservasi budget sinkron sebelum await, supaya preload
      // paralel tidak sama-sama lolos melewati budget total.
      // Perkiraan panjang data URL: awalan mime plus base64 4/3.
      const estimated = entry ? 32 + Math.ceil(entry.uncompressedSize / 3) * 4 : 0;
      if (!entry || entry.uncompressedSize > maxImageBytes || imageBudgetUsed + estimated > maxTotalImageDataUrlBytes) {
        if (entry) skippedImages.add(path);
        cached = Promise.resolve(undefined);
      } else {
        imageBudgetUsed += estimated;
        cached = (async () => {
          try {
            const data = await readEntry(view, bytes, entry, maxEntryBytes);
            if (data.length > maxImageBytes) {
              skippedImages.add(path);
              return undefined;
            }
            const ext = path.split('.').pop()?.toLowerCase() ?? '';
            const mime = IMAGE_MIME[ext] ?? 'application/octet-stream';
            return `data:${mime};base64,${bytesToBase64(data)}`;
          } catch {
            skippedImages.add(path);
            return undefined;
          }
        })();
      }
      imageCache.set(path, cached);
    }
    return cached;
  };

  let ordered = [...slideNames].sort((a, b) => slideNumber(a) - slideNumber(b));
  const presentationXml = await readText('ppt/presentation.xml');
  const presentationRelsXml = await readText('ppt/_rels/presentation.xml.rels');
  if (presentationXml && presentationRelsXml) {
    ordered = orderedSlideNames(presentationXml, presentationRelsXml, slideNames);
  }

  let widthEmu = DEFAULT_SLIDE_WIDTH_EMU;
  let heightEmu = DEFAULT_SLIDE_HEIGHT_EMU;
  if (presentationXml) {
    const presentationRoot = parseXml(presentationXml);
    const sldSz = presentationRoot ? findDescendant(presentationRoot, 'sldSz') : undefined;
    ({ widthEmu, heightEmu } = validSlideSize(numAttr(sldSz, 'cx'), numAttr(sldSz, 'cy')));
  }

  const themeName =
    (byName.has('ppt/theme/theme1.xml') && 'ppt/theme/theme1.xml') ||
    entries.map((e) => e.name).find((name) => /^ppt\/theme\/theme\d+\.xml$/.test(name));
  const themeXml = themeName ? await readText(themeName) : undefined;

  /**
   * Muat gambar yang dirujuk XML lewat relasinya jadi peta id ke
   * data URL, plus hitungan gambar yang dilewati karena budget.
   */
  const preloadImages = async (
    xml: string | undefined,
    ownerPath: string | undefined
  ): Promise<{ map: Map<string, string>; skipped: number }> => {
    const map = new Map<string, string>();
    if (!xml || !ownerPath) return { map, skipped: 0 };
    const rels = await readRels(ownerPath);
    const countedSkip = new Set<string>();
    await Promise.all(
      embedIds(xml).map(async (relId) => {
        const rel = rels.get(relId);
        if (!rel || /^https?:/i.test(rel.target)) return;
        const path = resolveTarget(dirOf(ownerPath), rel.target);
        const url = await readImageDataUrl(path);
        if (url) map.set(relId, url);
        else if (skippedImages.has(path)) countedSkip.add(path);
      })
    );
    return { map, skipped: countedSkip.size };
  };

  const slides: PresentationSlide[] = [];
  const orderedSlides = ordered.slice(0, PPTX_MAX_SLIDES);
  for (let index = 0; index < orderedSlides.length; index++) {
    const name = orderedSlides[index];
    const xml = await readText(name);
    // Slide hanya gambar atau kosong tetap masuk daftar. Nomor
    // slide tidak bergeser, judul cadangan menyebut keadaannya
    // dengan jujur, render aslinya tetap tampil di proyektor.
    const paragraphs = xml ? slideParagraphs(xml) : [];
    const [title, ...rest] = paragraphs;
    const slide: PresentationSlide = {
      id: `ppt-${index + 1}`,
      title: title ? title.slice(0, 160) : `Slide ${index + 1} (tanpa teks)`,
      bullets: rest.slice(0, 8).map((line) => line.slice(0, 240)),
      source: 'ppt',
    };

    if (xml) {
      try {
        const slideRels = await readRels(name);
        let layoutPath: string | undefined;
        for (const rel of slideRels.values()) {
          if (rel.type.endsWith('/slideLayout') || rel.target.includes('slideLayouts/')) {
            layoutPath = resolveTarget(dirOf(name), rel.target);
            break;
          }
        }
        const layoutXml = layoutPath ? await readText(layoutPath) : undefined;
        let masterPath: string | undefined;
        if (layoutPath) {
          const layoutRels = await readRels(layoutPath);
          for (const rel of layoutRels.values()) {
            if (rel.type.endsWith('/slideMaster') || rel.target.includes('slideMasters/')) {
              masterPath = resolveTarget(dirOf(layoutPath), rel.target);
              break;
            }
          }
        }
        const masterXml = masterPath ? await readText(masterPath) : undefined;
        const [slideImages, layoutImages, masterImages] = await Promise.all([
          preloadImages(xml, name),
          preloadImages(layoutXml, layoutPath),
          preloadImages(masterXml, masterPath),
        ]);
        const skipped = slideImages.skipped + layoutImages.skipped + masterImages.skipped;
        if (skipped > 0) {
          slide.imageNote = `${skipped} gambar di slide ini dilewati supaya tidak menghabiskan memori HP. Slide tetap tampil tanpa gambar itu.`;
        }
        const render = parseSlideRender(xml, {
          widthEmu,
          heightEmu,
          themeXml,
          layoutXml,
          masterXml,
          resolveImage: (relId, source) =>
            source === 'slide'
              ? slideImages.map.get(relId)
              : source === 'layout'
                ? layoutImages.map.get(relId)
                : masterImages.map.get(relId),
        });
        if (render.shapes.length > 0 || render.backgroundImageDataUrl) slide.render = render;
      } catch {
        // Render gagal tidak boleh menjatuhkan judul dan poin.
      }
    }

    if (!title) {
      const hasPicture =
        slide.render?.backgroundImageDataUrl !== undefined ||
        (slide.render?.shapes.some((s) => s.kind === 'picture' || s.imageDataUrl) ?? false);
      slide.bullets = [
        hasPicture
          ? 'Slide ini hanya gambar, tanpa teks terbaca.'
          : 'Slide ini kosong atau tanpa teks terbaca.',
      ];
    }

    slides.push(slide);
  }
  if (slides.length === 0) throw new Error(ERR_EMPTY);
  return slides;
}

/** Konteks isi PPT untuk penguji, dipotong di batas slide. */
export function pptContextText(slides: PresentationSlide[], maxChars = 6000): string {
  const lines: string[] = [];
  let used = 0;
  for (let i = 0; i < slides.length; i++) {
    const slide = slides[i];
    const block = [`Slide ${i + 1}: ${slide.title}`, ...slide.bullets.map((b) => `- ${b}`)].join('\n');
    if (used + block.length > maxChars && lines.length > 0) break;
    lines.push(block);
    used += block.length + 2;
  }
  return lines.join('\n\n');
}
