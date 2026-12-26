'use client';

import { useState, useRef, useEffect } from 'react';
import Link from 'next/link';
import { useApp } from '@/lib/context';
import { extractTextFromFile, getDocumentStats, chunkText } from '@/lib/document';
import { sendMessage } from '@/lib/openrouter';
import type { ReviewFeedback, DocumentError } from '@/lib/types';
import { ApiKeyRiskNote, ModeSelect } from '@/components/ui';

export default function ReviewPage() {
  const { state, selectModel, setMode, setLoading, setError, availableModels } = useApp();
  
  const [apiKey, setApiKey] = useState('');
  const [showApiKeyInput, setShowApiKeyInput] = useState(false);
  const [documentText, setDocumentText] = useState('');
  const [fileName, setFileName] = useState('');
  const [feedback, setFeedback] = useState<ReviewFeedback[]>([]);
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  
  const fileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    const savedKey = localStorage.getItem('openrouter-api-key');
    if (savedKey) setApiKey(savedKey);
  }, []);
  

  const stats = documentText ? getDocumentStats(documentText) : null;

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setLoading(true); setError(null); setFeedback([]);
    try {
      const text = await extractTextFromFile(file);
      setDocumentText(text); setFileName(file.name);
    } catch (error) {
      setError((error as DocumentError).message);
    } finally {
      setLoading(false);
    }
  };

  const handleAnalyze = async () => {
    if (!documentText.trim()) { setError('Masukkan teks dokumen terlebih dahulu'); return; }
    if (state.mode === 'byok' && !apiKey) { setShowApiKeyInput(true); return; }

    setIsAnalyzing(true); setFeedback([]); setError(null);
    try {
      const chunks = chunkText(documentText, 6000);
      const allFeedback: ReviewFeedback[] = [];

      for (let i = 0; i < chunks.length; i++) {
        const prompt = `Analisis bagian ${i + 1} dari ${chunks.length} dokumen skripsi/tesis berikut dan berikan feedback dalam format JSON array:

${chunks[i]}

Berikan feedback dalam format JSON array berikut (HANYA JSON, tanpa teks lain):
[{"category": "structure|argument|methodology|citation|general", "severity": "info|warning|error", "message": "deskripsi masalah", "suggestion": "saran perbaikan"}]`;

        const response = await sendMessage(
          [{ id: 'review', role: 'user', content: prompt, timestamp: new Date().toISOString() }],
          'Kamu adalah reviewer akademik yang memberikan feedback konstruktif untuk skripsi/tesis.',
          state.selectedModel, apiKey, state.mode, { task: 'review' }
        );
        const jsonMatch = response.match(/\[[\s\S]*\]/);
        if (jsonMatch) allFeedback.push(...JSON.parse(jsonMatch[0]) as ReviewFeedback[]);
      }
      setFeedback(allFeedback);
    } catch (error) {
      setError((error as { message: string }).message);
    } finally {
      setIsAnalyzing(false);
    }
  };

  const severityColors = {
    info: 'bg-[#EAF2EC] border-primary/30 text-blue-300',
    warning: 'bg-[#FFFBF0] border-warning/40 text-amber-300',
    error: 'bg-red-500/10 border-danger/40 text-danger',
  };

  const categoryLabels: Record<string, string> = {
    structure: 'Struktur', argument: 'Argumen', methodology: 'Metodologi', citation: 'Sitasi', general: 'Umum',
  };

  return (
    <div className="min-h-screen bg-paper text-ink">

      <header className="border-b border-line bg-paper">
        <div className="max-w-7xl mx-auto px-4 py-4 flex items-center gap-4">
          <Link href="/" className="inline-flex min-h-[44px] items-center pr-2 text-secondary hover:text-ink">Kembali</Link>
          <h1 className="text-xl font-bold text-ink">Review Dokumen</h1>
        </div>
      </header>

      <main className="max-w-4xl mx-auto px-4 py-8">
        <div className="bg-surface rounded-[10px] border border-line shadow-subtle p-6 mb-6">
          <h2 className="font-semibold text-ink mb-4">Upload atau Paste Dokumen</h2>
          
          <div className="mb-4">
            <input ref={fileInputRef} type="file" accept=".pdf,.docx,.txt" onChange={handleFileUpload} className="hidden" />
            <button onClick={() => fileInputRef.current?.click()} disabled={state.isLoading}
              className="inline-flex min-h-[44px] items-center px-4 py-2 bg-primary text-white rounded-lg hover:opacity-90 disabled:opacity-50">
              Upload PDF/DOCX/TXT
            </button>
            {fileName && <span className="ml-3 text-secondary">{fileName}</span>}
          </div>

          <div>
            <label className="block text-sm font-medium text-secondary mb-2">Atau paste teks dokumen:</label>
            <textarea
              value={documentText}
              onChange={(e) => { setDocumentText(e.target.value); setFileName(''); setFeedback([]); }}
              rows={10}
              className="w-full px-4 py-3 bg-paper border border-line rounded-lg text-ink placeholder:text-muted focus:outline-none focus:border-primary font-mono text-sm resize-none"
              placeholder="Paste teks skripsi/tesis Anda di sini..."
            />
          </div>

          {stats && (
            <div className="mt-4 flex gap-4 text-sm text-secondary">
              <span>{stats.words.toLocaleString()} kata</span>
              <span>{stats.paragraphs} paragraf</span>
              <span>⏱~{stats.estimatedReadingTime} menit baca</span>
            </div>
          )}

          <div className="mt-4 pt-4 border-t border-line">
            <ModeSelect mode={state.mode} onChange={setMode} />
          </div>

          {state.mode === 'byok' && (
          <div className="mt-4 pt-4 border-t border-line">
            <label htmlFor="review-model" className="block text-sm font-medium text-secondary mb-2">Model AI</label>
            <select id="review-model" value={state.selectedModel} onChange={(e) => selectModel(e.target.value)}
              className="w-full max-w-xs px-4 py-3 bg-surface border border-line rounded-lg text-ink focus:outline-none focus:border-primary">
              <optgroup label="Model Gratis">
                {availableModels.filter((m) => m.isFree).map((model) => (
                  <option key={model.id} value={model.id}>{model.name}</option>
                ))}
              </optgroup>
              <optgroup label="Model Berbayar (saldo key kamu)">
                {availableModels.filter((m) => !m.isFree).map((model) => (
                  <option key={model.id} value={model.id}>{model.name}</option>
                ))}
              </optgroup>
            </select>
            <p className="text-xs text-muted mt-2">
              Daftar model gratis diperbarui dari katalog OpenRouter.
            </p>
          </div>
          )}

          <button onClick={handleAnalyze} disabled={!documentText.trim() || isAnalyzing}
            className="mt-4 w-full py-4 bg-primary text-white font-semibold rounded-lg hover:opacity-90 disabled:opacity-50">
            {isAnalyzing ? 'Menganalisis...' : 'Analisis Dokumen'}
          </button>
        </div>

        {state.error && (
          <div className="mb-6 p-4 bg-[#FDECEC] border border-danger/40 rounded-lg text-danger">{state.error}</div>
        )}

        {feedback.length > 0 && (
          <div className="bg-surface rounded-[10px] border border-line shadow-subtle p-6">
            <h2 className="font-semibold text-ink mb-4">Hasil Review ({feedback.length} temuan)</h2>
            <div className="space-y-4">
              {feedback.map((item, index) => (
                <div key={index} className={`p-4 border rounded-lg ${severityColors[item.severity]}`}>
                  <div className="flex items-center gap-2 mb-2">
                    <span className="text-sm font-medium">{categoryLabels[item.category] || item.category}</span>
                    <span className={`text-xs px-2 py-0.5 rounded ${item.severity === 'error' ? 'bg-red-500/30' : item.severity === 'warning' ? 'bg-[#FFF4DE]' : 'bg-blue-500/30'}`}>
                      {item.severity === 'error' ? 'Penting' : item.severity === 'warning' ? 'Perhatian' : 'ℹInfo'}
                    </span>
                  </div>
                  <p className="font-medium mb-2 text-ink">{item.message}</p>
                  <p className="text-sm opacity-80"><strong>Saran:</strong> {item.suggestion}</p>
                </div>
              ))}
            </div>
          </div>
        )}
      </main>

      {showApiKeyInput && (
        <div className="fixed inset-0 bg-black/70  flex items-center justify-center z-50 p-4">
          <div className="bg-surface border border-line rounded-[10px] p-6 max-w-md w-full">
            <h3 className="text-xl font-semibold text-ink mb-4">Masukkan API Key</h3>
            <ApiKeyRiskNote />
            <input type="password" value={apiKey} onChange={(e) => setApiKey(e.target.value)} placeholder="sk-or-..."
              className="w-full px-4 py-3 bg-paper border border-line rounded-lg text-ink placeholder:text-muted mt-4 mb-4 focus:outline-none focus:border-primary" />
            <div className="flex gap-3 justify-end">
              <button onClick={() => setShowApiKeyInput(false)} className="px-4 py-2 text-secondary hover:text-ink">Batal</button>
              <button onClick={() => { localStorage.setItem('openrouter-api-key', apiKey); setShowApiKeyInput(false); handleAnalyze(); }}
                disabled={!apiKey.trim()} className="px-6 py-2 bg-primary text-white rounded-lg disabled:opacity-50">
                Simpan & Analisis
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
