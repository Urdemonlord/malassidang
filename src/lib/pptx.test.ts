import { describe, expect, it } from 'vitest';
import { deflateRawSync } from 'zlib';
import { decodeXmlText, inflateRawCapped, orderedSlideNames, parsePptx, parseSlideRender, parseThemeColors, pptContextText, slideParagraphs, validSlideSize } from './pptx';

/** Zip minimal untuk tes, entri terdeflate seperti PPTX asli. */
function buildZip(files: { name: string; content: string | Uint8Array }[]): ArrayBuffer {
  const encoder = new TextEncoder();
  const chunks: Uint8Array[] = [];
  const central: Uint8Array[] = [];
  let offset = 0;
  for (const file of files) {
    const name = encoder.encode(file.name);
    const raw = typeof file.content === 'string' ? encoder.encode(file.content) : file.content;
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

  it('slide tanpa teks tetap masuk daftar, nomor tidak bergeser', async () => {
    const buffer = buildZip([{ name: 'ppt/slides/slide1.xml', content: slideXml([]) }]);
    const slides = await parsePptx(buffer);
    expect(slides).toHaveLength(1);
    expect(slides[0].title).toBe('Slide 1 (tanpa teks)');
    expect(slides[0].bullets[0]).toMatch(/tanpa teks terbaca/);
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

const THEME_XML = `<?xml version="1.0"?>
<a:theme xmlns:a="urn:a"><a:themeElements>
<a:clrScheme name="Office">
<a:dk1><a:sysClr val="windowText" lastClr="000000"/></a:dk1>
<a:lt1><a:sysClr val="window" lastClr="FFFFFF"/></a:lt1>
<a:dk2><a:srgbClr val="44546A"/></a:dk2>
<a:lt2><a:srgbClr val="E7E6E6"/></a:lt2>
<a:accent1><a:srgbClr val="4472C4"/></a:accent1>
<a:accent2><a:srgbClr val="ED7D31"/></a:accent2>
<a:accent3><a:srgbClr val="A5A5A5"/></a:accent3>
<a:accent4><a:srgbClr val="FFC000"/></a:accent4>
<a:accent5><a:srgbClr val="5B9BD5"/></a:accent5>
<a:accent6><a:srgbClr val="70AD47"/></a:accent6>
<a:hlink><a:srgbClr val="0563C1"/></a:hlink>
<a:folHlink><a:srgbClr val="954F72"/></a:folHlink>
</a:clrScheme>
<a:fontScheme><a:majorFont><a:latin typeface="Georgia"/></a:majorFont>
<a:minorFont><a:latin typeface="Calibri"/></a:minorFont></a:fontScheme>
</a:themeElements></a:theme>`;

function renderSlideXml(inner: string, background = ''): string {
  return `<?xml version="1.0"?>
<p:sld xmlns:a="urn:a" xmlns:p="urn:p" xmlns:r="urn:r"><p:cSld>${background}<p:spTree>${inner}</p:spTree></p:cSld></p:sld>`;
}

describe('parseSlideRender', () => {
  it('membaca latar, bentuk berwarna pada posisinya, dan gaya run', () => {
    const xml = renderSlideXml(
      `<p:sp><p:nvSpPr><p:cNvPr id="2" name="Kotak"/><p:cNvSpPr/><p:nvPr/></p:nvSpPr>
       <p:spPr><a:xfrm><a:off x="914400" y="457200"/><a:ext cx="3657600" cy="914400"/></a:xfrm>
       <a:prstGeom prst="roundRect"><a:avLst/></a:prstGeom>
       <a:solidFill><a:schemeClr val="accent1"/></a:solidFill>
       <a:ln w="25400"><a:solidFill><a:srgbClr val="112233"/></a:solidFill></a:ln></p:spPr>
       <p:txBody><a:bodyPr anchor="ctr"/><a:lstStyle/>
       <a:p><a:pPr algn="ctr"/><a:r><a:rPr lang="id-ID" sz="3200" b="1" i="1" u="sng">
       <a:solidFill><a:srgbClr val="FF0000"/></a:solidFill><a:latin typeface="Georgia"/></a:rPr>
       <a:t>Judul Asli</a:t></a:r></a:p>
       <a:p><a:pPr lvl="1"><a:buChar char="•"/></a:pPr>
       <a:r><a:rPr sz="1800"/><a:t>Poin turunan</a:t></a:r></a:p>
       </p:txBody></p:sp>`,
      '<p:bg><p:bgPr><a:solidFill><a:srgbClr val="0F2A1D"/></a:solidFill><a:effectLst/></p:bgPr></p:bg>'
    );
    const render = parseSlideRender(xml, { themeXml: THEME_XML });
    expect(render.widthEmu).toBe(12192000);
    expect(render.heightEmu).toBe(6858000);
    expect(render.background).toBe('#0F2A1D');
    expect(render.shapes).toHaveLength(1);
    const shape = render.shapes[0];
    expect(shape).toMatchObject({
      kind: 'shape',
      geom: 'roundRect',
      x: 914400,
      y: 457200,
      w: 3657600,
      h: 914400,
      fill: '#4472C4',
      line: '#112233',
      lineWidthPt: 2,
      anchor: 'ctr',
    });
    expect(shape.paragraphs?.[0].align).toBe('ctr');
    expect(shape.paragraphs?.[0].runs[0]).toMatchObject({
      text: 'Judul Asli',
      sizePt: 32,
      bold: true,
      italic: true,
      underline: true,
      color: '#FF0000',
      font: 'Georgia',
    });
    expect(shape.paragraphs?.[1].bullet).toBe(true);
    expect(shape.paragraphs?.[1].level).toBe(1);
  });

  it('memetakan warna tema dan penyesuaian tint dan shade', () => {
    expect(parseThemeColors(THEME_XML).accent1).toBe('#4472C4');
    const shapeWithFill = (fill: string) =>
      `<p:sp><p:spPr><a:xfrm><a:off x="0" y="0"/><a:ext cx="100000" cy="100000"/></a:xfrm>${fill}</p:spPr></p:sp>`;
    const render = parseSlideRender(
      renderSlideXml(
        shapeWithFill('<a:solidFill><a:schemeClr val="accent1"><a:tint val="50000"/></a:schemeClr></a:solidFill>') +
          shapeWithFill('<a:solidFill><a:schemeClr val="accent1"><a:shade val="50000"/></a:schemeClr></a:solidFill>') +
          shapeWithFill('<a:solidFill><a:schemeClr val="bg1"/></a:solidFill>')
      ),
      { themeXml: THEME_XML }
    );
    expect(render.shapes.map((s) => s.fill)).toEqual(['#A2B9E2', '#223962', '#FFFFFF']);
  });

  it('memetakan bentuk anak grup lewat chOff dan chExt', () => {
    const xml = renderSlideXml(
      `<p:grpSp><p:nvGrpSpPr><p:cNvPr id="2" name="Grup"/></p:nvGrpSpPr>
       <p:grpSpPr><a:xfrm><a:off x="1000000" y="1000000"/><a:ext cx="2000000" cy="1000000"/>
       <a:chOff x="0" y="0"/><a:chExt cx="4000000" cy="2000000"/></a:xfrm></p:grpSpPr>
       <p:sp><p:spPr><a:xfrm><a:off x="2000000" y="1000000"/><a:ext cx="2000000" cy="1000000"/></a:xfrm>
       <a:solidFill><a:srgbClr val="00AA00"/></a:solidFill></p:spPr></p:sp></p:grpSp>`
    );
    const render = parseSlideRender(xml, { themeXml: THEME_XML });
    expect(render.shapes).toHaveLength(1);
    expect(render.shapes[0]).toMatchObject({ x: 2000000, y: 1500000, w: 1000000, h: 500000, fill: '#00AA00' });
  });

  it('menyelesaikan gambar tertanam jadi data URL', () => {
    const xml = renderSlideXml(
      `<p:pic><p:nvPicPr><p:cNvPr id="3" name="Foto"/></p:nvPicPr>
       <p:blipFill><a:blip r:embed="rId5"/><a:stretch><a:fillRect/></a:stretch></p:blipFill>
       <p:spPr><a:xfrm rot="5400000"><a:off x="100" y="200"/><a:ext cx="300000" cy="200000"/></a:xfrm></p:spPr></p:pic>`
    );
    const render = parseSlideRender(xml, {
      resolveImage: (relId, source) =>
        relId === 'rId5' && source === 'slide' ? 'data:image/png;base64,AAAA' : undefined,
    });
    expect(render.shapes[0]).toMatchObject({
      kind: 'picture',
      x: 100,
      y: 200,
      w: 300000,
      h: 200000,
      rotation: 90,
      imageDataUrl: 'data:image/png;base64,AAAA',
    });
  });

  it('membaca tabel sederhana jadi sel-sel bentuk', () => {
    const cell = (text: string) =>
      `<a:tc><a:txBody><a:bodyPr/><a:p><a:r><a:t>${text}</a:t></a:r></a:p></a:txBody><a:tcPr/></a:tc>`;
    const xml = renderSlideXml(
      `<p:graphicFrame><p:nvGraphicFramePr><p:cNvPr id="4" name="Tabel"/></p:nvGraphicFramePr>
       <p:xfrm><a:off x="0" y="0"/><a:ext cx="2000000" cy="500000"/></p:xfrm>
       <a:graphic><a:graphicData uri="urn:table"><a:tbl>
       <a:tblPr firstRow="1"/><a:tblGrid><a:gridCol w="1000000"/><a:gridCol w="1000000"/></a:tblGrid>
       <a:tr h="500000">${cell('Nama')}${cell('Nilai')}</a:tr>
       </a:tbl></a:graphicData></a:graphic></p:graphicFrame>`
    );
    const render = parseSlideRender(xml, { themeXml: THEME_XML });
    expect(render.shapes).toHaveLength(2);
    expect(render.shapes[0].fill).toBe('#4472C4');
    expect(render.shapes[0].paragraphs?.[0].runs[0]).toMatchObject({ text: 'Nama', bold: true, color: '#FFFFFF' });
    expect(render.shapes[1].x).toBe(1000000);
  });
});

describe('parsePptx render setia-asli', () => {
  it('mengambil ukuran, latar layout, placeholder, bentuk master, dan media', async () => {
    const png = new Uint8Array([0x89, 0x50, 0x4e, 0x47, 1, 2, 3, 4]);
    const buffer = buildZip([
      {
        name: 'ppt/presentation.xml',
        content:
          '<p:presentation xmlns:p="urn:p" xmlns:r="urn:r"><p:sldSz cx="9144000" cy="5143500"/><p:sldIdLst><p:sldId id="256" r:id="rId1"/></p:sldIdLst></p:presentation>',
      },
      {
        name: 'ppt/_rels/presentation.xml.rels',
        content: '<Relationships><Relationship Id="rId1" Target="slides/slide1.xml"/></Relationships>',
      },
      { name: 'ppt/theme/theme1.xml', content: THEME_XML },
      {
        name: 'ppt/slides/slide1.xml',
        content: renderSlideXml(
          `<p:sp><p:nvSpPr><p:cNvPr id="2" name="Judul"/><p:cNvSpPr/><p:nvPr><p:ph type="title"/></p:nvPr></p:nvSpPr>
           <p:spPr/><p:txBody><a:bodyPr/><a:p><a:r><a:t>Judul dari Placeholder</a:t></a:r></a:p></p:txBody></p:sp>
           <p:pic><p:nvPicPr><p:cNvPr id="3" name="Foto"/></p:nvPicPr>
           <p:blipFill><a:blip r:embed="rId2"/></p:blipFill>
           <p:spPr><a:xfrm><a:off x="6000000" y="3000000"/><a:ext cx="2000000" cy="1500000"/></a:xfrm></p:spPr></p:pic>`
        ),
      },
      {
        name: 'ppt/slides/_rels/slide1.xml.rels',
        content:
          '<Relationships>' +
          '<Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/slideLayout" Target="../slideLayouts/slideLayout1.xml"/>' +
          '<Relationship Id="rId2" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/image" Target="../media/image1.png"/>' +
          '</Relationships>',
      },
      { name: 'ppt/media/image1.png', content: png },
      {
        name: 'ppt/slideLayouts/slideLayout1.xml',
        content:
          `<?xml version="1.0"?><p:sldLayout xmlns:a="urn:a" xmlns:p="urn:p"><p:cSld>` +
          '<p:bg><p:bgPr><a:solidFill><a:srgbClr val="0F2A1D"/></a:solidFill></p:bgPr></p:bg>' +
          '<p:spTree><p:sp><p:nvSpPr><p:cNvPr id="2" name="Judul"/><p:cNvSpPr/><p:nvPr><p:ph type="title"/></p:nvPr></p:nvSpPr>' +
          '<p:spPr><a:xfrm><a:off x="457200" y="274638"/><a:ext cx="8229600" cy="1143000"/></a:xfrm></p:spPr>' +
          '<p:txBody><a:bodyPr/><a:p><a:r><a:t>Klik untuk judul</a:t></a:r></a:p></p:txBody></p:sp></p:spTree>' +
          '</p:cSld></p:sldLayout>',
      },
      {
        name: 'ppt/slideLayouts/_rels/slideLayout1.xml.rels',
        content:
          '<Relationships><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/slideMaster" Target="../slideMasters/slideMaster1.xml"/></Relationships>',
      },
      {
        name: 'ppt/slideMasters/slideMaster1.xml',
        content:
          `<?xml version="1.0"?><p:sldMaster xmlns:a="urn:a" xmlns:p="urn:p"><p:cSld><p:spTree>` +
          '<p:sp><p:spPr><a:xfrm><a:off x="0" y="4800000"/><a:ext cx="9144000" cy="343500"/></a:xfrm>' +
          '<a:solidFill><a:schemeClr val="accent2"/></a:solidFill></p:spPr></p:sp>' +
          '</p:spTree></p:cSld><p:txStyles><p:titleStyle><p:lvl1pPr><a:defRPr sz="4400">' +
          '<a:solidFill><a:schemeClr val="lt1"/></a:solidFill></a:defRPr></p:lvl1pPr></p:titleStyle></p:txStyles></p:sldMaster>',
      },
    ]);
    const slides = await parsePptx(buffer);
    expect(slides).toHaveLength(1);
    expect(slides[0].title).toBe('Judul dari Placeholder');
    const render = slides[0].render;
    expect(render?.widthEmu).toBe(9144000);
    expect(render?.heightEmu).toBe(5143500);
    expect(render?.background).toBe('#0F2A1D');
    // Bentuk desain master di bawah, lalu judul, lalu gambar.
    expect(render?.shapes.map((s) => s.kind)).toEqual(['shape', 'shape', 'picture']);
    expect(render?.shapes[0].fill).toBe('#ED7D31');
    expect(render?.shapes[1]).toMatchObject({ x: 457200, y: 274638, w: 8229600, h: 1143000 });
    expect(render?.shapes[1].paragraphs?.[0].runs[0]).toMatchObject({
      text: 'Judul dari Placeholder',
      sizePt: 44,
      color: '#FFFFFF',
      font: 'Georgia',
    });
    expect(render?.shapes[2].imageDataUrl).toMatch(/^data:image\/png;base64,/);
  });
});

describe('temuan pakem PR #22', () => {
  const picSlide = (title: string | null, relId: string, extra = '') =>
    renderSlideXml(
      (title
        ? `<p:sp><p:txBody><a:bodyPr/><a:p><a:r><a:t>${title}</a:t></a:r></a:p></p:txBody></p:sp>`
        : '') +
        `<p:pic><p:nvPicPr><p:cNvPr id="3" name="Foto"/></p:nvPicPr>
         <p:blipFill><a:blip r:embed="${relId}"/>${extra}</p:blipFill>
         <p:spPr><a:xfrm><a:off x="0" y="0"/><a:ext cx="6000000" cy="4000000"/></a:xfrm></p:spPr></p:pic>`
    );
  const imageRels = (relId: string, media: string) =>
    `<Relationships><Relationship Id="${relId}" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/image" Target="../media/${media}"/></Relationships>`;

  it('budget total data URL: gambar lewat budget dilewati dengan catatan jujur', async () => {
    const img = new Uint8Array(3000).fill(7);
    const buffer = buildZip([
      { name: 'ppt/slides/slide1.xml', content: picSlide('Satu', 'rId1') },
      { name: 'ppt/slides/_rels/slide1.xml.rels', content: imageRels('rId1', 'image1.png') },
      { name: 'ppt/media/image1.png', content: img },
      { name: 'ppt/slides/slide2.xml', content: picSlide('Dua', 'rId1') },
      { name: 'ppt/slides/_rels/slide2.xml.rels', content: imageRels('rId1', 'image2.png') },
      { name: 'ppt/media/image2.png', content: img },
    ]);
    // Satu gambar 3000 byte jadi data URL sekitar 4032 karakter.
    const slides = await parsePptx(buffer, { maxTotalImageDataUrlBytes: 5000 });
    expect(slides[0].render?.shapes.find((s) => s.kind === 'picture')?.imageDataUrl).toMatch(/^data:/);
    expect(slides[0].imageNote).toBeUndefined();
    expect(slides[1].render?.shapes.find((s) => s.kind === 'picture')?.imageDataUrl).toBeUndefined();
    expect(slides[1].imageNote).toMatch(/dilewati supaya tidak menghabiskan memori HP/);
  });

  it('inflate dibatasi: hasil melewati cap dibatalkan, deklarasi bohong tertangkap', async () => {
    const bomb = new Uint8Array(deflateRawSync(new Uint8Array(200000)));
    await expect(inflateRawCapped(bomb, 1000)).rejects.toThrow(/bukan PPTX/);
    const ok = await inflateRawCapped(bomb, 200000);
    expect(ok.length).toBe(200000);

    // Deklarasi ukuran hasil di central directory dikecilkan.
    // Hasil asli lebih besar, entri ditolak, slide jadi cadangan
    // tanpa teks dan nomornya tidak bergeser.
    const buffer = buildZip([
      { name: 'ppt/slides/slide1.xml', content: slideXml(['Judul Yang Panjang Sekali Untuk Tes']) },
      { name: 'ppt/slides/slide2.xml', content: slideXml(['Slide Berikutnya']) },
    ]);
    const bytes = new Uint8Array(buffer);
    const view = new DataView(buffer);
    for (let i = 0; i + 46 < bytes.length; i++) {
      if (view.getUint32(i, true) === 0x02014b50) {
        view.setUint32(i + 24, 10, true);
        break;
      }
    }
    const slides = await parsePptx(buffer);
    expect(slides).toHaveLength(2);
    expect(slides[0].title).toBe('Slide 1 (tanpa teks)');
    expect(slides[1].title).toBe('Slide Berikutnya');
  });

  it('slide hanya gambar tampil render aslinya, judul cadangan jujur', async () => {
    const png = new Uint8Array([0x89, 0x50, 0x4e, 0x47, 1, 2, 3, 4]);
    const buffer = buildZip([
      { name: 'ppt/slides/slide1.xml', content: slideXml(['Pembuka']) },
      { name: 'ppt/slides/slide2.xml', content: picSlide(null, 'rId1') },
      { name: 'ppt/slides/_rels/slide2.xml.rels', content: imageRels('rId1', 'image1.png') },
      { name: 'ppt/media/image1.png', content: png },
      { name: 'ppt/slides/slide3.xml', content: slideXml(['Penutup']) },
    ]);
    const slides = await parsePptx(buffer);
    expect(slides.map((s) => s.title)).toEqual(['Pembuka', 'Slide 2 (tanpa teks)', 'Penutup']);
    expect(slides[1].bullets).toEqual(['Slide ini hanya gambar, tanpa teks terbaca.']);
    const pic = slides[1].render?.shapes.find((s) => s.kind === 'picture');
    expect(pic?.imageDataUrl).toMatch(/^data:image\/png;base64,/);
  });

  it('flipH flipV terbaca di gambar, konektor, dan panah', () => {
    const xml = renderSlideXml(
      `<p:pic><p:blipFill><a:blip r:embed="rId1"/></p:blipFill>
       <p:spPr><a:xfrm flipH="1"><a:off x="0" y="0"/><a:ext cx="1000000" cy="500000"/></a:xfrm></p:spPr></p:pic>
       <p:cxnSp><p:spPr><a:xfrm flipV="1"><a:off x="0" y="1000000"/><a:ext cx="1000000" cy="500000"/></a:xfrm>
       <a:prstGeom prst="straightConnector1"><a:avLst/></a:prstGeom>
       <a:ln><a:solidFill><a:srgbClr val="FF0000"/></a:solidFill><a:tailEnd type="arrow"/></a:ln></p:spPr></p:cxnSp>
       <p:sp><p:spPr><a:xfrm flipH="1" flipV="1"><a:off x="0" y="2000000"/><a:ext cx="1000000" cy="500000"/></a:xfrm>
       <a:prstGeom prst="rightArrow"><a:avLst/></a:prstGeom>
       <a:solidFill><a:srgbClr val="00AA00"/></a:solidFill></p:spPr></p:sp>`
    );
    const render = parseSlideRender(xml, { resolveImage: () => 'data:image/png;base64,AAAA' });
    const [pic, connector, arrow] = render.shapes;
    // Cermin ditulis rotasi 180 plus flipV, matriksnya sama.
    expect(pic.flipV).toBe(true);
    expect(pic.rotation).toBe(180);
    expect(connector.geom).toBe('straightConnector1');
    expect(connector.flipV).toBe(true);
    expect(connector.rotation).toBeUndefined();
    // flipH plus flipV setara rotasi 180 tanpa cermin.
    expect(arrow.rotation).toBe(180);
    expect(arrow.flipV).toBeUndefined();
  });

  it('crop a:srcRect terbaca sebagai pecahan', () => {
    const xml = renderSlideXml(
      `<p:pic><p:blipFill><a:blip r:embed="rId1"/><a:srcRect l="25000" t="10000" r="5000" b="20000"/><a:stretch><a:fillRect/></a:stretch></p:blipFill>
       <p:spPr><a:xfrm><a:off x="0" y="0"/><a:ext cx="1000000" cy="500000"/></a:xfrm></p:spPr></p:pic>`
    );
    const render = parseSlideRender(xml, { resolveImage: () => 'data:image/png;base64,AAAA' });
    expect(render.shapes[0].imageCrop).toEqual({ left: 0.25, top: 0.1, right: 0.05, bottom: 0.2 });
  });

  it('sldSz rusak jatuh ke ukuran standar', async () => {
    expect(validSlideSize(9144000, 5143500)).toEqual({ widthEmu: 9144000, heightEmu: 5143500 });
    expect(validSlideSize(0, 5143500)).toEqual({ widthEmu: 12192000, heightEmu: 6858000 });
    expect(validSlideSize(-5, -5)).toEqual({ widthEmu: 12192000, heightEmu: 6858000 });
    expect(validSlideSize(Number.NaN, 100)).toEqual({ widthEmu: 12192000, heightEmu: 6858000 });
    expect(validSlideSize(999999999, 6858000)).toEqual({ widthEmu: 12192000, heightEmu: 6858000 });
    expect(validSlideSize(undefined, undefined)).toEqual({ widthEmu: 12192000, heightEmu: 6858000 });

    const buffer = buildZip([
      {
        name: 'ppt/presentation.xml',
        content:
          '<p:presentation xmlns:p="urn:p" xmlns:r="urn:r"><p:sldSz cx="0" cy="-12"/><p:sldIdLst><p:sldId id="256" r:id="rId1"/></p:sldIdLst></p:presentation>',
      },
      {
        name: 'ppt/_rels/presentation.xml.rels',
        content: '<Relationships><Relationship Id="rId1" Target="slides/slide1.xml"/></Relationships>',
      },
      { name: 'ppt/slides/slide1.xml', content: picSlide('Judul', 'rId9') },
    ]);
    const slides = await parsePptx(buffer);
    expect(slides[0].render?.widthEmu).toBe(12192000);
    expect(slides[0].render?.heightEmu).toBe(6858000);
  });
});
