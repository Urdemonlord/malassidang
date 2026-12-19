/**
 * Parser .pptx di browser, tanpa server dan tanpa dependensi.
 *
 * PPTX adalah zip berisi XML. Parser ini membaca central directory
 * zip, menginflate entri slide dengan DecompressionStream bawaan
 * browser, lalu mengambil teks <a:t> per paragraf <a:p> berurutan.
 * Baris pertama jadi judul slide, sisanya poin.
 */

import type { PresentationSlide } from './slides';

export const PPTX_MAX_BYTES = 20 * 1024 * 1024;
export const PPTX_MAX_SLIDES = 60;

const ERR_NOT_PPTX = 'File ini bukan PPTX yang valid. Upload file presentasi .pptx dari PowerPoint atau Google Slides.';
const ERR_EMPTY = 'Tidak ada teks yang terbaca dari PPT ini. Periksa file-nya, atau lanjut tanpa PPT.';

interface ZipEntry {
  name: string;
  method: number;
  compressedSize: number;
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
    const nameLen = view.getUint16(pos + 28, true);
    const extraLen = view.getUint16(pos + 30, true);
    const commentLen = view.getUint16(pos + 32, true);
    const localOffset = view.getUint32(pos + 42, true);
    const name = decoder.decode(bytes.subarray(pos + 46, pos + 46 + nameLen));
    entries.push({ name, method, compressedSize, localOffset });
    pos += 46 + nameLen + extraLen + commentLen;
  }
  return entries;
}

async function inflateRaw(data: Uint8Array): Promise<Uint8Array> {
  const stream = new DecompressionStream('deflate-raw');
  const writer = stream.writable.getWriter();
  void writer.write(data as BufferSource);
  void writer.close();
  const chunks: Uint8Array[] = [];
  const reader = stream.readable.getReader();
  for (;;) {
    const { done, value } = await reader.read();
    if (done) break;
    if (value) chunks.push(value);
  }
  const total = chunks.reduce((sum, c) => sum + c.length, 0);
  const out = new Uint8Array(total);
  let offset = 0;
  for (const chunk of chunks) {
    out.set(chunk, offset);
    offset += chunk.length;
  }
  return out;
}

async function readEntry(view: DataView, bytes: Uint8Array, entry: ZipEntry): Promise<Uint8Array> {
  const pos = entry.localOffset;
  if (pos + 30 > bytes.length || view.getUint32(pos, true) !== 0x04034b50) {
    throw new Error(ERR_NOT_PPTX);
  }
  const nameLen = view.getUint16(pos + 26, true);
  const extraLen = view.getUint16(pos + 28, true);
  const start = pos + 30 + nameLen + extraLen;
  const compressed = bytes.subarray(start, start + entry.compressedSize);
  if (entry.method === 0) return compressed;
  if (entry.method === 8) {
    try {
      return await inflateRaw(compressed);
    } catch {
      throw new Error(ERR_NOT_PPTX);
    }
  }
  throw new Error(ERR_NOT_PPTX);
}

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
  const relTargets = new Map<string, string>();
  const relPattern = /<Relationship[^>]*Id="([^"]+)"[^>]*Target="([^"]+)"/g;
  let rel: RegExpExecArray | null;
  while ((rel = relPattern.exec(relsXml)) !== null) {
    relTargets.set(rel[1], rel[2]);
  }
  const ordered: string[] = [];
  const idPattern = /<p:sldId[^>]*r:id="([^"]+)"/g;
  let id: RegExpExecArray | null;
  while ((id = idPattern.exec(presentationXml)) !== null) {
    const target = relTargets.get(id[1]);
    if (!target) continue;
    const name = `ppt/${target.replace(/^\//, '').replace(/^ppt\//, '')}`;
    if (available.includes(name) && !ordered.includes(name)) ordered.push(name);
  }
  if (ordered.length > 0) return ordered;
  return [...available].sort((a, b) => slideNumber(a) - slideNumber(b));
}

export async function parsePptx(buffer: ArrayBuffer): Promise<PresentationSlide[]> {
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

  let ordered = [...slideNames].sort((a, b) => slideNumber(a) - slideNumber(b));
  const presentation = byName.get('ppt/presentation.xml');
  const rels = byName.get('ppt/_rels/presentation.xml.rels');
  if (presentation && rels) {
    const decoder = new TextDecoder();
    const presentationXml = decoder.decode(await readEntry(view, bytes, presentation));
    const relsXml = decoder.decode(await readEntry(view, bytes, rels));
    ordered = orderedSlideNames(presentationXml, relsXml, slideNames);
  }

  const decoder = new TextDecoder();
  const slides: PresentationSlide[] = [];
  for (const name of ordered.slice(0, PPTX_MAX_SLIDES)) {
    const entry = byName.get(name);
    if (!entry) continue;
    const xml = decoder.decode(await readEntry(view, bytes, entry));
    const paragraphs = slideParagraphs(xml);
    if (paragraphs.length === 0) continue;
    const [title, ...rest] = paragraphs;
    slides.push({
      id: `ppt-${slides.length + 1}`,
      title: title.slice(0, 160),
      bullets: rest.slice(0, 8).map((line) => line.slice(0, 240)),
      source: 'ppt',
    });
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
