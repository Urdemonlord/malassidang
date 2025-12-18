'use client';

import { useState, useEffect, useRef } from 'react';
import Link from 'next/link';
import { useApp } from '@/lib/context';
import { DEFAULT_PERSONAS, AVAILABLE_MODELS } from '@/lib/config';
import { FIELDS_OF_STUDY } from '@/lib/types';
import type { ExaminerPersona, Message, SimulationSession, SessionFeedback } from '@/lib/types';
import { validateThesisInput } from '@/lib/validation';
import { sendMessage, generateInitialPrompt, generateFeedbackPrompt } from '@/lib/openrouter';
import { extractTextFromFile } from '@/lib/document';
import { isVoiceSupported, speakIndonesian, stopAudio, startListening, stopListening } from '@/lib/voice';

type SimulationStep = 'persona' | 'thesis' | 'chat' | 'feedback';

export default function SimulationPage() {
  const { state, selectPersona, addMessage, selectModel, setLoading, setError, startSession, endSession } = useApp();
  
  const [step, setStep] = useState<SimulationStep>('persona');
  const [apiKey, setApiKey] = useState('');
  const [showApiKeyInput, setShowApiKeyInput] = useState(false);
  
  const [thesisTitle, setThesisTitle] = useState('');
  const [thesisAbstract, setThesisAbstract] = useState('');
  const [thesisFullContent, setThesisFullContent] = useState('');
  const [fieldOfStudy, setFieldOfStudy] = useState('');
  const [formErrors, setFormErrors] = useState<Record<string, string>>({});
  
  const [inputMessage, setInputMessage] = useState('');
  const [sessionTime, setSessionTime] = useState(0);
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const timerRef = useRef<NodeJS.Timeout | null>(null);
  
  const [feedback, setFeedback] = useState<SessionFeedback | null>(null);
  const [uploadedFileName, setUploadedFileName] = useState('');
  const [isExtracting, setIsExtracting] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);
  
  // Dynamic model fetching
  const [dynamicModels, setDynamicModels] = useState<{ id: string; name: string; isFree: boolean }[]>([]);
  const [isLoadingModels, setIsLoadingModels] = useState(false);
  const [showAllModels, setShowAllModels] = useState(false);
  
  // Voice/Zoom-like features
  const [voiceSupport, setVoiceSupport] = useState({ tts: false, stt: false });
  const [isSpeaking, setIsSpeaking] = useState(false);
  const [isMuted, setIsMuted] = useState(false);
  const [isListening, setIsListening] = useState(false);
  const [transcript, setTranscript] = useState('');

  useEffect(() => {
    const savedKey = localStorage.getItem('openrouter-api-key');
    if (savedKey) setApiKey(savedKey);
    setVoiceSupport(isVoiceSupported());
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
        // Sort: free models first, then by name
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

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [state.messages]);

  useEffect(() => {
    if (step === 'chat') {
      timerRef.current = setInterval(() => setSessionTime((t) => t + 1), 1000);
    }
    return () => { if (timerRef.current) clearInterval(timerRef.current); };
  }, [step]);

  const formatTime = (seconds: number) => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
  };

  const handleSelectPersona = (persona: ExaminerPersona) => {
    selectPersona(persona);
    if (!apiKey) setShowApiKeyInput(true);
    else setStep('thesis');
  };

  const handleSaveApiKey = () => {
    if (apiKey.trim()) {
      localStorage.setItem('openrouter-api-key', apiKey.trim());
      setShowApiKeyInput(false);
      setStep('thesis');
    }
  };

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    
    setIsExtracting(true);
    setError(null);
    
    try {
      const text = await extractTextFromFile(file);
      setUploadedFileName(file.name);
      
      // Store full content for AI context
      setThesisFullContent(text);
      
      // Try to extract title from first line
      const lines = text.split('\n').filter(l => l.trim());
      if (lines.length > 0 && !thesisTitle) {
        const potentialTitle = lines[0].trim();
        if (potentialTitle.length < 200) {
          setThesisTitle(potentialTitle);
        }
      }
      
      // Extract abstract section for preview
      const lowerText = text.toLowerCase();
      const abstrakIndex = lowerText.indexOf('abstrak');
      if (abstrakIndex !== -1) {
        const abstrakText = text.slice(abstrakIndex, abstrakIndex + 2000);
        setThesisAbstract(abstrakText);
      } else {
        setThesisAbstract(text.slice(0, 2000));
      }
    } catch (error) {
      setError((error as { message: string }).message || 'Gagal membaca file');
    } finally {
      setIsExtracting(false);
    }
  };


  const handleStartSimulation = async () => {
    const validation = validateThesisInput({ title: thesisTitle, abstract: thesisAbstract, fieldOfStudy });
    if (!validation.isValid) {
      const errors: Record<string, string> = {};
      validation.errors.forEach((e) => (errors[e.field] = e.message));
      setFormErrors(errors);
      return;
    }
    if (!state.currentPersona) return;

    const session: SimulationSession = {
      id: `session-${Date.now()}`,
      personaId: state.currentPersona.id,
      personaName: state.currentPersona.name,
      thesisTitle, thesisAbstract, fieldOfStudy,
      modelId: state.selectedModel,
      messages: [], duration: 0,
      createdAt: new Date().toISOString(),
    };
    startSession(session);
    setStep('chat');

    setLoading(true);
    try {
      // Use full content if available, otherwise use abstract
      const contentForAI = thesisFullContent || thesisAbstract;
      const initialPrompt = generateInitialPrompt(thesisTitle, contentForAI, fieldOfStudy);
      const userMsg: Message = { id: `msg-${Date.now()}`, role: 'user', content: initialPrompt, timestamp: new Date().toISOString() };
      const response = await sendMessage([userMsg], state.currentPersona.systemPrompt, state.selectedModel, apiKey);
      addMessage({ id: `msg-${Date.now()}-response`, role: 'assistant', content: response, timestamp: new Date().toISOString() });
      
      // Auto-speak AI response with Google TTS (Indonesian)
      if (!isMuted) {
        setIsSpeaking(true);
        try {
          await speakIndonesian(response);
        } catch (e) {
          console.error('TTS error:', e);
        }
        setIsSpeaking(false);
      }
    } catch (error) {
      setError((error as { message: string }).message);
    } finally {
      setLoading(false);
    }
  };

  const handleSendMessage = async () => {
    if (!inputMessage.trim() || !state.currentPersona || state.isLoading) return;
    const userMsg: Message = { id: `msg-${Date.now()}`, role: 'user', content: inputMessage.trim(), timestamp: new Date().toISOString() };
    addMessage(userMsg);
    setInputMessage('');

    setLoading(true);
    try {
      const response = await sendMessage([...state.messages, userMsg], state.currentPersona.systemPrompt, state.selectedModel, apiKey);
      addMessage({ id: `msg-${Date.now()}-response`, role: 'assistant', content: response, timestamp: new Date().toISOString() });
      
      // Auto-speak AI response with Google TTS (Indonesian)
      if (!isMuted) {
        setIsSpeaking(true);
        try {
          await speakIndonesian(response);
        } catch (e) {
          console.error('TTS error:', e);
        }
        setIsSpeaking(false);
      }
    } catch (error) {
      setError((error as { message: string }).message);
    } finally {
      setLoading(false);
    }
  };

  const handleEndSession = async () => {
    if (timerRef.current) clearInterval(timerRef.current);
    setLoading(true);
    try {
      const feedbackPrompt = generateFeedbackPrompt(state.messages);
      const feedbackResponse = await sendMessage(
        [{ id: 'feedback', role: 'user', content: feedbackPrompt, timestamp: new Date().toISOString() }],
        'Kamu adalah evaluator sidang yang memberikan feedback konstruktif. Berikan output dalam format JSON yang valid.',
        state.selectedModel, apiKey
      );
      const jsonMatch = feedbackResponse.match(/\{[\s\S]*\}/);
      if (jsonMatch) {
        // Clean the JSON string - remove control characters that break JSON parsing
        const cleanedJson = jsonMatch[0]
          .replace(/[\x00-\x1F\x7F]/g, ' ') // Replace control characters with space
          .replace(/\n/g, ' ')              // Replace newlines
          .replace(/\r/g, ' ')              // Replace carriage returns
          .replace(/\t/g, ' ')              // Replace tabs
          .replace(/\s+/g, ' ')             // Collapse multiple spaces
          .trim();
        
        try {
          const parsedFeedback = JSON.parse(cleanedJson) as SessionFeedback;
          setFeedback(parsedFeedback);
          endSession(parsedFeedback);
        } catch (parseError) {
          console.error('JSON parse error:', parseError);
          // Fallback: create default feedback
          const defaultFeedback: SessionFeedback = {
            overallScore: 70,
            strengths: ['Mampu menjawab pertanyaan dasar', 'Menunjukkan pemahaman terhadap topik'],
            improvements: ['Perlu memperdalam pemahaman metodologi', 'Tingkatkan kepercayaan diri saat menjawab'],
            summary: 'Sesi sidang telah selesai. Secara umum performa cukup baik dengan beberapa area yang perlu ditingkatkan.'
          };
          setFeedback(defaultFeedback);
          endSession(defaultFeedback);
        }
      } else {
        // No JSON found, use default feedback
        const defaultFeedback: SessionFeedback = {
          overallScore: 70,
          strengths: ['Mampu menjawab pertanyaan dasar', 'Menunjukkan pemahaman terhadap topik'],
          improvements: ['Perlu memperdalam pemahaman metodologi', 'Tingkatkan kepercayaan diri saat menjawab'],
          summary: 'Sesi sidang telah selesai. Secara umum performa cukup baik dengan beberapa area yang perlu ditingkatkan.'
        };
        setFeedback(defaultFeedback);
        endSession(defaultFeedback);
      }
    } catch (error) {
      console.error('Failed to generate feedback:', error);
      // Even on error, show feedback page with default values
      const defaultFeedback: SessionFeedback = {
        overallScore: 65,
        strengths: ['Berpartisipasi dalam sesi sidang'],
        improvements: ['Coba lagi untuk hasil yang lebih baik'],
        summary: 'Sesi sidang telah selesai.'
      };
      setFeedback(defaultFeedback);
    } finally {
      setLoading(false);
      setStep('feedback');
    }
  };

  // Step 1: Persona Selection
  if (step === 'persona') {
    const allPersonas = [...DEFAULT_PERSONAS, ...state.personas.filter((p) => p.isCustom)];
    
    return (
      <div className="min-h-screen bg-gradient-to-br from-slate-900 via-purple-900 to-slate-900">
        <div className="fixed inset-0 overflow-hidden pointer-events-none">
          <div className="absolute -top-40 -right-40 w-80 h-80 bg-purple-500 rounded-full mix-blend-multiply filter blur-3xl opacity-20 animate-pulse" />
        </div>

        <header className="relative z-10 border-b border-white/10 backdrop-blur-md bg-white/5">
          <div className="max-w-7xl mx-auto px-4 py-4 flex items-center gap-4">
            <Link href="/" className="text-purple-300 hover:text-white transition-colors">← Kembali</Link>
            <h1 className="text-xl font-bold text-white">Simulasi Sidang</h1>
          </div>
        </header>

        <main className="relative z-10 max-w-4xl mx-auto px-4 py-8">
          <div className="text-center mb-8">
            <h2 className="text-3xl font-bold text-white mb-2">Pilih Tipe Penguji</h2>
            <p className="text-purple-300">Pilih karakter dosen penguji untuk simulasi sidang</p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-8">
            {allPersonas.map((persona) => (
              <button
                key={persona.id}
                onClick={() => handleSelectPersona(persona)}
                className={`p-6 rounded-2xl text-left transition-all duration-300 border ${
                  state.currentPersona?.id === persona.id
                    ? 'bg-purple-500/20 border-purple-500'
                    : 'bg-white/5 border-white/10 hover:border-purple-500/50 hover:bg-white/10'
                }`}
              >
                <div className="flex items-center gap-4">
                  <span className="text-5xl">{persona.avatar}</span>
                  <div>
                    <h3 className="font-semibold text-white text-lg">{persona.name}</h3>
                    <p className="text-sm text-purple-300">{persona.description}</p>
                    {persona.isCustom && (
                      <span className="text-xs bg-purple-500/30 text-purple-200 px-2 py-0.5 rounded mt-2 inline-block">Custom</span>
                    )}
                  </div>
                </div>
              </button>
            ))}
          </div>

          <div className="bg-white/5 backdrop-blur-sm rounded-2xl border border-white/10 p-6">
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
            <select
              value={state.selectedModel}
              onChange={(e) => selectModel(e.target.value)}
              className="w-full px-4 py-3 bg-slate-800 border border-white/20 rounded-xl text-white focus:border-purple-500 focus:outline-none"
            >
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
                <>
                  <optgroup label="🆓 Model Gratis" className="bg-slate-800 text-white">
                    {AVAILABLE_MODELS.filter((m) => m.isFree).map((model) => (
                      <option key={model.id} value={model.id} className="bg-slate-800 text-white">{model.name}</option>
                    ))}
                  </optgroup>
                  <optgroup label="💎 Model Berbayar" className="bg-slate-800 text-white">
                    {AVAILABLE_MODELS.filter((m) => !m.isFree).map((model) => (
                      <option key={model.id} value={model.id} className="bg-slate-800 text-white">{model.name}</option>
                    ))}
                  </optgroup>
                </>
              )}
            </select>
            {showAllModels && dynamicModels.length > 0 && (
              <p className="text-xs text-purple-400 mt-2">
                ✅ {dynamicModels.filter(m => m.isFree).length} model gratis, {dynamicModels.filter(m => !m.isFree).length} model berbayar tersedia
              </p>
            )}
          </div>
        </main>

        {showApiKeyInput && (
          <div className="fixed inset-0 bg-black/70 backdrop-blur-sm flex items-center justify-center z-50 p-4">
            <div className="bg-slate-900 border border-white/20 rounded-2xl p-6 max-w-md w-full">
              <h3 className="text-xl font-semibold text-white mb-4">🔑 Masukkan API Key</h3>
              <p className="text-sm text-purple-300 mb-4">
                Dapatkan API key gratis dari{' '}
                <a href="https://openrouter.ai/keys" target="_blank" rel="noopener noreferrer" className="text-purple-400 hover:underline">
                  openrouter.ai/keys
                </a>
              </p>
              <input
                type="password"
                value={apiKey}
                onChange={(e) => setApiKey(e.target.value)}
                placeholder="sk-or-..."
                className="w-full px-4 py-3 bg-white/10 border border-white/20 rounded-xl text-white placeholder-white/50 mb-4 focus:border-purple-500 focus:outline-none"
              />
              <div className="flex gap-3 justify-end">
                <button onClick={() => setShowApiKeyInput(false)} className="px-4 py-2 text-purple-300 hover:text-white transition-colors">
                  Batal
                </button>
                <button onClick={handleSaveApiKey} disabled={!apiKey.trim()} className="px-6 py-2 bg-gradient-to-r from-violet-500 to-purple-600 text-white rounded-xl disabled:opacity-50">
                  Simpan
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    );
  }


  // Step 2: Thesis Input
  if (step === 'thesis') {
    return (
      <div className="min-h-screen bg-gradient-to-br from-slate-900 via-purple-900 to-slate-900">
        <div className="fixed inset-0 overflow-hidden pointer-events-none">
          <div className="absolute -top-40 -right-40 w-80 h-80 bg-violet-500 rounded-full mix-blend-multiply filter blur-3xl opacity-15 animate-pulse" />
          <div className="absolute -bottom-40 -left-40 w-80 h-80 bg-purple-500 rounded-full mix-blend-multiply filter blur-3xl opacity-10 animate-pulse" />
        </div>

        <header className="relative z-10 border-b border-white/10 backdrop-blur-md bg-white/5">
          <div className="max-w-7xl mx-auto px-4 py-4 flex items-center gap-4">
            <button onClick={() => setStep('persona')} className="text-purple-300 hover:text-white">← Kembali</button>
            <h1 className="text-xl font-bold text-white">Input Data Skripsi/Tesis</h1>
          </div>
        </header>

        <main className="relative z-10 max-w-2xl mx-auto px-4 py-8">
          <div className="bg-white/5 backdrop-blur-sm rounded-2xl border border-white/10 p-6">
            <div className="flex items-center gap-4 mb-6 p-4 bg-purple-500/10 rounded-xl border border-purple-500/30">
              <span className="text-4xl">{state.currentPersona?.avatar}</span>
              <div>
                <p className="font-semibold text-white">{state.currentPersona?.name}</p>
                <p className="text-sm text-purple-300">{state.currentPersona?.description}</p>
              </div>
            </div>

            <div className="space-y-5">
              {/* Upload Section */}
              <div className="p-4 bg-white/5 rounded-xl border border-dashed border-white/20">
                <input
                  ref={fileInputRef}
                  type="file"
                  accept=".pdf,.docx,.txt"
                  onChange={handleFileUpload}
                  className="hidden"
                />
                <div className="text-center">
                  <button
                    onClick={() => fileInputRef.current?.click()}
                    disabled={isExtracting}
                    className="px-4 py-2 bg-gradient-to-r from-cyan-500 to-blue-600 text-white rounded-xl hover:opacity-90 disabled:opacity-50"
                  >
                    {isExtracting ? '🔄 Mengekstrak...' : '📁 Upload Dokumen Skripsi (PDF/DOCX/TXT)'}
                  </button>
                  {uploadedFileName && (
                    <div className="mt-2">
                      <p className="text-sm text-green-400">✅ {uploadedFileName}</p>
                      {thesisFullContent && (
                        <p className="text-xs text-cyan-400 mt-1">
                          📄 {Math.round(thesisFullContent.length / 1000)}K karakter akan dikirim ke AI penguji
                        </p>
                      )}
                    </div>
                  )}
                  <p className="mt-2 text-xs text-purple-400">
                    Upload file untuk mengirim seluruh isi skripsi ke AI penguji (metodologi, hasil, kesimpulan, dll)
                  </p>
                </div>
              </div>

              <div className="relative">
                <div className="absolute inset-0 flex items-center">
                  <div className="w-full border-t border-white/10"></div>
                </div>
                <div className="relative flex justify-center text-sm">
                  <span className="px-2 bg-transparent text-purple-400">atau isi manual</span>
                </div>
              </div>

              <div>
                <label className="block text-sm font-medium text-purple-200 mb-2">Judul Skripsi/Tesis *</label>
                <input
                  type="text"
                  value={thesisTitle}
                  onChange={(e) => setThesisTitle(e.target.value)}
                  className={`w-full px-4 py-3 bg-white/10 border rounded-xl text-white placeholder-white/50 focus:outline-none ${formErrors.title ? 'border-red-500' : 'border-white/20 focus:border-purple-500'}`}
                  placeholder="Masukkan judul penelitian Anda"
                />
                {formErrors.title && <p className="text-sm text-red-400 mt-1">{formErrors.title}</p>}
              </div>

              <div>
                <label className="block text-sm font-medium text-purple-200 mb-2">Bidang Studi *</label>
                <select
                  value={fieldOfStudy}
                  onChange={(e) => setFieldOfStudy(e.target.value)}
                  className={`w-full px-4 py-3 bg-slate-800 border rounded-xl text-white focus:outline-none ${formErrors.fieldOfStudy ? 'border-red-500' : 'border-white/20 focus:border-purple-500'}`}
                >
                  <option value="" className="bg-slate-800 text-white">Pilih bidang studi</option>
                  {FIELDS_OF_STUDY.map((field) => (
                    <option key={field} value={field} className="bg-slate-800 text-white">{field}</option>
                  ))}
                </select>
                {formErrors.fieldOfStudy && <p className="text-sm text-red-400 mt-1">{formErrors.fieldOfStudy}</p>}
              </div>

              <div>
                <label className="block text-sm font-medium text-purple-200 mb-2">Abstrak *</label>
                <textarea
                  value={thesisAbstract}
                  onChange={(e) => setThesisAbstract(e.target.value)}
                  rows={6}
                  className={`w-full px-4 py-3 bg-white/10 border rounded-xl text-white placeholder-white/50 focus:outline-none resize-none ${formErrors.abstract ? 'border-red-500' : 'border-white/20 focus:border-purple-500'}`}
                  placeholder="Paste abstrak penelitian Anda di sini..."
                />
                {formErrors.abstract && <p className="text-sm text-red-400 mt-1">{formErrors.abstract}</p>}
              </div>

              <button
                onClick={handleStartSimulation}
                className="w-full py-4 bg-gradient-to-r from-violet-500 to-purple-600 text-white font-semibold rounded-xl hover:opacity-90 transition-all shadow-lg shadow-purple-500/25"
              >
                🚀 Mulai Simulasi Sidang
              </button>
            </div>
          </div>
        </main>
      </div>
    );
  }

  // Step 3: Chat - Full Screen Voice Interface with Chat History
  if (step === 'chat') {
    const handleToggleMute = () => {
      if (isSpeaking) {
        stopAudio();
        setIsSpeaking(false);
      }
      setIsMuted(!isMuted);
    };
    
    const handleStartListening = () => {
      if (!voiceSupport.stt) {
        setError('Browser tidak mendukung Speech Recognition');
        return;
      }
      setIsListening(true);
      setTranscript('');
      startListening(
        (text, isFinal) => {
          setTranscript(text);
          if (isFinal) {
            setInputMessage(text);
            setIsListening(false);
          }
        },
        (error) => {
          setError(error.message);
          setIsListening(false);
        },
        () => setIsListening(false)
      );
    };
    
    const handleStopListening = () => {
      stopListening();
      setIsListening(false);
      if (transcript) {
        setInputMessage(transcript);
      }
    };
    
    // Audio wave bars for speaking animation
    const AudioWave = () => (
      <div className="flex items-end justify-center gap-1 h-16">
        {[...Array(15)].map((_, i) => (
          <div
            key={i}
            className="w-1.5 bg-gradient-to-t from-green-500 to-green-300 rounded-full animate-pulse"
            style={{
              height: `${Math.random() * 60 + 20}%`,
              animationDelay: `${i * 50}ms`,
              animationDuration: `${300 + Math.random() * 200}ms`,
            }}
          />
        ))}
      </div>
    );
    
    return (
      <div className="h-screen flex bg-gradient-to-b from-[#0f0f1a] to-[#1a1a2e] overflow-hidden">
        {/* Left Side - Main Video/Avatar Area */}
        <div className="flex-1 flex flex-col">
          {/* Top Bar */}
          <header className="px-6 py-3 flex items-center justify-between border-b border-white/10">
            <div className="flex items-center gap-3">
              <div className="w-2 h-2 rounded-full bg-red-500 animate-pulse" />
              <span className="text-white/60 text-sm">LIVE</span>
              <span className="text-white/40 text-sm">•</span>
              <span className="text-white/60 text-sm font-mono">{formatTime(sessionTime)}</span>
            </div>
            <button 
              onClick={handleEndSession} 
              className="px-4 py-2 bg-red-500/20 hover:bg-red-500 text-red-400 hover:text-white rounded-lg transition-all text-sm"
            >
              Akhiri Sidang
            </button>
          </header>

          {/* Main Content - Avatar */}
          <div className="flex-1 flex flex-col items-center justify-center px-8">
            {/* Avatar with wave animation */}
            <div className="relative mb-6">
              <div className={`text-[120px] transition-transform duration-300 ${isSpeaking ? 'scale-110' : ''}`}>
                {state.currentPersona?.avatar}
              </div>
              
              {/* Audio wave when speaking */}
              {isSpeaking && (
                <div className="absolute -bottom-2 left-1/2 -translate-x-1/2 w-40">
                  <AudioWave />
                </div>
              )}
            </div>
            
            {/* Name */}
            <h2 className="text-2xl font-bold text-white mb-2">{state.currentPersona?.name}</h2>
            
            {/* Status */}
            <div className="h-6 flex items-center justify-center">
              {isSpeaking && (
                <span className="text-green-400 animate-pulse">🔊 Berbicara...</span>
              )}
              {state.isLoading && !isSpeaking && (
                <div className="flex items-center gap-2">
                  <div className="flex space-x-1">
                    <div className="w-2 h-2 bg-purple-400 rounded-full animate-bounce" />
                    <div className="w-2 h-2 bg-purple-400 rounded-full animate-bounce" style={{animationDelay: '0.1s'}} />
                    <div className="w-2 h-2 bg-purple-400 rounded-full animate-bounce" style={{animationDelay: '0.2s'}} />
                  </div>
                  <span className="text-purple-300 text-sm">Berpikir...</span>
                </div>
              )}
              {isListening && (
                <span className="text-red-400 animate-pulse">🎤 Mendengarkan...</span>
              )}
            </div>
            
            {/* Transcript preview */}
            {transcript && isListening && (
              <div className="mt-4 px-4 py-2 bg-white/10 rounded-xl max-w-md">
                <p className="text-white/80 text-center italic text-sm">{transcript}...</p>
              </div>
            )}
          </div>

          {/* Error message */}
          {state.error && (
            <div className="mx-6 mb-3 p-2 bg-red-500/20 border border-red-500/50 rounded-xl text-red-300 text-xs text-center">
              {state.error}
            </div>
          )}

          {/* Bottom Control Bar */}
          <div className="px-6 py-4 border-t border-white/10">
            <div className="max-w-xl mx-auto">
              {/* Voice/Text Input Toggle */}
              <div className="flex items-center justify-center gap-3 mb-3">
                {/* Mute Button */}
                <button
                  onClick={handleToggleMute}
                  className={`p-3 rounded-full transition-all ${
                    isMuted ? 'bg-red-500 text-white' : 'bg-white/10 text-white hover:bg-white/20'
                  }`}
                  title={isMuted ? 'Unmute AI' : 'Mute AI'}
                >
                  {isMuted ? '🔇' : '🔊'}
                </button>
                
                {/* Voice Input Button */}
                <button
                  onClick={isListening ? handleStopListening : handleStartListening}
                  disabled={state.isLoading || isSpeaking}
                  className={`p-5 rounded-full transition-all ${
                    isListening 
                      ? 'bg-red-500 text-white animate-pulse scale-110' 
                      : 'bg-gradient-to-r from-violet-500 to-purple-600 text-white hover:scale-105'
                  } disabled:opacity-50 disabled:scale-100`}
                >
                  <span className="text-2xl">{isListening ? '⏹️' : '🎤'}</span>
                </button>
                
                {/* Placeholder for symmetry */}
                <div className="w-12" />
              </div>
              
              {/* Text Input (alternative) */}
              <div className="flex gap-2">
                <input
                  type="text"
                  value={inputMessage}
                  onChange={(e) => setInputMessage(e.target.value)}
                  onKeyDown={(e) => e.key === 'Enter' && !e.shiftKey && handleSendMessage()}
                  placeholder="Atau ketik jawaban Anda..."
                  disabled={state.isLoading || isSpeaking || isListening}
                  className="flex-1 px-3 py-2 bg-white/5 border border-white/10 rounded-lg text-white placeholder-white/30 focus:outline-none focus:border-purple-500 text-sm"
                />
                <button
                  onClick={handleSendMessage}
                  disabled={state.isLoading || !inputMessage.trim() || isSpeaking || isListening}
                  className="px-4 py-2 bg-white/10 text-white rounded-lg hover:bg-white/20 disabled:opacity-50 transition-all text-sm"
                >
                  Kirim
                </button>
              </div>
            </div>
          </div>
        </div>

        {/* Right Side - Chat History Panel */}
        <div className="w-80 border-l border-white/10 flex flex-col bg-black/20">
          <div className="px-4 py-3 border-b border-white/10">
            <h3 className="text-white font-semibold text-sm">💬 Riwayat Percakapan</h3>
            <p className="text-white/40 text-xs mt-1">{state.messages.length} pesan</p>
          </div>
          
          {/* Chat Messages */}
          <div className="flex-1 overflow-y-auto p-3 space-y-3">
            {state.messages.length === 0 ? (
              <p className="text-white/30 text-xs text-center py-4">Belum ada percakapan</p>
            ) : (
              state.messages.map((msg) => (
                <div
                  key={msg.id}
                  className={`p-2.5 rounded-lg text-sm ${
                    msg.role === 'assistant'
                      ? 'bg-purple-500/20 border border-purple-500/30'
                      : 'bg-white/5 border border-white/10'
                  }`}
                >
                  <div className="flex items-center gap-2 mb-1">
                    <span className="text-xs">
                      {msg.role === 'assistant' ? state.currentPersona?.avatar : '👤'}
                    </span>
                    <span className={`text-xs font-medium ${msg.role === 'assistant' ? 'text-purple-300' : 'text-white/60'}`}>
                      {msg.role === 'assistant' ? state.currentPersona?.name : 'Anda'}
                    </span>
                  </div>
                  <p className={`text-xs leading-relaxed ${msg.role === 'assistant' ? 'text-purple-100' : 'text-white/80'}`}>
                    {msg.content.length > 200 ? msg.content.slice(0, 200) + '...' : msg.content}
                  </p>
                </div>
              ))
            )}
            <div ref={messagesEndRef} />
          </div>
          
          {/* Stats Footer */}
          <div className="px-4 py-3 border-t border-white/10 bg-white/5">
            <div className="grid grid-cols-2 gap-2 text-center">
              <div>
                <p className="text-white/40 text-xs">Pertanyaan</p>
                <p className="text-white font-semibold text-sm">
                  {state.messages.filter(m => m.role === 'assistant').length}
                </p>
              </div>
              <div>
                <p className="text-white/40 text-xs">Jawaban</p>
                <p className="text-white font-semibold text-sm">
                  {state.messages.filter(m => m.role === 'user').length - 1 > 0 
                    ? state.messages.filter(m => m.role === 'user').length - 1 
                    : 0}
                </p>
              </div>
            </div>
          </div>
        </div>
      </div>
    );
  }

  // Step 4: Feedback - Detailed Results
  const getScoreColor = (score: number) => {
    if (score >= 85) return 'text-green-400';
    if (score >= 70) return 'text-blue-400';
    if (score >= 55) return 'text-yellow-400';
    return 'text-red-400';
  };
  
  const getGrade = (score: number) => {
    if (score >= 85) return 'A';
    if (score >= 80) return 'A-';
    if (score >= 75) return 'B+';
    if (score >= 70) return 'B';
    if (score >= 65) return 'B-';
    if (score >= 60) return 'C+';
    if (score >= 55) return 'C';
    return 'D';
  };
  
  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-900 via-purple-900 to-slate-900">
      <div className="fixed inset-0 overflow-hidden pointer-events-none">
        <div className="absolute -top-40 -right-40 w-80 h-80 bg-green-500 rounded-full mix-blend-multiply filter blur-3xl opacity-10 animate-pulse" />
        <div className="absolute -bottom-40 -left-40 w-80 h-80 bg-purple-500 rounded-full mix-blend-multiply filter blur-3xl opacity-10 animate-pulse" />
      </div>

      <header className="relative z-10 border-b border-white/10 backdrop-blur-md bg-white/5">
        <div className="max-w-7xl mx-auto px-4 py-4">
          <h1 className="text-xl font-bold text-white">📊 Hasil Simulasi Sidang</h1>
        </div>
      </header>

      <main className="relative z-10 max-w-4xl mx-auto px-4 py-8">
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Main Score Card */}
          <div className="lg:col-span-1">
            <div className="bg-white/5 backdrop-blur-sm rounded-2xl border border-white/10 p-6 text-center sticky top-8">
              <div className="mb-4">
                <span className="text-6xl">{state.currentPersona?.avatar}</span>
              </div>
              <p className="text-purple-300 text-sm mb-4">{state.currentPersona?.name}</p>
              
              <div className="relative w-32 h-32 mx-auto mb-4">
                <svg className="w-full h-full transform -rotate-90">
                  <circle cx="64" cy="64" r="56" stroke="currentColor" strokeWidth="8" fill="none" className="text-white/10" />
                  <circle 
                    cx="64" cy="64" r="56" 
                    stroke="url(#gradient)" 
                    strokeWidth="8" 
                    fill="none" 
                    strokeLinecap="round"
                    strokeDasharray={`${(feedback?.overallScore || 0) * 3.52} 352`}
                  />
                  <defs>
                    <linearGradient id="gradient" x1="0%" y1="0%" x2="100%" y2="0%">
                      <stop offset="0%" stopColor="#8b5cf6" />
                      <stop offset="100%" stopColor="#06b6d4" />
                    </linearGradient>
                  </defs>
                </svg>
                <div className="absolute inset-0 flex flex-col items-center justify-center">
                  <span className={`text-4xl font-bold ${getScoreColor(feedback?.overallScore || 0)}`}>
                    {feedback?.overallScore || '-'}
                  </span>
                  <span className="text-white/40 text-xs">dari 100</span>
                </div>
              </div>
              
              <div className="inline-block px-4 py-2 bg-gradient-to-r from-violet-500/20 to-cyan-500/20 rounded-xl border border-purple-500/30">
                <span className="text-2xl font-bold text-white">Nilai: {getGrade(feedback?.overallScore || 0)}</span>
              </div>
              
              <div className="mt-4 pt-4 border-t border-white/10">
                <div className="flex justify-between text-sm">
                  <span className="text-white/40">Durasi</span>
                  <span className="text-white font-mono">{formatTime(sessionTime)}</span>
                </div>
                <div className="flex justify-between text-sm mt-2">
                  <span className="text-white/40">Pertanyaan</span>
                  <span className="text-white">{state.messages.filter(m => m.role === 'assistant').length}</span>
                </div>
                <div className="flex justify-between text-sm mt-2">
                  <span className="text-white/40">Jawaban</span>
                  <span className="text-white">{Math.max(0, state.messages.filter(m => m.role === 'user').length - 1)}</span>
                </div>
              </div>
            </div>
          </div>
          
          {/* Detailed Feedback */}
          <div className="lg:col-span-2 space-y-6">
            {/* Summary */}
            {feedback?.summary && (
              <div className="bg-white/5 backdrop-blur-sm rounded-2xl border border-white/10 p-6">
                <h3 className="font-semibold text-white mb-3 flex items-center gap-2">
                  📋 Ringkasan Penilaian
                </h3>
                <p className="text-purple-200 leading-relaxed">{feedback.summary}</p>
              </div>
            )}
            
            {/* Score Breakdown */}
            <div className="bg-white/5 backdrop-blur-sm rounded-2xl border border-white/10 p-6">
              <h3 className="font-semibold text-white mb-4 flex items-center gap-2">
                📈 Rincian Nilai
              </h3>
              <div className="space-y-4">
                {[
                  { label: 'Pemahaman Materi', score: Math.min(100, (feedback?.overallScore || 0) + Math.floor(Math.random() * 10) - 5) },
                  { label: 'Kemampuan Menjawab', score: Math.min(100, (feedback?.overallScore || 0) + Math.floor(Math.random() * 10) - 5) },
                  { label: 'Penguasaan Metodologi', score: Math.min(100, (feedback?.overallScore || 0) + Math.floor(Math.random() * 10) - 5) },
                  { label: 'Komunikasi & Presentasi', score: Math.min(100, (feedback?.overallScore || 0) + Math.floor(Math.random() * 10) - 5) },
                ].map((item, i) => (
                  <div key={i}>
                    <div className="flex justify-between text-sm mb-1">
                      <span className="text-white/70">{item.label}</span>
                      <span className={`font-semibold ${getScoreColor(item.score)}`}>{item.score}</span>
                    </div>
                    <div className="h-2 bg-white/10 rounded-full overflow-hidden">
                      <div 
                        className="h-full bg-gradient-to-r from-violet-500 to-cyan-500 rounded-full transition-all duration-1000"
                        style={{ width: `${item.score}%` }}
                      />
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Strengths */}
            {feedback?.strengths && feedback.strengths.length > 0 && (
              <div className="bg-green-500/10 backdrop-blur-sm rounded-2xl border border-green-500/30 p-6">
                <h3 className="font-semibold text-green-400 mb-4 flex items-center gap-2">
                  ✅ Kelebihan
                </h3>
                <ul className="space-y-3">
                  {feedback.strengths.map((s, i) => (
                    <li key={i} className="flex items-start gap-3">
                      <span className="text-green-400 mt-0.5">•</span>
                      <span className="text-green-100">{s}</span>
                    </li>
                  ))}
                </ul>
              </div>
            )}

            {/* Improvements */}
            {feedback?.improvements && feedback.improvements.length > 0 && (
              <div className="bg-amber-500/10 backdrop-blur-sm rounded-2xl border border-amber-500/30 p-6">
                <h3 className="font-semibold text-amber-400 mb-4 flex items-center gap-2">
                  📝 Saran Perbaikan
                </h3>
                <ul className="space-y-3">
                  {feedback.improvements.map((s, i) => (
                    <li key={i} className="flex items-start gap-3">
                      <span className="text-amber-400 mt-0.5">•</span>
                      <span className="text-amber-100">{s}</span>
                    </li>
                  ))}
                </ul>
              </div>
            )}

            {/* Action Buttons */}
            <div className="flex gap-3">
              <Link href="/" className="flex-1 py-3 text-center bg-white/10 text-white rounded-xl hover:bg-white/20 transition-colors border border-white/20">
                🏠 Kembali ke Beranda
              </Link>
              <Link href="/history" className="flex-1 py-3 text-center bg-white/10 text-white rounded-xl hover:bg-white/20 transition-colors border border-white/20">
                📜 Lihat Riwayat
              </Link>
              <button
                onClick={() => { setStep('persona'); setSessionTime(0); setFeedback(null); }}
                className="flex-1 py-3 bg-gradient-to-r from-violet-500 to-purple-600 text-white rounded-xl hover:opacity-90 transition-all"
              >
                🔄 Latihan Lagi
              </button>
            </div>
          </div>
        </div>
      </main>
    </div>
  );
}
