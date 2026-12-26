import type { DocumentError } from './types';

export interface PdfTextItem {
  x: number;
  y: number;
  width?: number;
  str: string;
}

/**
 * Batas ukuran file sebelum parse di browser. PDF, DOCX, dan TXT
 * dibaca utuh ke memori tab, file raksasa membuat tab macet sebelum
 * teks apa pun keluar. Angka sejajar cap PPTX 20 MB di pptx.ts. DOCX
 * lebih ketat karena isinya zip, 10 MB DOCX sudah sangat besar
 * untuk skripsi atau tesis. TXT paling ketat, 5 MB teks polos sudah
 * jutaan kata, jauh di atas skripsi mana pun.
 */
export const PDF_MAX_BYTES = 20 * 1024 * 1024;
export const DOCX_MAX_BYTES = 10 * 1024 * 1024;
export const TXT_MAX_BYTES = 5 * 1024 * 1024;

function assertDocumentSize(file: File, kind: 'PDF' | 'DOCX' | 'TXT', maxBytes: number): void {
  if (file.size <= maxBytes) return;
  const sizeMb = (file.size / (1024 * 1024)).toFixed(1).replace('.', ',');
  const maxMb = Math.round(maxBytes / (1024 * 1024));
  throw {
    type: 'TOO_LARGE',
    message: `File ${kind} terlalu besar (${sizeMb} MB). Maksimal ${maxMb} MB. Kompres file-nya, atau upload bagian yang perlu saja.`,
  } as DocumentError;
}

// Celah antar item lebih besar dari ini dianggap batas kolom, bukan spasi kata.
// Spasi kata dan justifikasi umumnya di bawah 15pt, celah kolom di atas 30pt.
const COLUMN_GAP = 28;

interface Segment {
  x: number;
  y: number;
  text: string;
}

/**
 * Kelompokkan item teks PDF jadi baris.
 * Item dua kolom pada Y sama tidak diinterleave kiri-kanan: segmen yang
 * terpisah celah besar jadi baris sendiri, dan bila batas kolom konsisten
 * di banyak baris, kolom kiri dikeluarkan utuh sebelum kolom kanan.
 */
export function groupPdfItemsIntoLines(items: PdfTextItem[]): string[] {
  const rows = new Map<number, PdfTextItem[]>();
  for (const item of items) {
    if (!item.str.trim()) continue;
    const y = Math.round(item.y);
    const row = rows.get(y) ?? [];
    row.push(item);
    rows.set(y, row);
  }

  const segments: Segment[] = [];
  for (const [y, parts] of rows) {
    const sorted = [...parts].sort((a, b) => a.x - b.x);
    let current: PdfTextItem[] = [sorted[0]];
    for (let i = 1; i < sorted.length; i++) {
      const prev = sorted[i - 1];
      const prevEnd = prev.x + (prev.width ?? prev.str.length * 5);
      if (sorted[i].x - prevEnd > COLUMN_GAP) {
        segments.push({ x: current[0].x, y, text: current.map((p) => p.str).join(' ') });
        current = [sorted[i]];
      } else {
        current.push(sorted[i]);
      }
    }
    segments.push({ x: current[0].x, y, text: current.map((p) => p.str).join(' ') });
  }

  // Batas kolom konsisten: banyak segmen mulai jauh di kanan margin kiri.
  const starts = segments.map((s) => s.x).sort((a, b) => a - b);
  const leftMargin = starts[0] ?? 0;
  const rightStarts = starts.filter((x) => x - leftMargin > 120);
  const hasColumns = rightStarts.length >= 3;
  if (!hasColumns) {
    return segments.sort((a, b) => b.y - a.y || a.x - b.x).map((s) => s.text);
  }

  const splitX = rightStarts[Math.floor(rightStarts.length / 2)] - 20;
  const left = segments.filter((s) => s.x < splitX).sort((a, b) => b.y - a.y);
  const right = segments.filter((s) => s.x >= splitX).sort((a, b) => b.y - a.y);
  return [...left, ...right].map((s) => s.text);
}


/**
 * Extract text from DOCX file using mammoth
 */
export async function extractTextFromDOCX(file: File): Promise<string> {
  assertDocumentSize(file, 'DOCX', DOCX_MAX_BYTES);
  try {
    const mammoth = await import('mammoth');
    const arrayBuffer = await file.arrayBuffer();
    const result = await mammoth.extractRawText({ arrayBuffer });
    
    if (!result.value.trim()) {
      throw {
        type: 'EMPTY_CONTENT',
        message: 'File DOCX tidak mengandung teks yang dapat dibaca.',
      } as DocumentError;
    }
    
    return result.value.trim();
  } catch (error) {
    if ((error as DocumentError).type) {
      throw error;
    }
    throw {
      type: 'PARSE_ERROR',
      message: 'Gagal membaca file DOCX. Pastikan file tidak rusak atau terproteksi.',
    } as DocumentError;
  }
}

/**
 * Extract text from PDF file using pdf.js
 * Note: Requires pdfjs-dist to be installed
 */
