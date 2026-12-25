import type { AIMode, Message, APIError, OpenRouterResponse } from './types';

const OPENROUTER_API_URL = 'https://openrouter.ai/api/v1/chat/completions';
// Free mode engine. The server picks the model and holds the key.
const MEOWLABS_API_URL = 'https://api.meowlabs.id/sidang/chat';
const TIMEOUT_MS = 30000;
const MEOWLABS_TIMEOUT_MS = 100000;

/**
 * Build the request body for OpenRouter API
 */
export function buildOpenRouterRequest(
  messages: Message[],
  systemPrompt: string,
  modelId: string
) {
  const formattedMessages = [
    { role: 'system' as const, content: systemPrompt },
    ...messages
      .filter((m) => m.role !== 'system')
      .map((m) => ({
        role: m.role,
        content: m.content,
      })),
  ];

  return {
    model: modelId,
    messages: formattedMessages,
  };
}

/**
 * Pangkas riwayat untuk mode gratis: server menolak total di atas
 * 24000 karakter dan 40 pesan. System prompt dan prompt awal selalu
 * dipertahankan, giliran tengah tertua dibuang lebih dulu.
 */
export function trimMessagesForFreeMode<T extends { role: string; content: string }>(
  messages: T[],
  maxChars = 22000,
  maxMessages = 38
): T[] {
  const total = () => messages.reduce((sum, m) => sum + m.content.length, 0);
  const kept = [...messages];
  while (kept.length > 3 && (total() > maxChars || kept.length > maxMessages)) {
    // Indeks 0 system, 1 prompt awal. Buang giliran tertua sesudahnya.
    kept.splice(2, 1);
    messages = kept;
  }
  return kept;
}

/**
 * Check if an error is an OpenRouter error response
 */
function isOpenRouterError(
  error: unknown
): error is { error: { message: string; code: string } } {
  return (
    typeof error === 'object' &&
    error !== null &&
    'error' in error &&
    typeof (error as { error: unknown }).error === 'object'
  );
}

/**
 * Parse OpenRouter error response into user-friendly message
 */
function parseOpenRouterError(error: {
  error: { message: string; code: string };
}): APIError {
  const { message } = error.error;
  const code = String(error.error.code ?? '');
  const lower = (message || '').toLowerCase();

  if (
    code === '401' ||
    code === '403' ||
    code === 'invalid_api_key' ||
    code === 'unauthorized' ||
    lower.includes('user not found') ||
    lower.includes('invalid api key') ||
    lower.includes('no auth credentials')
  ) {
    return {
      type: 'AUTH_ERROR',
      message: 'API key OpenRouter tidak valid atau sudah tidak aktif. Periksa key kamu, lalu coba lagi.',
      retryable: false,
    };
  }

  if (code === '429' || code === 'rate_limit_exceeded') {
    return {
      type: 'RATE_LIMIT_ERROR',
      message: 'Batas permintaan tercapai. Silakan tunggu beberapa saat.',
      retryable: true,
    };
  }

  if (code === 'invalid_request') {
    return {
      type: 'INVALID_REQUEST_ERROR',
      message: message || 'Permintaan tidak valid.',
      retryable: false,
    };
  }

  return {
    type: 'SERVER_ERROR',
    message: message || 'Terjadi kesalahan pada server.',
    retryable: true,
  };
}

/**
 * Handle API errors and convert to user-friendly format
 */
export function handleAPIError(error: unknown): APIError {
  if (error instanceof TypeError && error.message.includes('fetch')) {
    return {
      type: 'NETWORK_ERROR',
      message: 'Tidak dapat terhubung ke server. Periksa koneksi internet Anda.',
      retryable: true,
    };
  }

  if (error instanceof DOMException && error.name === 'AbortError') {
    return {
      type: 'TIMEOUT_ERROR',
      message: 'Permintaan timeout setelah 30 detik. Silakan coba lagi.',
      retryable: true,
    };
  }

  if (isOpenRouterError(error)) {
    return parseOpenRouterError(error);
  }

  return {
    type: 'UNKNOWN_ERROR',
    message: 'Terjadi kesalahan. Silakan coba lagi.',
    originalError: error,
    retryable: true,
  };
}

/**
 * Send a message to the AI examiner.
 * Mode 'meowlabs' (default): free, no API key, Meow Labs engine picks the model.
 * Mode 'byok': the user's own OpenRouter key and chosen model.
 */
