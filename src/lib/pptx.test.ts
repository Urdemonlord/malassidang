import { describe, expect, it } from 'vitest';
import { deflateRawSync } from 'zlib';
import { decodeXmlText, orderedSlideNames, parsePptx, pptContextText, slideParagraphs } from './pptx';

/** Zip minimal untuk tes, entri terdeflate seperti PPTX asli. */
function buildZip(files: { name: string; content: string }[]): ArrayBuffer {
  const encoder = new TextEncoder();
  const chunks: Uint8Array[] = [];
  const central: Uint8Array[] = [];
  let offset = 0;
  for (const file of files) {
    const name = encoder.encode(file.name);
    const raw = encoder.encode(file.content);
    const compressed = new Uint8Array(deflateRawSync(raw));
    const local = new DataView(new ArrayBuffer(30));
    local.setUint32(0, 0x04034b50, true);
    local.setUint16(8, 8, true);
    local.setUint32(18, compressed.length, true);
    local.setUint32(22, raw.length, true);
    local.setUint16(26, name.length, true);
    chunks.push(new Uint8Array(local.buffer), name, compressed);

    const entry = new DataView(new ArrayBuffer(46));
    entry.setUint32(0, 0x02014b50, true);
    entry.setUint16(10, 8, true);
    entry.setUint32(20, compressed.length, true);
    entry.setUint32(24, raw.length, true);
    entry.setUint16(28, name.length, true);
    entry.setUint32(42, offset, true);
    central.push(new Uint8Array(entry.buffer), name);
    offset += 30 + name.length + compressed.length;
  }
  const centralSize = central.reduce((sum, c) => sum + c.length, 0);
  const eocd = new DataView(new ArrayBuffer(22));
  eocd.setUint32(0, 0x06054b50, true);
  eocd.setUint16(8, files.length, true);
  eocd.setUint16(10, files.length, true);
  eocd.setUint32(12, centralSize, true);
  eocd.setUint32(16, offset, true);
  const all = [...chunks, ...central, new Uint8Array(eocd.buffer)];
  const out = new Uint8Array(all.reduce((sum, c) => sum + c.length, 0));
  let pos = 0;
  for (const chunk of all) {
    out.set(chunk, pos);
    pos += chunk.length;
  }
  return out.buffer;
}

function slideXml(paragraphs: string[]): string {
  const body = paragraphs
    .map((p) => `<a:p><a:r><a:t>${p}</a:t></a:r></a:p>`)
    .join('');
  return `<?xml version="1.0"?><p:sld xmlns:a="urn:a" xmlns:p="urn:p"><p:cSld><p:spTree>${body}</p:spTree></p:cSld></p:sld>`;
}

describe('parsePptx', () => {
  it('mengambil judul dan poin per slide berurutan', async () => {
    const buffer = buildZip([
      { name: 'ppt/slides/slide1.xml', content: slideXml(['Sistem Informasi Perpustakaan', 'Sidang Skripsi', 'Oleh Arya']) },
      { name: 'ppt/slides/slide2.xml', content: slideXml(['Latar Belakang', 'Pencatatan manual lambat', 'Antrean panjang']) },
    ]);
    const slides = await parsePptx(buffer);
    expect(slides).toHaveLength(2);
    expect(slides[0].title).toBe('Sistem Informasi Perpustakaan');
    expect(slides[0].bullets).toEqual(['Sidang Skripsi', 'Oleh Arya']);
    expect(slides[1].source).toBe('ppt');
  });

  it('mengikuti urutan tampil presentasi, bukan nomor file', async () => {
    const buffer = buildZip([
      {
        name: 'ppt/presentation.xml',
        content: '<p:presentation xmlns:p="urn:p" xmlns:r="urn:r"><p:sldIdLst><p:sldId id="256" r:id="rId2"/><p:sldId id="257" r:id="rId1"/></p:sldIdLst></p:presentation>',
      },
      {
        name: 'ppt/_rels/presentation.xml.rels',
        content: '<Relationships><Relationship Id="rId1" Target="slides/slide1.xml"/><Relationship Id="rId2" Target="slides/slide2.xml"/></Relationships>',
      },
      { name: 'ppt/slides/slide1.xml', content: slideXml(['Slide Kedua Tampil']) },
      { name: 'ppt/slides/slide2.xml', content: slideXml(['Slide Pertama Tampil']) },
    ]);
    const slides = await parsePptx(buffer);
    expect(slides.map((s) => s.title)).toEqual(['Slide Pertama Tampil', 'Slide Kedua Tampil']);
  });

  it('menolak file bukan pptx dengan pesan Indonesia', async () => {
    await expect(parsePptx(new TextEncoder().encode('bukan zip').buffer as ArrayBuffer)).rejects.toThrow(/bukan PPTX/);
    const noSlides = buildZip([{ name: 'docProps/core.xml', content: '<core/>' }]);
    await expect(parsePptx(noSlides)).rejects.toThrow(/bukan PPTX/);
  });

  it('menolak pptx tanpa teks', async () => {
    const buffer = buildZip([{ name: 'ppt/slides/slide1.xml', content: slideXml([]) }]);
    await expect(parsePptx(buffer)).rejects.toThrow(/Tidak ada teks/);
  });
});

describe('slideParagraphs dan decodeXmlText', () => {
  it('menggabung run dalam satu paragraf dan decode entitas', () => {
    const xml = '<a:p><a:r><a:t>Metode &amp; </a:t></a:r><a:r><a:t>Pengujian &#8212; hasil</a:t></a:r></a:p><a:p><a:r><a:t>  </a:t></a:r></a:p>';
    expect(slideParagraphs(xml)).toEqual(['Metode & Pengujian — hasil']);
    expect(decodeXmlText('&lt;tag&gt; &quot;x&quot;')).toBe('<tag> "x"');
  });
});

describe('orderedSlideNames', () => {
  it('jatuh ke nomor file bila relasi kosong', () => {
    const names = ['ppt/slides/slide10.xml', 'ppt/slides/slide2.xml'];
    expect(orderedSlideNames('<p:presentation/>', '<Relationships/>', names)).toEqual([
      'ppt/slides/slide2.xml',
      'ppt/slides/slide10.xml',
    ]);
  });
});

describe('pptContextText', () => {
  it('menyusun konteks slide dan berhenti di batas', () => {
    const slides = [
      { id: 'ppt-1', title: 'Judul', bullets: ['Poin satu'], source: 'ppt' as const },
      { id: 'ppt-2', title: 'Metode', bullets: ['Waterfall'], source: 'ppt' as const },
    ];
    const text = pptContextText(slides);
    expect(text).toContain('Slide 1: Judul');
    expect(text).toContain('- Waterfall');
    expect(pptContextText(slides, 30)).toContain('Slide 1');
    expect(pptContextText(slides, 30)).not.toContain('Slide 2');
  });
});