export async function extractTextFromPDF(file: File): Promise<string> {
  assertDocumentSize(file, 'PDF', PDF_MAX_BYTES);
  try {
    // Dynamic import to avoid SSR issues
    // Legacy build: ada polyfill untuk API baru seperti Uint8Array.toHex
    // yang belum ada di browser/WebView lama.
    const pdfjsLib = await import('pdfjs-dist/legacy/build/pdf.mjs');

    // Worker dibundel lokal. CDN pernah 404 karena nama file berubah
    // dari .js ke .mjs, dan versi terpasang bisa beda dari CDN.
    pdfjsLib.GlobalWorkerOptions.workerSrc = new URL(
      'pdfjs-dist/legacy/build/pdf.worker.min.mjs',
      import.meta.url
    ).toString();

    const arrayBuffer = await file.arrayBuffer();
    const pdf = await pdfjsLib.getDocument({ data: arrayBuffer }).promise;

    let fullText = '';

    for (let i = 1; i <= pdf.numPages; i++) {
      const page = await pdf.getPage(i);
      const textContent = await page.getTextContent();
      // Kelompokkan item per baris dari koordinat. Menggabung semua
      // dengan spasi menghapus struktur sampul, judul tidak bisa ditebak.
      const items: PdfTextItem[] = [];
      for (const item of textContent.items) {
        if (!('str' in item) || !item.str.trim()) continue;
        items.push({ x: item.transform[4], y: item.transform[5], width: item.width, str: item.str });
      }
      const pageText = groupPdfItemsIntoLines(items).join('\n');
      fullText += pageText + '\n\n';
    }

    if (!fullText.trim()) {
      throw {
        type: 'EMPTY_CONTENT',
        message: 'File PDF tidak mengandung teks yang dapat dibaca.',
      } as DocumentError;
    }

    return fullText.trim();
  } catch (error) {
    if ((error as DocumentError).type) {
      throw error;
    }
    console.error('PDF extract failed:', (error as Error)?.name, (error as Error)?.message);
    throw {
      type: 'PARSE_ERROR',
      message: 'Gagal membaca file PDF. Pastikan file tidak rusak atau terproteksi.',
    } as DocumentError;
  }
}

/**
 * Check if file is a valid document type
 */
export function isValidDocumentType(file: File): boolean {
  const validTypes = [
    'application/pdf',
    'application/vnd.openxmlformats-officedocument.wordprocessingml.document', // .docx
    'text/plain',
  ];
  return validTypes.includes(file.type);
}

/**
 * Get file extension
 */
export function getFileExtension(filename: string): string {
  return filename.split('.').pop()?.toLowerCase() || '';
}

/**
 * Extract text from file based on type
 */
export async function extractTextFromFile(file: File): Promise<string> {
  const extension = getFileExtension(file.name);

  if (extension === 'pdf' || file.type === 'application/pdf') {
    return extractTextFromPDF(file);
  }

  if (extension === 'txt' || file.type === 'text/plain') {
    assertDocumentSize(file, 'TXT', TXT_MAX_BYTES);
    return file.text();
  }

  if (extension === 'docx' || file.type === 'application/vnd.openxmlformats-officedocument.wordprocessingml.document') {
    return extractTextFromDOCX(file);
  }

  throw {
    type: 'INVALID_FORMAT',
    message: 'Format file tidak didukung. Gunakan PDF, DOCX, atau TXT.',
  } as DocumentError;
}

/**
 * Chunk text into smaller pieces for processing
 * Preserves paragraph boundaries where possible
 */
export function chunkText(text: string, maxLength: number = 4000): string[] {
  if (text.length <= maxLength) {
    return [text];
  }

  const chunks: string[] = [];
  const paragraphs = text.split(/\n\n+/);

  let currentChunk = '';

  for (const paragraph of paragraphs) {
    // If single paragraph is too long, split by sentences
    if (paragraph.length > maxLength) {
      if (currentChunk) {
        chunks.push(currentChunk.trim());
        currentChunk = '';
      }

      const sentences = paragraph.split(/(?<=[.!?])\s+/);
      for (const sentence of sentences) {
        if (currentChunk.length + sentence.length + 1 > maxLength) {
          if (currentChunk) {
            chunks.push(currentChunk.trim());
          }
          // If single sentence is too long, force split
          if (sentence.length > maxLength) {
            for (let i = 0; i < sentence.length; i += maxLength) {
              chunks.push(sentence.slice(i, i + maxLength));
            }
            currentChunk = '';
          } else {
            currentChunk = sentence;
          }
        } else {
          currentChunk += (currentChunk ? ' ' : '') + sentence;
        }
      }
    } else if (currentChunk.length + paragraph.length + 2 > maxLength) {
      chunks.push(currentChunk.trim());
      currentChunk = paragraph;
    } else {
      currentChunk += (currentChunk ? '\n\n' : '') + paragraph;
    }
  }

  if (currentChunk.trim()) {
    chunks.push(currentChunk.trim());
  }

  return chunks;
}

/**
 * Estimate reading time in minutes
 */
export function estimateReadingTime(text: string): number {
  const wordsPerMinute = 200;
  const words = text.split(/\s+/).length;
  return Math.ceil(words / wordsPerMinute);
}

/**
 * Get document statistics
 */
export function getDocumentStats(text: string): {
  characters: number;
  words: number;
  paragraphs: number;
  estimatedReadingTime: number;
} {
  const characters = text.length;
  const words = text.split(/\s+/).filter((w) => w.length > 0).length;
  const paragraphs = text.split(/\n\n+/).filter((p) => p.trim().length > 0).length;
  const estimatedReadingTime = estimateReadingTime(text);

  return {
    characters,
    words,
    paragraphs,
    estimatedReadingTime,
  };
}