export async function sendMessage(
  messages: Message[],
  systemPrompt: string,
  modelId: string,
  apiKey: string,
  mode: AIMode = 'meowlabs',
  opts: { maxTokens?: number; brief?: boolean; personaId?: string; task?: 'examiner' | 'feedback' | 'review' } = {}
): Promise<string> {
  // Jawaban penguji pendek: suara lebih cepat mulai, sidang lisan
  // memang satu pertanyaan sekali bicara.
  const effectivePrompt = opts.brief
    ? `${systemPrompt}\n\nBATAS JAWABAN: maksimal 2 kalimat dan 55 kata, SATU pertanyaan saja. Tanpa basa-basi panjang, tanpa mengulang jawaban mahasiswa.`
    : systemPrompt;
  const controller = new AbortController();
  const timeoutId = setTimeout(
    () => controller.abort(),
    mode === 'meowlabs' ? MEOWLABS_TIMEOUT_MS : TIMEOUT_MS
  );

  try {
    const requestBody = buildOpenRouterRequest(messages, effectivePrompt, modelId);

    if (mode === 'meowlabs') {
      const response = await fetch(MEOWLABS_API_URL, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        // Mode gratis: server membangun system prompt dari personaId
        // dan task, mengunci model, suhu, dan max tokens. System
        // prompt klien tidak dikirim.
        body: JSON.stringify({
          messages: trimMessagesForFreeMode(requestBody.messages.filter((m) => m.role !== 'system')),
          personaId: opts.personaId,
          task: opts.task ?? 'examiner',
          brief: opts.brief === true,
        }),
        signal: controller.signal,
      });
      const data = (await response.json().catch(() => null)) as
        | { content?: string; error?: string }
        | null;
      if (!response.ok || !data?.content) {
        throw {
          type: response.status === 429 ? 'RATE_LIMIT_ERROR' : 'SERVER_ERROR',
          message:
            data?.error ||
            'Mesin AI Meow Labs sedang tidak bisa menjawab. Coba lagi, atau pakai API key kamu sendiri.',
          retryable: true,
        } satisfies APIError;
      }
      return data.content;
    }

    const response = await fetch(OPENROUTER_API_URL, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${apiKey}`,
        'HTTP-Referer': process.env.NEXT_PUBLIC_SITE_URL || 'http://localhost:3000',
        'X-Title': process.env.NEXT_PUBLIC_SITE_NAME || 'Platform Sidang AI',
      },
      body: JSON.stringify({ ...requestBody, max_tokens: opts.maxTokens ?? 260 }),
      signal: controller.signal,
    });

    const data: OpenRouterResponse = await response.json();

    if (!response.ok || data.error) {
      throw data;
    }

    if (!data.choices || data.choices.length === 0) {
      throw new Error('No response from API');
    }

    return data.choices[0].message.content;
  } catch (error) {
    if (
      error &&
      typeof error === 'object' &&
      'type' in error &&
      'message' in error &&
      'retryable' in error
    ) {
      throw error;
    }
    throw handleAPIError(error);
  } finally {
    clearTimeout(timeoutId);
  }
}

/**
 * Generate initial question based on thesis info
 */
export function generateInitialPrompt(
  thesisTitle: string,
  thesisContext: string,
  fieldOfStudy: string
): string {
  return `Mahasiswa akan sidang dengan judul: "${thesisTitle}"

Bidang Studi: ${fieldOfStudy}

Konteks penelitian:
${thesisContext}

Mulailah sesi sidang dengan memperkenalkan diri sebagai dosen penguji, lalu ajukan pertanyaan pertama tentang penelitian ini. Fokus pada aspek yang paling penting untuk diuji.`;
}

/**
 * Generate feedback prompt for session summary
 */
export function generateFeedbackPrompt(messages: Message[]): string {
  const conversation = messages
    .filter((m) => m.role !== 'system')
    .map((m) => `${m.role === 'user' ? 'Mahasiswa' : 'Penguji'}: ${m.content}`)
    .join('\n\n');

  return `Berdasarkan sesi sidang berikut, berikan evaluasi dalam format JSON:

${conversation}

Berikan evaluasi dalam format JSON berikut (HANYA JSON, tanpa teks lain):
{
  "overallScore": [angka 1-100],
  "strengths": ["kelebihan 1", "kelebihan 2", "kelebihan 3"],
  "improvements": ["saran perbaikan 1", "saran perbaikan 2", "saran perbaikan 3"],
  "summary": "ringkasan evaluasi dalam 2-3 kalimat"
}`;
}
