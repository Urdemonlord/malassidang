'use client';

import { useState, useRef, useEffect } from 'react';
import Link from 'next/link';
import { useApp } from '@/lib/context';
import { extractTextFromFile, getDocumentStats, chunkText } from '@/lib/document';
import { sendMessage } from '@/lib/openrouter';
import { AVAILABLE_MODELS } from '@/lib/config';
import type { ReviewFeedback, DocumentError } from '@/lib/types';

export default function ReviewPage() {
  const { state, selectModel, setLoading, setError } = useApp();
  
  const [apiKey, setApiKey] = useState('');
  const [showApiKeyInput, setShowApiKeyInput] = useState(false);
  const [documentText, setDocumentText] = useState('');
  const [fileName, setFileName] = useState('');
  const [feedback, setFeedback] = useState<ReviewFeedback[]>([]);
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  
  const fileInputRef = useRef<HTMLInputElement>(null);
  
  // Dynamic model fetching
  const [dynamicModels, setDynamicModels] = useState<{ id: string; name: string; isFree: boolean }[]>([]);
  const [isLoadingModels, setIsLoadingModels] = useState(false);
  const [showAllModels, setShowAllModels] = useState(false);

  useEffect(() => {
    const savedKey = localStorage.getItem('openrouter-api-key');
    if (savedKey) setApiKey(savedKey);
  }, []);

  // Fetch models from OpenRouter API
  const fetchOpenRouterModels = async () => {
    if (!apiKey) return;
    setIsLoadingModels(true);
    try {
      const res = await fetch('https://openrouter.ai/api/v1/models', {
        headers: { Authorization: `Bearer ${apiKey}` },
      });
      if (res.ok) {
        const data = await res.json();
        const allModels = data.data.map((m: { id: string; name?: string; pricing?: { prompt: string; completion: string } }) => ({
          id: m.id,
          name: m.name || m.id,
          isFree: m.pricing?.prompt === '0' && m.pricing?.completion === '0',
        }));
        allModels.sort((a: { isFree: boolean; name: string }, b: { isFree: boolean; name: string }) => {
          if (a.isFree && !b.isFree) return -1;
          if (!a.isFree && b.isFree) return 1;
          return a.name.localeCompare(b.name);
        });
        setDynamicModels(allModels);
        setShowAllModels(true);
      }
    } catch (e) {
      console.error('Failed to fetch models:', e);
    }
    setIsLoadingModels(false);
  };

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
    if (!apiKey) { setShowApiKeyInput(true); return; }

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
          state.selectedModel, apiKey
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
    info: 'bg-blue-500/10 border-blue-500/30 text-blue-300',
    warning: 'bg-amber-500/10 border-amber-500/30 text-amber-300',
    error: 'bg-red-500/10 border-red-500/30 text-red-300',
  };

  const categoryLabels: Record<string, string> = {
    structure: '📝 Struktur', argument: '💬 Argumen', methodology: '🔬 Metodologi', citation: '📚 Sitasi', general: '📋 Umum',
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-900 via-purple-900 to-slate-900">
      <div className="fixed inset-0 overflow-hidden pointer-events-none">
        <div className="absolute -top-40 -right-40 w-80 h-80 bg-cyan-500 rounded-full mix-blend-multiply filter blur-3xl opacity-10 animate-pulse" />
      </div>

      <header className="relative z-10 border-b border-white/10 backdrop-blur-md bg-white/5">
        <div className="max-w-7xl mx-auto px-4 py-4 flex items-center gap-4">
          <Link href="/" className="text-purple-300 hover:text-white">← Kembali</Link>
          <h1 className="text-xl font-bold text-white">📄 Review Dokumen</h1>
        </div>
      </header>

      <main className="relative z-10 max-w-4xl mx-auto px-4 py-8">
        <div className="bg-white/5 backdrop-blur-sm rounded-2xl border border-white/10 p-6 mb-6">
          <h2 className="font-semibold text-white mb-4">📤 Upload atau Paste Dokumen</h2>
          
          <div className="mb-4">
            <input ref={fileInputRef} type="file" accept=".pdf,.docx,.txt" onChange={handleFileUpload} className="hidden" />
            <button onClick={() => fileInputRef.current?.click()} disabled={state.isLoading}
              className="px-4 py-2 bg-gradient-to-r from-cyan-500 to-blue-600 text-white rounded-xl hover:opacity-90 disabled:opacity-50">
              📁 Upload PDF/DOCX/TXT
            </button>
            {fileName && <span className="ml-3 text-purple-300">{fileName}</span>}
          </div>

          <div>
            <label className="block text-sm font-medium text-purple-200 mb-2">Atau paste teks dokumen:</label>
            <textarea
              value={documentText}
              onChange={(e) => { setDocumentText(e.target.value); setFileName(''); setFeedback([]); }}
              rows={10}
              className="w-full px-4 py-3 bg-white/10 border border-white/20 rounded-xl text-white placeholder-white/50 focus:outline-none focus:border-purple-500 font-mono text-sm resize-none"
              placeholder="Paste teks skripsi/tesis Anda di sini..."
            />
          </div>

          {stats && (
            <div className="mt-4 flex gap-4 text-sm text-purple-300">
              <span>📝 {stats.words.toLocaleString()} kata</span>
              <span>📄 {stats.paragraphs} paragraf</span>
              <span>⏱️ ~{stats.estimatedReadingTime} menit baca</span>
            </div>
          )}

          <div className="mt-4 pt-4 border-t border-white/10">
            <div className="flex items-center justify-between mb-2">
              <label className="text-sm font-medium text-purple-200">Model AI</label>
              {apiKey && (
                <button
                  onClick={fetchOpenRouterModels}
                  disabled={isLoadingModels}
                  className="text-xs px-3 py-1 bg-purple-500/20 text-purple-300 rounded-lg hover:bg-purple-500/30 disabled:opacity-50"
                >
                  {isLoadingModels ? '🔄 Loading...' : '🔄 Fetch All Models'}
                </button>
              )}
            </div>
            <select value={state.selectedModel} onChange={(e) => selectModel(e.target.value)}
              className="w-full max-w-xs px-4 py-3 bg-slate-800 border border-white/20 rounded-xl text-white focus:outline-none focus:border-purple-500">
              {showAllModels && dynamicModels.length > 0 ? (
                <>
                  <optgroup label="🆓 Model Gratis" className="bg-slate-800 text-white">
                    {dynamicModels.filter((m) => m.isFree).map((model) => (
                      <option key={model.id} value={model.id} className="bg-slate-800 text-white">{model.name}</option>
                    ))}
                  </optgroup>
                  <optgroup label="💎 Model Berbayar" className="bg-slate-800 text-white">
                    {dynamicModels.filter((m) => !m.isFree).map((model) => (
                      <option key={model.id} value={model.id} className="bg-slate-800 text-white">{model.name}</option>
                    ))}
                  </optgroup>
                </>
              ) : (
                <optgroup label="🆓 Model Gratis" className="bg-slate-800 text-white">
                  {AVAILABLE_MODELS.filter((m) => m.isFree).map((model) => (
                    <option key={model.id} value={model.id} className="bg-slate-800 text-white">{model.name}</option>
                  ))}
                </optgroup>
              )}
            </select>
            {showAllModels && dynamicModels.length > 0 && (
              <p className="text-xs text-purple-400 mt-2">
                ✅ {dynamicModels.filter(m => m.isFree).length} model gratis, {dynamicModels.filter(m => !m.isFree).length} model berbayar tersedia
              </p>
            )}
          </div>

          <button onClick={handleAnalyze} disabled={!documentText.trim() || isAnalyzing}
            className="mt-4 w-full py-4 bg-gradient-to-r from-green-500 to-emerald-600 text-white font-semibold rounded-xl hover:opacity-90 disabled:opacity-50">
            {isAnalyzing ? '🔄 Menganalisis...' : '🔍 Analisis Dokumen'}
          </button>
        </div>

        {state.error && (
          <div className="mb-6 p-4 bg-red-500/20 border border-red-500/50 rounded-xl text-red-300">{state.error}</div>
        )}

        {feedback.length > 0 && (
          <div className="bg-white/5 backdrop-blur-sm rounded-2xl border border-white/10 p-6">
            <h2 className="font-semibold text-white mb-4">📋 Hasil Review ({feedback.length} temuan)</h2>
            <div className="space-y-4">
              {feedback.map((item, index) => (
                <div key={index} className={`p-4 border rounded-xl ${severityColors[item.severity]}`}>
                  <div className="flex items-center gap-2 mb-2">
                    <span className="text-sm font-medium">{categoryLabels[item.category] || item.category}</span>
                    <span className={`text-xs px-2 py-0.5 rounded ${item.severity === 'error' ? 'bg-red-500/30' : item.severity === 'warning' ? 'bg-amber-500/30' : 'bg-blue-500/30'}`}>
                      {item.severity === 'error' ? '❌ Penting' : item.severity === 'warning' ? '⚠️ Perhatian' : 'ℹ️ Info'}
                    </span>
                  </div>
                  <p className="font-medium mb-2 text-white">{item.message}</p>
                  <p className="text-sm opacity-80"><strong>Saran:</strong> {item.suggestion}</p>
                </div>
              ))}
            </div>
          </div>
        )}
      </main>

      {showApiKeyInput && (
        <div className="fixed inset-0 bg-black/70 backdrop-blur-sm flex items-center justify-center z-50 p-4">
          <div className="bg-slate-900 border border-white/20 rounded-2xl p-6 max-w-md w-full">
            <h3 className="text-xl font-semibold text-white mb-4">🔑 Masukkan API Key</h3>
            <input type="password" value={apiKey} onChange={(e) => setApiKey(e.target.value)} placeholder="sk-or-..."
              className="w-full px-4 py-3 bg-white/10 border border-white/20 rounded-xl text-white placeholder-white/50 mb-4 focus:outline-none focus:border-purple-500" />
            <div className="flex gap-3 justify-end">
              <button onClick={() => setShowApiKeyInput(false)} className="px-4 py-2 text-purple-300 hover:text-white">Batal</button>
              <button onClick={() => { localStorage.setItem('openrouter-api-key', apiKey); setShowApiKeyInput(false); handleAnalyze(); }}
                disabled={!apiKey.trim()} className="px-6 py-2 bg-gradient-to-r from-violet-500 to-purple-600 text-white rounded-xl disabled:opacity-50">
                Simpan & Analisis
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
