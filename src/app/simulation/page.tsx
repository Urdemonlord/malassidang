'use client';

import { useState, useEffect, useRef } from 'react';
import Link from 'next/link';
import { useApp } from '@/lib/context';
import { DEFAULT_PERSONAS } from '@/lib/config';
import { FIELDS_OF_STUDY } from '@/lib/types';
import type { ExaminerPersona, Message, SimulationSession, SessionFeedback } from '@/lib/types';
import { validateThesisInput } from '@/lib/validation';
import { sendMessage, generateInitialPrompt, generateFeedbackPrompt } from '@/lib/openrouter';
import { extractTextFromFile } from '@/lib/document';
import { extractThesisMeta } from '@/lib/thesis-extract';
import { canAutoFill } from '@/lib/autofill';
import { buildThesisContext, FREE_CONTEXT_BUDGET, BYOK_CONTEXT_BUDGET } from '@/lib/thesis-context';
import { cancelRecording, finishRecording, isVoiceSupported, requestMicPermission, speakIndonesian, startRecording, stopAudio, startListening, stopListening, unlockAudio } from '@/lib/voice';
import { resolvePersonaGender } from '@/lib/persona';
import { autoSendDecision, autoSendRemainingMs, cancelAutoSend, createAutoSendState, recordTranscript, shouldAutoListen, SILENCE_MS } from '@/lib/auto-voice';
import { ApiKeyRiskNote, Icon, Logo, ModeSelect, PersonaAvatar, SiteFooter, SiteHeader } from '@/components/ui';
import { activeStageIndex, buildSlides, parseSessionMode, SESSION_MODE_KEY } from '@/lib/slides';
import type { PresentationSlide, SessionMode } from '@/lib/slides';
import { parsePptx, pptContextText } from '@/lib/pptx';
import VoxelSession from '@/components/VoxelSession';
import SlideCanvas from '@/components/SlideCanvas';
import { clearSlideImageCache } from '@/lib/slide-render';
import { buildPresentationSummary, recordExplanation, unexplainedSlideIndexes } from '@/lib/presentation';
import type { SlideExplanation } from '@/lib/presentation';

type SimulationStep = 'persona' | 'thesis' | 'chat' | 'feedback';

const STAGES = ['Pembukaan', 'Pemaparan Penelitian', 'Sesi Tanya Jawab', 'Kesimpulan'];

export default function SimulationPage() {
  const { state, selectPersona, addMessage, selectModel, setMode, setLoading, setError, startSession, endSession, availableModels } = useApp();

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
  const [answerTime, setAnswerTime] = useState(0);
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const timerRef = useRef<NodeJS.Timeout | null>(null);

  const [feedback, setFeedback] = useState<SessionFeedback | null>(null);
  const [evaluationFailed, setEvaluationFailed] = useState(false);
  const [uploadedFileName, setUploadedFileName] = useState('');
  const [autoFilled, setAutoFilled] = useState<string[]>([]);
  // Nilai hasil auto-fill terakhir per field. Upload dokumen baru boleh
  // menimpa field yang isinya masih persis nilai ini, bukan ketikan manual.
  const autoFilledValues = useRef<{ title?: string; fieldOfStudy?: string }>({});
  const [isExtracting, setIsExtracting] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const [voiceSupport, setVoiceSupport] = useState({ tts: false, stt: false, recorder: false });
  const [isSpeaking, setIsSpeaking] = useState(false);
  const [isMuted, setIsMuted] = useState(false);
  const [isPaused, setIsPaused] = useState(false);
  const [isListening, setIsListening] = useState(false);
  const [isTranscribing, setIsTranscribing] = useState(false);
  const [micLevel, setMicLevel] = useState(0);
  const [micStarting, setMicStarting] = useState(false);
  const [voiceError, setVoiceError] = useState<string | null>(null);
  const micPermissionAsked = useRef(false);
  const micPermissionDenied = useRef(false);
  // Alur suara otomatis: penguji selesai bicara, mic menyala sendiri,
  // jawaban terkirim setelah jeda hening. Bawaan menyala.
  const [autoVoice, setAutoVoice] = useState(true);
  const [autoCountdownMs, setAutoCountdownMs] = useState<number | null>(null);
  const autoVoiceRef = useRef(true);
  const mutedRef = useRef(false);
  const pausedRef = useRef(false);
  const autoBlockedRef = useRef(false);
  const listeningRef = useRef(false);
  const autoSendRef = useRef(createAutoSendState());
  const sttUnsupportedTold = useRef(false);
  const sendRef = useRef<(text?: string) => Promise<void>>(async () => {});
  const [transcript, setTranscript] = useState('');
  const [rightTab, setRightTab] = useState<'transkrip' | 'catatan'>('transkrip');
  // Mode sesi pilihan Arya: presentasi dulu atau langsung tanya jawab.
  const [sessionMode, setSessionMode] = useState<SessionMode>('presentasi');
  const [phase, setPhase] = useState<'presentasi' | 'tanyajawab'>('tanyajawab');
  const [slides, setSlides] = useState<PresentationSlide[]>([]);
  const [slideIndex, setSlideIndex] = useState(0);
  // Catatan jujur penjelasan per slide, penguji tidak boleh memuji
  // presentasi yang tidak terjadi.
  const [explanations, setExplanations] = useState<SlideExplanation[]>([]);
  const explanationsRef = useRef<SlideExplanation[]>([]);
  const [skipWarning, setSkipWarning] = useState<number[] | null>(null);
  const [questionExpanded, setQuestionExpanded] = useState(false);
  // PPT upload mahasiswa. Bila ada, slide-nya menggantikan slide
  // otomatis naskah dan isinya ikut jadi konteks penguji.
  const [pptSlides, setPptSlides] = useState<PresentationSlide[]>([]);
  const [pptFileName, setPptFileName] = useState('');
  const [isParsingPpt, setIsParsingPpt] = useState(false);
  const pptInputRef = useRef<HTMLInputElement>(null);
  const [notes, setNotes] = useState('');
  // Input suara utama rekaman + transkrip server. SpeechRecognition
  // hanya cadangan bila MediaRecorder tidak ada.
  const voiceInputSupported = voiceSupport.recorder || voiceSupport.stt;

  useEffect(() => {
    const savedKey = localStorage.getItem('openrouter-api-key');
    if (savedKey) setApiKey(savedKey);
    if (localStorage.getItem('sidang-auto-voice') === '0') {
      setAutoVoice(false);
      autoVoiceRef.current = false;
    }
    setVoiceSupport(isVoiceSupported());
    setSessionMode(parseSessionMode(localStorage.getItem(SESSION_MODE_KEY)));
  }, []);

  useEffect(() => {
    // Scroll hanya di dalam panel transkrip. scrollIntoView ikut
    // menggeser halaman dan panggung hilang dari layar mobile.
    const end = messagesEndRef.current;
    const panel = end?.parentElement;
    if (end && panel) panel.scrollTop = panel.scrollHeight;
  }, [state.messages]);

  useEffect(() => {
    if (step === 'chat' && !isPaused) {
      timerRef.current = setInterval(() => {
        setSessionTime((t) => t + 1);
        setAnswerTime((t) => t + 1);
      }, 1000);
    }
    return () => { if (timerRef.current) clearInterval(timerRef.current); };
  }, [step, isPaused]);

  // Jeda hening: hasil final masuk lalu 2,5 detik tanpa suara baru,
  // jawaban terkirim sendiri. Selama jeda, hitung mundur tampil dan
  // Batal kirim bisa ditekan, atau user lanjut bicara.
  useEffect(() => {
    if (!isListening || !autoVoice) return;
    const tick = setInterval(() => {
      const now = Date.now();
      const decision = autoSendDecision(autoSendRef.current, now);
      if (decision === 'send') {
        const text = autoSendRef.current.text;
        autoSendRef.current = createAutoSendState();
        setAutoCountdownMs(null);
        if (text.trim()) void sendRef.current(text);
      } else {
        setAutoCountdownMs(autoSendRemainingMs(autoSendRef.current, now));
      }
    }, 200);
    return () => clearInterval(tick);
  }, [isListening, autoVoice]);

  const formatTime = (seconds: number) => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
  };

  const beginListening = async (interruptSpeech: boolean) => {
    if (!voiceInputSupported) {
      setVoiceError('Browser ini tidak mendukung input suara. Jawab dengan teks, atau buka di Chrome.');
      return;
    }
    if (listeningRef.current) return;
    if (micPermissionDenied.current) {
      setVoiceError('Izin mikrofon ditolak. Ketuk ikon gembok di alamat browser, izinkan mikrofon untuk situs ini, lalu tekan Mic lagi. Atau jawab dengan teks.');
      return;
    }
    // Menekan Mic menghentikan suara penguji, pengguna boleh menyela.
    // Auto-listen tidak pernah menyela: mic hanya menyala setelah
    // penguji selesai, agar suaranya tidak tertangkap sebagai jawaban.
    if (interruptSpeech) {
      stopAudio();
      setIsSpeaking(false);
    }
    setVoiceError(null);
    setMicStarting(true);
    if (!micPermissionAsked.current) {
      try {
        await requestMicPermission();
        micPermissionAsked.current = true;
      } catch {
        micPermissionDenied.current = true;
        autoBlockedRef.current = true;
        setMicStarting(false);
        setVoiceError('Izin mikrofon ditolak. Alur otomatis berhenti, jawab dengan teks, atau izinkan mikrofon lewat ikon gembok di alamat browser lalu tekan Mic.');
        return;
      }
    }
    autoSendRef.current = createAutoSendState();
    setAutoCountdownMs(null);
    setTranscript('');
    setInputMessage('');
    setMicLevel(0);
    listeningRef.current = true;

    const handleVoiceError = (error: { type: string; message: string }) => {
      if (autoVoiceRef.current && error.message.startsWith('Suara tidak terdengar')) return;
      setVoiceError(error.message);
      if (error.type === 'PERMISSION_DENIED') {
        micPermissionDenied.current = true;
        autoBlockedRef.current = true;
      }
    };
    const handleVoiceEnd = () => {
      listeningRef.current = false;
      setMicStarting(false);
      setIsListening(false);
      setIsTranscribing(false);
      setMicLevel(0);
      setAutoCountdownMs(null);
    };

    if (voiceSupport.recorder) {
      // Jalur utama: rekam, deteksi hening, transkrip di server.
      // SpeechRecognition browser tidak memasukkan suara di HP Arya.
      void startRecording({
        onStart: () => {
          setMicStarting(false);
          setIsListening(true);
        },
        onLevel: (level) => setMicLevel(level),
        onTranscribing: () => {
          setIsListening(false);
          setIsTranscribing(true);
          setMicLevel(0);
        },
        onResult: (text) => {
          setTranscript(text);
          setInputMessage(text);
          if (autoVoiceRef.current && text.trim()) {
            void sendRef.current(text);
          }
        },
        onError: handleVoiceError,
        onEnd: handleVoiceEnd,
      });
      return;
    }

    // Cadangan: SpeechRecognition browser.
    startListening({
      onStart: () => {
        setMicStarting(false);
        setIsListening(true);
      },
      onResult: (text, isFinal) => {
        setTranscript(text);
        setInputMessage(text);
        autoSendRef.current = recordTranscript(autoSendRef.current, text, isFinal, Date.now());
      },
      onError: handleVoiceError,
      onEnd: handleVoiceEnd,
    });
  };

  const stopAutoListening = () => {
    stopListening();
    cancelRecording();
    listeningRef.current = false;
    setMicStarting(false);
    setIsListening(false);
    setIsTranscribing(false);
    setMicLevel(0);
    setAutoCountdownMs(null);
    autoSendRef.current = createAutoSendState();
  };

  // Penguji selesai bicara atau suaranya gagal: mic menyala sendiri
  // bila alur otomatis hidup. Watchdog TTS yang gagal tidak membuat
  // sesi macet, mic tetap menyala setelah pesan tampil.
  const maybeAutoListen = () => {
    if (!autoVoiceRef.current) return;
    if (!voiceInputSupported) {
      if (!sttUnsupportedTold.current) {
        sttUnsupportedTold.current = true;
        setVoiceError('Browser ini tidak mendukung input suara otomatis. Jawab dengan teks, atau buka di Chrome.');
      }
      return;
    }
    if (
      shouldAutoListen({
        autoEnabled: autoVoiceRef.current,
        muted: mutedRef.current,
        paused: pausedRef.current,
        blocked: autoBlockedRef.current || micPermissionDenied.current,
        speaking: false,
        loading: false,
        hasQuestion: true,
        sttSupported: voiceInputSupported,
      })
    ) {
      void beginListening(false);
    }
  };

  // Status berbicara mengikuti event asli utterance di voice.ts.
  // Manual berarti tap Dengarkan, jalan pasti walau mute menyala.
  const speak = (text: string, manual = false) => {
    if (isMuted && !manual) return;
    if (manual) {
      setIsMuted(false);
      mutedRef.current = false;
    }
    setVoiceError(null);
    let autoListenFired = false;
    const finishSpeaking = () => {
      setIsSpeaking(false);
      if (!autoListenFired) {
        autoListenFired = true;
        maybeAutoListen();
      }
    };
    void speakIndonesian(
      text,
      {
        onStart: () => setIsSpeaking(true),
        onEnd: finishSpeaking,
        onError: (message) => {
          setVoiceError(message);
          finishSpeaking();
        },
      },
      fetch,
      resolvePersonaGender(state.currentPersona)
    );
  };

  const toggleAutoVoice = () => {
    const next = !autoVoice;
    setAutoVoice(next);
    autoVoiceRef.current = next;
    localStorage.setItem('sidang-auto-voice', next ? '1' : '0');
    if (!next) {
      // Mati berarti alur manual lama. Mic yang sedang menyala tetap
      // menyala, tapi jawaban tidak terkirim sendiri.
      autoSendRef.current = cancelAutoSend(autoSendRef.current);
      setAutoCountdownMs(null);
    } else if (step === 'chat' && !isSpeaking && !state.isLoading) {
      maybeAutoListen();
    }
  };

  const handleSelectPersona = (persona: ExaminerPersona) => {
    selectPersona(persona);
    if (state.mode === 'byok' && !apiKey) setShowApiKeyInput(true);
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
      setThesisFullContent(text);

      const meta = extractThesisMeta(text);
      const filled: string[] = [];
      if (meta.title && canAutoFill(thesisTitle, autoFilledValues.current.title)) {
        setThesisTitle(meta.title);
        autoFilledValues.current.title = meta.title;
        filled.push('judul');
      }
      if (meta.fieldOfStudy && canAutoFill(fieldOfStudy, autoFilledValues.current.fieldOfStudy)) {
        setFieldOfStudy(meta.fieldOfStudy);
        autoFilledValues.current.fieldOfStudy = meta.fieldOfStudy;
        filled.push('bidang studi');
      }
      setAutoFilled(filled);

      const lowerText = text.toLowerCase();
      const abstrakIndex = lowerText.indexOf('abstrak');
      if (abstrakIndex !== -1) {
        setThesisAbstract(text.slice(abstrakIndex, abstrakIndex + 2000));
      } else {
        setThesisAbstract(text.slice(0, 2000));
      }
    } catch (error) {
      setError((error as { message: string }).message || 'Gagal membaca file');
    } finally {
      setIsExtracting(false);
    }
  };

  const handlePptUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    if (!/\.pptx$/i.test(file.name)) {
      setError('File presentasi harus .pptx. File .ppt lama simpan ulang sebagai .pptx dulu.');
      return;
    }
    setIsParsingPpt(true);
    setError(null);
    // Deck baru, bitmap deck lama dilepas dari cache gambar.
    clearSlideImageCache();
    try {
      const parsed = await parsePptx(await file.arrayBuffer());
      setPptSlides(parsed);
      setPptFileName(file.name);
      // PPT hanya berguna bila presentasi. Pilihan mode digeser
      // sekalian, mahasiswa tetap bisa mengubahnya.
      setSessionMode('presentasi');
      localStorage.setItem(SESSION_MODE_KEY, 'presentasi');
    } catch (error) {
      setPptSlides([]);
      setPptFileName('');
      setError((error as { message: string }).message || 'Gagal membaca PPT');
    } finally {
      setIsParsingPpt(false);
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
    // Tap ini gesture pengguna. Buka kunci audio sekarang, sebelum
    // fetch pertanyaan, agar suara penguji tidak diblokir Chrome.
    unlockAudio();
    // Izin mic diminta sekali di gesture yang sama bila alur otomatis
    // menyala, agar auto-listen pertama tidak gagal izin. Ditolak
    // berarti alur otomatis berhenti dengan pesan jelas, ketik tetap
    // jalan, prompt tidak diulang.
    if (autoVoiceRef.current && voiceInputSupported && !micPermissionAsked.current && !micPermissionDenied.current) {
      requestMicPermission()
        .then(() => {
          micPermissionAsked.current = true;
        })
        .catch(() => {
          micPermissionDenied.current = true;
          autoBlockedRef.current = true;
          setVoiceError('Izin mikrofon ditolak. Alur otomatis berhenti, jawab dengan teks, atau izinkan mikrofon lewat ikon gembok di alamat browser lalu tekan Mic.');
        });
    }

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
    setSessionTime(0);
    setAnswerTime(0);
    setStep('chat');
    window.scrollTo({ top: 0 });

    setLoading(true);
    try {
      // Dokumen utuh tidak pernah dikirim mentah. Konteks diringkas
      // terstruktur agar prompt awal aman di bawah batas mode gratis
      // dan tetap menyisakan ruang untuk riwayat tanya jawab.
      const contentForAI = buildThesisContext(
        { title: thesisTitle, abstract: thesisAbstract, fieldOfStudy, fullContent: thesisFullContent },
        state.mode === 'byok' ? BYOK_CONTEXT_BUDGET : FREE_CONTEXT_BUDGET
      );
      const builtSlides = pptSlides.length > 0
        ? pptSlides
        : buildSlides({ title: thesisTitle, abstract: thesisAbstract, fieldOfStudy, fullContent: thesisFullContent });
      setSlides(builtSlides);
      setSlideIndex(0);
      explanationsRef.current = [];
      setExplanations([]);
      setSkipWarning(null);
      setPhase(sessionMode === 'presentasi' ? 'presentasi' : 'tanyajawab');
      const basePrompt = generateInitialPrompt(thesisTitle, contentForAI, fieldOfStudy);
      const pptContext = pptSlides.length > 0
        ? `\n\nMahasiswa mengupload PPT presentasinya. Isi slide-nya:\n${pptContextText(pptSlides)}\nPertanyaanmu harus nyambung dengan isi slide ini, sebut nomor slide bila relevan.`
        : '';
      const initialPrompt = sessionMode === 'presentasi'
        ? `${basePrompt}${pptContext}\n\nMode sesi: mahasiswa presentasi dulu per slide (${builtSlides.map((sl) => sl.title).join(', ')}), lalu tanya jawab. Sambut singkat dan persilakan mahasiswa menjelaskan slide pertama. Selama presentasi, tanggapi penjelasan mahasiswa: sesekali sela dengan SATU pertanyaan tajam tentang slide yang sedang dijelaskan, atau persilakan lanjut ke slide berikut bila penjelasan cukup.`
        : `${basePrompt}${pptContext}`;
      const userMsg: Message = { id: `msg-${Date.now()}`, role: 'user', content: initialPrompt, timestamp: new Date().toISOString() };
      addMessage(userMsg);
      const response = await sendMessage([userMsg], state.currentPersona.systemPrompt, state.selectedModel, apiKey, state.mode, { brief: true, personaId: state.currentPersona.id });
      addMessage({ id: `msg-${Date.now()}-response`, role: 'assistant', content: response, timestamp: new Date().toISOString() });
      setAnswerTime(0);
      setLoading(false);
      speak(response);
    } catch (error) {
      setError((error as { message: string }).message);
    } finally {
      setLoading(false);
    }
  };

  const handleSendMessage = async (textOverride?: string) => {
    const rawText = (textOverride ?? inputMessage).trim();
    const text = phase === 'presentasi' && rawText && !rawText.startsWith('Presentasi selesai')
      ? `[Menjelaskan slide ${slideIndex + 1} dari ${slides.length}: ${slides[slideIndex]?.title || 'Presentasi'}] ${rawText}`
      : rawText;
    if (!text || !state.currentPersona || state.isLoading) return;
    if (phase === 'presentasi' && rawText && !rawText.startsWith('Presentasi selesai')) {
      explanationsRef.current = recordExplanation(explanationsRef.current, slideIndex, rawText);
      setExplanations(explanationsRef.current);
    }
    stopAutoListening();
    stopAudio();
    setIsSpeaking(false);
    const userMsg: Message = { id: `msg-${Date.now()}`, role: 'user', content: text, timestamp: new Date().toISOString() };
    addMessage(userMsg);
    setInputMessage('');
    setTranscript('');

    setLoading(true);
    try {
      const response = await sendMessage([...state.messages, userMsg], state.currentPersona.systemPrompt, state.selectedModel, apiKey, state.mode, { brief: true, personaId: state.currentPersona.id });
      addMessage({ id: `msg-${Date.now()}-response`, role: 'assistant', content: response, timestamp: new Date().toISOString() });
      setAnswerTime(0);
      setLoading(false);
      speak(response);
    } catch (error) {
      setError((error as { message: string }).message);
    } finally {
      setLoading(false);
    }
  };

  const finishPresentation = () => {
    const skipped = unexplainedSlideIndexes(slides.length, explanationsRef.current);
    if (skipped.length > 0) {
      setSkipWarning(skipped);
      return;
    }
    setPhase('tanyajawab');
    void handleSendMessage(buildPresentationSummary(slides, explanationsRef.current));
  };

  const handleEndSession = async () => {
    if (timerRef.current) clearInterval(timerRef.current);
    stopAudio();
    stopAutoListening();
    setIsSpeaking(false);
    setLoading(true);
    setEvaluationFailed(false);
    try {
      const feedbackPrompt = generateFeedbackPrompt(state.messages);
      const feedbackResponse = await sendMessage(
        [{ id: 'feedback', role: 'user', content: feedbackPrompt, timestamp: new Date().toISOString() }],
        'Kamu adalah evaluator sidang yang memberikan feedback konstruktif. Berikan output dalam format JSON yang valid.',
        state.selectedModel, apiKey, state.mode, { maxTokens: 900, task: 'feedback' }
      );
      const jsonMatch = feedbackResponse.match(/\{[\s\S]*\}/);
      if (!jsonMatch) throw new Error('Respons evaluasi tidak berisi JSON');
      const cleanedJson = jsonMatch[0]
        .replace(/[\x00-\x1F\x7F]/g, ' ')
        .replace(/\s+/g, ' ')
        .trim();
      const parsedFeedback = JSON.parse(cleanedJson) as SessionFeedback;
      if (typeof parsedFeedback.overallScore !== 'number') {
        throw new Error('Respons evaluasi tidak berisi skor');
      }
      setFeedback(parsedFeedback);
      endSession(parsedFeedback);
    } catch (error) {
      console.error('Failed to generate feedback:', error);
      // No silent fallback score. The user sees that evaluation failed
      // and can retry. The session is saved without a score.
      const failedFeedback: SessionFeedback = {
        overallScore: 0,
        strengths: [],
        improvements: [],
        summary: 'Evaluasi gagal dibuat. Skor tidak tersedia untuk sesi ini.',
        evaluationFailed: true,
      };
      setFeedback(null);
      setEvaluationFailed(true);
      endSession(failedFeedback);
    } finally {
      setLoading(false);
      setStep('feedback');
    }
  };

  sendRef.current = handleSendMessage;

  const allPersonas = [...DEFAULT_PERSONAS, ...state.personas.filter((p) => p.isCustom)];
  const freeModels = availableModels.filter((m) => m.isFree);
  const paidModels = availableModels.filter((m) => !m.isFree);
  const assistantMessages = state.messages.filter((m) => m.role === 'assistant');
  const userAnswers = Math.max(0, state.messages.filter((m) => m.role === 'user').length - 1);
  const currentQuestion = assistantMessages[assistantMessages.length - 1]?.content;

  const modelSelect = (
    <div className="rounded-[10px] border border-line bg-surface p-5">
      <label htmlFor="model-select" className="text-sm font-medium text-ink">Model AI</label>
      <select
        id="model-select"
        value={state.selectedModel}
        onChange={(e) => selectModel(e.target.value)}
        className="mt-2 w-full rounded-lg border border-line bg-surface px-4 py-3 text-ink focus:border-primary focus:outline-none"
      >
        <optgroup label="Model Gratis">
          {freeModels.map((model) => (
            <option key={model.id} value={model.id}>{model.name}</option>
          ))}
        </optgroup>
        {paidModels.length > 0 && (
          <optgroup label="Model Berbayar (saldo key kamu)">
            {paidModels.map((model) => (
              <option key={model.id} value={model.id}>{model.name}</option>
            ))}
          </optgroup>
        )}
      </select>
      <p className="mt-2 text-xs text-secondary">
        Daftar model gratis diperbarui dari katalog OpenRouter. Model berbayar memakai saldo API
        key kamu sendiri.
      </p>
    </div>
  );

  const apiKeyModal = showApiKeyInput && (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4" role="dialog" aria-modal="true" aria-label="Masukkan API key">
      <div className="w-full max-w-md rounded-xl border border-line bg-surface p-6 shadow-subtle">
        <h3 className="flex items-center gap-2 text-lg font-semibold text-ink">
          <Icon name="key" className="h-5 w-5 text-primary" />
          Masukkan API Key
        </h3>
        <p className="mt-2 text-sm text-secondary">
          Gladi gratis dengan API key OpenRouter kamu sendiri. Buat key di{' '}
          <a href="https://openrouter.ai/keys" target="_blank" rel="noopener noreferrer" className="font-medium text-primary hover:underline">
            openrouter.ai/keys
          </a>
          . Key hanya tersimpan di browser ini.
        </p>
        <ApiKeyRiskNote />
        <input
          type="password"
          value={apiKey}
          onChange={(e) => setApiKey(e.target.value)}
          placeholder="sk-or-..."
          aria-label="API key OpenRouter"
          className="mt-4 w-full rounded-lg border border-line px-4 py-3 focus:border-primary focus:outline-none"
        />
        <div className="mt-5 flex justify-end gap-3">
          <button onClick={() => setShowApiKeyInput(false)} className="min-h-[44px] px-4 py-2 text-secondary hover:text-ink">
            Batal
          </button>
          <button
            onClick={handleSaveApiKey}
            disabled={!apiKey.trim()}
            className="min-h-[44px] rounded-lg bg-primary px-6 py-2 font-medium text-white transition-colors hover:bg-primary-hover disabled:opacity-50"
          >
            Simpan
          </button>
        </div>
      </div>
    </div>
  );

  // Step 1: Persona selection
  if (step === 'persona') {
    return (
      <div className="min-h-screen bg-paper text-ink">
        <SiteHeader active="Simulasi" />
        <main className="mx-auto max-w-[1100px] px-4 py-10 sm:px-6 lg:px-10">
          <p className="text-xs font-semibold uppercase tracking-[0.18em] text-secondary">Simulasi Sidang</p>
          <h1 className="mt-2 text-3xl font-bold tracking-tight sm:text-4xl">Pilih Tipe Penguji</h1>
          <p className="mt-2 text-secondary">Pilih karakter dosen penguji untuk simulasi sidang.</p>

          <div className="mt-8 grid gap-4 md:grid-cols-2">
            {allPersonas.map((persona, i) => (
              <button
                key={persona.id}
                onClick={() => handleSelectPersona(persona)}
                className={`rounded-[10px] border bg-surface p-5 text-left shadow-subtle transition-colors ${
                  state.currentPersona?.id === persona.id
                    ? 'border-primary bg-[#EAF2EC]'
                    : 'border-line hover:border-primary'
                }`}
              >
                <span className="flex items-center gap-4">
                  <PersonaAvatar personaId={persona.id} name={persona.name} size="lg" tone={i} />
                  <span>
                    <span className="block font-semibold">{persona.name}</span>
                    <span className="mt-0.5 block text-sm text-secondary">{persona.description}</span>
                    {persona.isCustom && (
                      <span className="mt-2 inline-block rounded-md border border-line px-2 py-0.5 text-[11px] text-secondary">
                        Custom
                      </span>
                    )}
                  </span>
                </span>
              </button>
            ))}
          </div>

          <div className="mt-6 space-y-4">
            <ModeSelect mode={state.mode} onChange={setMode} />
            {state.mode === 'byok' && modelSelect}
          </div>
          <p className="mt-4 text-sm text-secondary">
            Mau penguji dengan karakter sendiri?{' '}
            <Link href="/personas" className="inline-flex min-h-[44px] items-center font-medium text-primary hover:underline">
              Buat persona custom
            </Link>
            .
          </p>
        </main>
        <SiteFooter />
        {apiKeyModal}
      </div>
    );
  }

  // Step 2: Thesis input
  if (step === 'thesis') {
    return (
      <div className="min-h-screen bg-paper text-ink">
        <SiteHeader active="Simulasi" />
        <main className="mx-auto max-w-2xl px-4 py-10 sm:px-6">
          <button onClick={() => setStep('persona')} className="inline-flex min-h-[44px] items-center gap-2 text-sm text-secondary hover:text-ink">
            <Icon name="arrow-left" className="h-4 w-4" />
            Kembali
          </button>
          <h1 className="mt-2 text-3xl font-bold tracking-tight">Input Data Skripsi/Tesis</h1>

          <div className="mt-8 rounded-[10px] border border-line bg-surface p-6 shadow-subtle">
            <div className="mb-6 flex items-center gap-4 rounded-[10px] border border-line bg-paper p-4">
              <PersonaAvatar personaId={state.currentPersona?.id} name={state.currentPersona?.name || '?'} size="lg" />
              <div>
                <p className="font-semibold">{state.currentPersona?.name}</p>
                <p className="text-sm text-secondary">{state.currentPersona?.description}</p>
              </div>
            </div>

            <div className="space-y-5">
              <div className="rounded-[10px] border border-dashed border-line p-4">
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
                    className="inline-flex min-h-[44px] items-center gap-2 rounded-lg border border-line bg-surface px-4 py-2 font-medium transition-colors hover:border-primary disabled:opacity-50"
                  >
                    <Icon name="upload" className="h-4 w-4 text-primary" />
                    {isExtracting ? 'Mengekstrak...' : 'Upload Dokumen Skripsi (PDF/DOCX/TXT)'}
                  </button>
                  {uploadedFileName && (
                    <div className="mt-3">
                      <p className="flex items-center justify-center gap-1.5 text-sm font-medium text-success">
                        <Icon name="check" className="h-4 w-4" />
                        {uploadedFileName}
                      </p>
                      {thesisFullContent && (
                        <p className="mt-1 text-xs text-secondary">
                          Dokumen {Math.round(thesisFullContent.length / 1000)}K karakter. Isinya diringkas otomatis, judul, abstrak, dan potongan tiap bab yang dikirim ke AI penguji.
                        </p>
                      )}
                    </div>
                  )}
                  <p className="mt-2 text-xs text-secondary">
                    Upload file agar AI penguji membaca ringkasan terstruktur skripsimu. File dibaca di browser kamu.
                  </p>
                  {autoFilled.length > 0 && (
                    <p className="mt-2 text-xs font-medium text-primary">
                      {autoFilled.join(' dan ')} terisi otomatis dari dokumen. Periksa dan ubah bila perlu.
                    </p>
                  )}
                </div>
              </div>

              <div className="flex items-center gap-4" aria-hidden="true">
                <span className="h-px flex-1 bg-line" />
                <span className="text-sm text-muted">atau isi manual</span>
                <span className="h-px flex-1 bg-line" />
              </div>

              <div>
                <label htmlFor="thesis-title" className="mb-2 block text-sm font-medium">Judul Skripsi/Tesis *</label>
                <input
                  id="thesis-title"
                  type="text"
                  value={thesisTitle}
                  onChange={(e) => { setThesisTitle(e.target.value); if (e.target.value !== autoFilledValues.current.title) autoFilledValues.current.title = undefined; setAutoFilled((f) => f.filter((x) => x !== 'judul')); }}
                  className={`w-full rounded-lg border px-4 py-3 focus:outline-none ${formErrors.title ? 'border-danger' : 'border-line focus:border-primary'}`}
                  placeholder="Masukkan judul penelitian Anda"
                />
                {formErrors.title && <p className="mt-1 text-sm text-danger">{formErrors.title}</p>}
              </div>

              <div>
                <label htmlFor="field-of-study" className="mb-2 block text-sm font-medium">Bidang Studi *</label>
                <select
                  id="field-of-study"
                  value={fieldOfStudy}
                  onChange={(e) => { setFieldOfStudy(e.target.value); if (e.target.value !== autoFilledValues.current.fieldOfStudy) autoFilledValues.current.fieldOfStudy = undefined; setAutoFilled((f) => f.filter((x) => x !== 'bidang studi')); }}
                  className={`w-full rounded-lg border px-4 py-3 focus:outline-none ${formErrors.fieldOfStudy ? 'border-danger' : 'border-line focus:border-primary'}`}
                >
                  <option value="">Pilih bidang studi</option>
                  {FIELDS_OF_STUDY.map((field) => (
                    <option key={field} value={field}>{field}</option>
                  ))}
                </select>
                {formErrors.fieldOfStudy && <p className="mt-1 text-sm text-danger">{formErrors.fieldOfStudy}</p>}
              </div>

              <div>
                <label htmlFor="thesis-abstract" className="mb-2 block text-sm font-medium">Abstrak *</label>
                <textarea
                  id="thesis-abstract"
                  value={thesisAbstract}
                  onChange={(e) => setThesisAbstract(e.target.value)}
                  rows={6}
                  className={`w-full resize-none rounded-lg border px-4 py-3 focus:outline-none ${formErrors.abstract ? 'border-danger' : 'border-line focus:border-primary'}`}
                  placeholder="Paste abstrak penelitian Anda di sini..."
                />
                {formErrors.abstract && <p className="mt-1 text-sm text-danger">{formErrors.abstract}</p>}
              </div>

              <fieldset>
                <legend className="mb-2 text-sm font-medium">Cara Sidang</legend>
                <div className="grid gap-3 sm:grid-cols-2">
                  {([
                    { id: 'presentasi', title: 'Presentasi + Tanya Jawab', desc: 'Jelaskan slide yang dibuat otomatis dari naskahmu, penguji bisa menyela, lalu tanya jawab penuh.' },
                    { id: 'langsung', title: 'Langsung Tanya Jawab', desc: 'Tanpa presentasi. Penguji langsung bertanya tentang penelitianmu.' },
                  ] as const).map((option) => (
                    <button
                      key={option.id}
                      type="button"
                      aria-pressed={sessionMode === option.id}
                      onClick={() => { setSessionMode(option.id); localStorage.setItem(SESSION_MODE_KEY, option.id); }}
                      className={`min-h-[44px] rounded-[10px] border p-4 text-left transition-colors ${sessionMode === option.id ? 'border-primary bg-[#EAF2EC]' : 'border-line bg-surface hover:border-primary'}`}
                    >
                      <span className="flex items-center justify-between font-semibold">
                        {option.title}
                        {sessionMode === option.id && <Icon name="check" className="h-4 w-4 text-primary" />}
                      </span>
                      <span className="mt-1 block text-sm leading-relaxed text-secondary">{option.desc}</span>
                    </button>
                  ))}
                </div>
              </fieldset>

              <div className="rounded-[10px] border border-dashed border-line p-4">
                <input
                  ref={pptInputRef}
                  type="file"
                  accept=".pptx"
                  onChange={handlePptUpload}
                  className="hidden"
                />
                <div className="text-center">
                  <button
                    type="button"
                    onClick={() => pptInputRef.current?.click()}
                    disabled={isParsingPpt}
                    className="inline-flex min-h-[44px] items-center gap-2 rounded-lg border border-line bg-surface px-4 py-2 font-medium transition-colors hover:border-primary disabled:opacity-50"
                  >
                    <Icon name="upload" className="h-4 w-4 text-primary" />
                    {isParsingPpt ? 'Membaca PPT...' : 'Upload PPT Presentasi (.pptx)'}
                  </button>
                  {pptFileName && pptSlides.length > 0 ? (
                    <div className="mt-3">
                      <p className="flex items-center justify-center gap-1.5 text-sm font-medium text-success">
                        <Icon name="check" className="h-4 w-4" />
                        {pptFileName}
                      </p>
                      <p className="mt-1 text-xs text-secondary">
                        {pptSlides.length} slide terbaca. Slide tampil di proyektor mendekati aslinya, latar, posisi, warna, dan gambar ikut. Font khusus dan animasi bisa berbeda. Slide ini juga jadi bahan pertanyaan penguji.
                      </p>
                      {pptSlides.some((s) => s.imageNote) && (
                        <p className="mt-1 text-xs text-danger">
                          Sebagian gambar dilewati supaya tidak menghabiskan memori HP.{' '}
                          {pptSlides
                            .map((s, i) => (s.imageNote ? `Slide ${i + 1}` : null))
                            .filter(Boolean)
                            .join(', ')}{' '}
                          tetap tampil tanpa gambar itu.
                        </p>
                      )}
                      <button
                        type="button"
                        onClick={() => { clearSlideImageCache(); setPptSlides([]); setPptFileName(''); }}
                        className="mt-1 inline-flex min-h-[44px] items-center text-xs font-medium text-danger hover:underline"
                      >
                        Hapus PPT, pakai slide otomatis
                      </button>
                    </div>
                  ) : (
                    <p className="mt-2 text-xs text-secondary">
                      Opsional. Tanpa PPT, slide dibuat otomatis dari naskahmu. File dibaca di browser kamu, maksimal 20 MB.
                    </p>
                  )}
                </div>
              </div>

              {state.error && (
                <p className="rounded-lg border border-danger/40 bg-[#FDECEC] p-3 text-sm text-danger">{state.error}</p>
              )}

              <button
                onClick={handleStartSimulation}
                className="inline-flex min-h-[52px] w-full items-center justify-center gap-2 rounded-lg bg-primary px-6 py-3.5 font-medium text-white transition-colors hover:bg-primary-hover"
              >
                Mulai Simulasi Sidang
                <Icon name="arrow-right" className="h-4 w-4" />
              </button>
            </div>
          </div>
        </main>
        <SiteFooter />
      </div>
    );
  }

  // Step 3: Simulation workspace, panggung video conference
  if (step === 'chat') {
    const handleToggleMute = () => {
      const next = !isMuted;
      if (next) {
        // Mute mematikan suara penguji dan auto-listen sekaligus.
        stopAudio();
        setIsSpeaking(false);
        if (isListening || micStarting) stopAutoListening();
      }
      setIsMuted(next);
      mutedRef.current = next;
    };

    const handleStartListening = () => {
      void beginListening(true);
    };

    const handleStopListening = () => {
      if (voiceSupport.recorder) {
        // Berhenti berarti selesai bicara: transkrip rekamannya.
        finishRecording();
        return;
      }
      stopAutoListening();
      if (transcript) setInputMessage(transcript);
    };

    const persona = state.currentPersona;
    // POV first person: penguji pilihan di tengah, dua penguji lain
    // mengapit. Suara dan pertanyaan dari penguji tengah.
    const sideExaminers = DEFAULT_PERSONAS.filter((p) => p.id !== persona?.id).slice(0, 2);
    const panelExaminers = [sideExaminers[0], persona, sideExaminers[1]].filter(Boolean) as ExaminerPersona[];
    const currentSlide = slides[slideIndex];
    const stageActive = activeStageIndex(sessionMode, phase);
    const [personaField, ...personaTraits] = (persona?.description || '').split('•').map((s) => s.trim());
    const stageStatus = isPaused
      ? 'Sesi dijeda'
      : isSpeaking
        ? 'Penguji berbicara'
        : state.isLoading
          ? 'Penguji berpikir'
          : isTranscribing
            ? 'Mentranskrip jawaban'
            : isListening
              ? 'Mendengarkan, bicara sekarang'
              : 'Sesi Tanya Jawab';

    const controlButton = (
      label: string,
      icon: React.ReactNode,
      onClick: () => void,
      opts: { danger?: boolean; active?: boolean; disabled?: boolean; pressed?: boolean } = {}
    ) => (
      <button
        onClick={onClick}
        disabled={opts.disabled}
        aria-pressed={opts.pressed}
        aria-label={label}
        className="flex min-h-[56px] min-w-[47px] flex-col items-center justify-center gap-1 rounded-lg px-0.5 py-1.5 text-[10px] font-medium text-white/85 transition-colors hover:bg-white/10 disabled:opacity-40 sm:min-w-[64px] sm:text-xs"
      >
        <span
          className={`inline-flex h-10 w-10 items-center justify-center rounded-full sm:h-11 sm:w-11 ${
            opts.danger
              ? 'bg-danger text-white'
              : opts.active
                ? 'bg-primary text-white'
                : 'bg-white/15 text-white'
          }`}
        >
          {icon}
        </span>
        {label}
      </button>
    );

    // Laptop mahasiswa di latar depan: UI geser slide di atas laptop 3D.
    const laptopControls = (
      <div className="flex w-full justify-center sm:justify-end sm:pr-4">
        <div className="w-full max-w-md">
          <div className="rounded-[10px] border border-white/15 bg-[#17191F] p-2 sm:rounded-b-none sm:border-4 sm:border-b-0 sm:border-[#22262E] sm:bg-[#11141A] sm:shadow-[0_18px_40px_rgba(0,0,0,0.55)]">
            <div className="bg-[#FFFDF4] px-3 py-2 text-left">
              {/* Info slide mobile: laptop-slide disembunyikan di panggung
                  voxel, baris ini menjaga nomor dan progres terbaca. */}
              <p className="flex items-center justify-between gap-2 text-[11px] font-medium text-secondary sm:hidden">
                <span className="truncate">
                  {phase === 'presentasi' && currentSlide ? currentSlide.title : 'Sesi tanya jawab'}
                </span>
                {phase === 'presentasi' && slides.length > 0 && (
                  <span className="shrink-0 tabular-nums">
                    Dijelaskan {slides.length - unexplainedSlideIndexes(slides.length, explanations).length} dari {slides.length}
                  </span>
                )}
              </p>
              <div key={`laptop-${phase}-${slideIndex}`} className="laptop-slide slide-swap">
                <p className="truncate text-[10px] font-semibold uppercase tracking-[0.12em] text-secondary">
                  {phase === 'presentasi' && currentSlide ? `Laptop kamu, slide ${slideIndex + 1} dari ${slides.length}` : 'Laptop kamu'}
                </p>
                <p className="mt-0.5 line-clamp-1 text-sm font-bold text-ink">
                  {phase === 'presentasi' && currentSlide ? currentSlide.title : thesisTitle}
                </p>
                {phase === 'presentasi' && currentSlide && currentSlide.bullets.length > 0 && (
                  <p className="mt-0.5 line-clamp-1 text-[11px] text-secondary">{currentSlide.bullets[0]}</p>
                )}
                {phase === 'presentasi' && slides.length > 0 && (
                  <p className="mt-0.5 text-[11px] font-medium text-secondary">
                    Dijelaskan {slides.length - unexplainedSlideIndexes(slides.length, explanations).length} dari {slides.length} slide
                  </p>
                )}
              </div>
              {phase === 'presentasi' && slides.length > 0 ? (
                <div className="mt-2 flex items-center gap-2">
                  <button
                    onClick={() => setSlideIndex((i) => Math.max(0, i - 1))}
                    disabled={slideIndex === 0 || state.isLoading}
                    aria-label="Slide sebelum"
                    className="inline-flex min-h-[44px] flex-1 items-center justify-center gap-1 rounded-md border border-line bg-surface px-2 py-2 text-sm font-medium text-ink disabled:opacity-40"
                  >
                    <Icon name="arrow-left" className="h-4 w-4" />
                    Sebelum
                  </button>
                  <span className="min-w-[52px] text-center font-mono text-sm tabular-nums text-secondary">
                    {slideIndex + 1} / {slides.length}
                  </span>
                  {slideIndex < slides.length - 1 ? (
                    <button
                      onClick={() => setSlideIndex((i) => Math.min(slides.length - 1, i + 1))}
                      disabled={state.isLoading}
                      aria-label="Slide berikut"
                      className="inline-flex min-h-[44px] flex-1 items-center justify-center gap-1 rounded-md bg-primary px-2 py-2 text-sm font-medium text-white hover:bg-primary-hover disabled:opacity-40"
                    >
                      Berikut
                      <Icon name="arrow-right" className="h-4 w-4" />
                    </button>
                  ) : (
                    <button
                      onClick={finishPresentation}
                      disabled={state.isLoading}
                      className="inline-flex min-h-[44px] flex-1 items-center justify-center rounded-md bg-danger px-2 py-2 text-sm font-medium text-white disabled:opacity-40"
                    >
                      Selesai, tanya jawab
                    </button>
                  )}
                </div>
              ) : (
                <p className="mt-2 flex min-h-[44px] items-center text-xs text-secondary">
                  Presentasi selesai. Fokus jawab pertanyaan penguji.
                </p>
              )}
            </div>
          </div>
          {/* Basis laptop dan meja mahasiswa, desktop saja. Di mobile
              kontrol adalah panel di bawah panggung, bukan laptop HTML. */}
          <div className="mx-auto hidden h-2.5 w-[108%] max-w-none -translate-x-[4%] rounded-b-md bg-[#22262E] sm:block" aria-hidden="true" />
          <div className="mx-auto mt-1 hidden h-2 w-3/4 bg-[#3E2C20] sm:block" aria-hidden="true" />
        </div>
      </div>
    );

    return (
      <div className="min-h-screen bg-paper text-ink">
        {/* Session header, chrome Swiss Editorial */}
        <header className="sticky top-0 z-40 border-b border-line bg-paper/95 backdrop-blur">
          <div className="mx-auto flex h-16 max-w-[1440px] items-center justify-between gap-4 px-4 sm:px-6 lg:px-10">
            <Link href="/" aria-label="Gladi beranda" className="inline-flex min-h-[44px] items-center">
              <Logo />
            </Link>
            <div className="flex items-center gap-3 sm:gap-5">
              <span className="hidden max-w-[320px] truncate text-sm text-secondary lg:block">{thesisTitle}</span>
              <span className="flex items-center gap-2 text-sm">
                <span className={`h-2.5 w-2.5 rounded-full ${isPaused ? 'bg-warning' : 'bg-success'}`} aria-hidden="true" />
                <span className="hidden text-secondary sm:block">{isPaused ? 'Sesi dijeda' : 'Sesi berlangsung'}</span>
                <span className="font-mono text-lg font-semibold tabular-nums">{formatTime(sessionTime)}</span>
              </span>
            </div>
          </div>
        </header>

        <main className="mx-auto max-w-[1440px] px-3 py-4 sm:px-6 lg:px-10">
          {/* Tahap sidang sebagai chip, tidak menenggelamkan panggung */}
          <ol className="mb-3 flex flex-wrap items-center gap-1.5" aria-label="Tahap sidang">
            {STAGES.map((stage, i) => {
              const status = i < stageActive ? 'done' : i === stageActive ? 'active' : 'upcoming';
              return (
                <li
                  key={stage}
                  aria-current={status === 'active' ? 'step' : undefined}
                  className={`inline-flex min-h-[32px] items-center gap-1.5 rounded-full border px-3 py-1 text-xs ${
                    status === 'active'
                      ? 'border-primary bg-[#EAF2EC] font-semibold text-primary'
                      : status === 'done'
                        ? 'border-line bg-surface text-secondary'
                        : 'border-line bg-surface text-muted'
                  }`}
                >
                  {status === 'done' ? <Icon name="check" className="h-3 w-3" /> : <span className="tabular-nums">{i + 1}</span>}
                  {stage}
                </li>
              );
            })}
          </ol>

          <div className="grid gap-4 xl:grid-cols-[minmax(0,1fr)_360px]">
            {/* Panggung video conference */}
            <section className="min-w-0">
              <div className="overflow-hidden rounded-xl bg-[#101216] shadow-subtle">
                <div className="relative flex min-h-[520px] flex-col sm:min-h-[560px]">
                  {/* Badge panggung */}
                  <div className="flex items-start justify-between gap-3 p-4">
                    <span className="inline-flex items-center gap-2 rounded-full bg-black/55 px-3 py-1.5 text-xs font-medium text-white">
                      <span className={`h-2 w-2 rounded-full ${isPaused ? 'bg-warning' : 'bg-success'}`} aria-hidden="true" />
                      {stageStatus}
                      <span className="font-mono tabular-nums text-white/70">{formatTime(sessionTime)}</span>
                    </span>
                    <span className="rounded-full bg-black/55 px-3 py-1.5 text-xs font-medium text-white">
                      Pertanyaan <span className="tabular-nums">{assistantMessages.length}</span>
                    </span>
                  </div>

                  {/* Ruang kelas first person: dari kursi mahasiswa
                      menghadap layar proyektor, meja tiga penguji,
                      laptop sendiri di latar depan buat geser slide. */}
                  <VoxelSession
                    examiners={panelExaminers.map((e) => ({ id: e.id, name: e.name }))}
                    mainIndex={Math.max(0, panelExaminers.findIndex((e) => e.id === persona?.id))}
                    slide={{
                      label: phase === 'presentasi' && currentSlide ? `Slide ${slideIndex + 1} dari ${slides.length}` : 'Ruang Sidang',
                      title: phase === 'presentasi' && currentSlide ? currentSlide.title : thesisTitle,
                      bullets: phase === 'presentasi' && currentSlide ? currentSlide.bullets.slice(0, 4) : ['Sesi tanya jawab. Jawab pertanyaan penguji dengan mic atau teks.'],
                      // Slide PPT digambar mendekati aslinya di proyektor
                      // dan laptop 3D, bukan format poin Gladi.
                      render: phase === 'presentasi' ? currentSlide?.render : undefined,
                    }}
                    speaking={isSpeaking}
                    listening={isListening}
                    controls={laptopControls}
                    fallback={(
                  <div className="relative flex flex-1 flex-col px-3 pb-4 pt-1 sm:px-6 sm:pb-[340px]">
                    {/* Dinding kelas hijau papan tulis, lantai kayu */}
                    <div className="pointer-events-none absolute inset-x-0 top-0 h-[74%] bg-[#173F33]" aria-hidden="true" />
                    <div className="pointer-events-none absolute inset-x-0 bottom-0 h-[26%] bg-[#4A3524]" aria-hidden="true" />
                    {/* Papan tulis kapur di sisi dinding */}
                    <div className="pointer-events-none absolute left-3 top-16 hidden w-24 border-2 border-[#0E2A21] bg-[#1E5B4A] px-2 py-2 text-[10px] leading-relaxed text-white/70 lg:block" aria-hidden="true">
                      SIDANG
                      <br />
                      SKRIPSI
                      <br />
                      <span className="text-white/40">gladi dulu</span>
                    </div>
                    <div className="pointer-events-none absolute right-3 top-16 hidden w-24 border-2 border-[#0E2A21] bg-[#F7F2E4] px-2 py-2 text-[10px] leading-relaxed text-secondary lg:block" aria-hidden="true">
                      JADWAL
                      <br />
                      Ruang 3.2
                      <br />
                      <span className="text-danger">hari ini</span>
                    </div>

                    {/* Layar proyektor */}
                    <div className="relative z-10 mx-auto w-full max-w-2xl">
                      <div className="mx-auto h-2 w-40 bg-[#0E2A21]" aria-hidden="true" />
                      <div className="relative border-x-4 border-b-4 border-[#0E2A21] bg-[#FFFDF4] px-4 py-3 text-left shadow-[0_18px_50px_rgba(0,0,0,0.45)] sm:px-6 sm:py-4">
                        <div className="projector-glow pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_center,rgba(255,244,200,0.35),transparent_70%)]" aria-hidden="true" />
                        {phase === 'presentasi' && currentSlide?.render ? (
                          // Slide PPT asli, bukan format poin Gladi.
                          <div key={`${phase}-${slideIndex}`} className="slide-swap relative">
                            <SlideCanvas
                              label={`Slide ${slideIndex + 1} dari ${slides.length}`}
                              title={currentSlide.title}
                              bullets={currentSlide.bullets}
                              render={currentSlide.render}
                              className="block w-full"
                            />
                          </div>
                        ) : (
                        <div key={`${phase}-${slideIndex}`} className="slide-swap relative">
                          <p className="flex items-center justify-between gap-2 text-[11px] font-semibold uppercase tracking-[0.14em] text-secondary">
                            <span>{phase === 'presentasi' && currentSlide ? `Slide ${slideIndex + 1} dari ${slides.length}` : 'Ruang Sidang'}</span>
                            {phase === 'presentasi' && currentSlide && (
                              <span className="normal-case tracking-normal">
                                {currentSlide.source === 'ppt' ? 'Dari PPT kamu' : currentSlide.source === 'dokumen' ? 'Dari naskahmu' : 'Dari judul dan abstrak'}
                              </span>
                            )}
                          </p>
                          <p className="mt-1 line-clamp-2 text-lg font-bold leading-snug text-ink sm:text-2xl">
                            {phase === 'presentasi' && currentSlide ? currentSlide.title : thesisTitle}
                          </p>
                          {phase === 'presentasi' && currentSlide && currentSlide.bullets.length > 0 && (
                            <ul className="mt-2 space-y-1.5">
                              {currentSlide.bullets.slice(0, 4).map((bullet, i) => (
                                <li key={i} className="line-clamp-2 flex gap-2 text-xs leading-relaxed text-secondary sm:text-sm">
                                  <span className="mt-[7px] h-1.5 w-1.5 shrink-0 bg-danger" aria-hidden="true" />
                                  {bullet}
                                </li>
                              ))}
                            </ul>
                          )}
                          {phase !== 'presentasi' && (
                            <p className="mt-2 text-xs text-secondary sm:text-sm">Sesi tanya jawab. Jawab pertanyaan penguji dengan mic atau teks.</p>
                          )}
                        </div>
                        )}
                      </div>
                      {/* Berkas cahaya proyektor */}
                      <div className="pointer-events-none mx-auto h-6 w-3/4 bg-[linear-gradient(to_bottom,rgba(255,244,200,0.18),transparent)] [clip-path:polygon(18%_0,82%_0,100%_100%,0_100%)]" aria-hidden="true" />
                    </div>

                    {/* Tiga penguji di balik meja */}
                    <div className="relative z-10 -mt-2 grid grid-cols-3 items-end gap-2 sm:gap-4">
                      {panelExaminers.map((examiner) => {
                        const isMain = examiner.id === persona?.id;
                        return (
                          <div key={examiner.id} className={`flex flex-col items-center text-center ${isMain ? '' : 'opacity-85'}`}>
                            <span className={`rounded-full bg-[#F7F2E4] ${isMain && isSpeaking ? 'ring-4 ring-danger/80 motion-safe:animate-pulse' : isMain ? 'ring-2 ring-white/70' : 'ring-1 ring-white/25'}`}>
                              <PersonaAvatar personaId={examiner.id} name={examiner.name} size={isMain ? 'xl' : 'lg'} />
                            </span>
                            <span className={`mt-2 max-w-full truncate border px-2 py-1 text-[11px] font-semibold sm:text-xs ${isMain ? 'border-white bg-white text-ink' : 'border-white/30 bg-black/45 text-white'}`}>
                              {examiner.name}
                            </span>
                            <span className="mt-1 hidden max-w-full truncate text-[11px] text-white/60 sm:block">
                              {examiner.description.split('•')[0]}
                            </span>
                          </div>
                        );
                      })}
                    </div>
                    {/* Meja penguji, perspektif dari kursi mahasiswa */}
                    <div className="relative z-10 mx-auto mt-2 h-8 w-full max-w-2xl bg-[#5B4030] [transform:perspective(400px)_rotateX(38deg)]" aria-hidden="true" />
                    <p className="relative z-10 mt-2 min-h-[24px] text-center text-sm text-white/85" aria-live="polite">
                      {isSpeaking && `${persona?.name} berbicara...`}
                      {state.isLoading && !isSpeaking && 'Penguji berpikir...'}
                      {isListening && 'Mendengarkan, bicara sekarang...'}
                      {isTranscribing && 'Mentranskrip jawaban...'}
                      {isPaused && !isListening && 'Sesi dijeda'}
                      {!isSpeaking && !state.isLoading && !isListening && !isTranscribing && !isPaused && phase === 'presentasi' && 'Jelaskan slide ini dengan mic atau teks, geser slide dari laptopmu.'}
                    </p>

                  </div>
                    )}
                  />

                  {/* Kartu pertanyaan overlay */}
                  <div className="relative z-30 mx-3 mb-[88px] mt-2 sm:absolute sm:bottom-[148px] sm:left-4 sm:right-auto sm:mx-0 sm:mb-0 sm:mt-0 sm:max-w-md">
                    <div className="rounded-[10px] bg-white p-3 shadow-lg sm:p-4">
                      <p className="text-xs font-medium text-muted">
                        {assistantMessages.length > 0
                          ? `Pertanyaan ${assistantMessages.length}`
                          : state.error
                            ? 'Pertanyaan gagal dimuat'
                            : 'Menunggu pertanyaan pertama'}
                      </p>
                      <p className={`mt-1 text-sm font-medium leading-snug text-ink sm:text-base ${questionExpanded ? '' : 'line-clamp-3 sm:line-clamp-none'}`}>
                        {currentQuestion ||
                          (state.error
                            ? 'Pertanyaan gagal dimuat. Lihat pesan error di bawah panggung, lalu coba lagi.'
                            : 'Penguji sedang menyiapkan pertanyaan pembuka.')}
                      </p>
                      {currentQuestion && currentQuestion.length > 160 && (
                        <button
                          onClick={() => setQuestionExpanded((v) => !v)}
                          className="mt-1 inline-flex min-h-[44px] items-center text-sm font-medium text-primary sm:hidden"
                          aria-expanded={questionExpanded}
                        >
                          {questionExpanded ? 'Ringkas teks' : 'Baca selengkapnya'}
                        </button>
                      )}
                      {currentQuestion && voiceSupport.tts && (
                        <button
                          onClick={() => (isSpeaking ? (stopAudio(), setIsSpeaking(false)) : speak(currentQuestion, true))}
                          className="mt-3 inline-flex min-h-[44px] items-center gap-2 rounded-lg bg-primary px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-primary-hover"
                        >
                          <Icon name={isSpeaking ? 'stop' : 'play'} className="h-4 w-4" />
                          {isSpeaking ? 'Berhenti dengarkan' : 'Dengarkan pertanyaan'}
                        </button>
                      )}
                      {currentQuestion && !voiceSupport.tts && (
                        <p className="mt-3 text-sm text-secondary">
                          Browser ini tidak mendukung suara penguji. Baca pertanyaan di atas, atau buka di Chrome.
                        </p>
                      )}
                    </div>
                  </div>

                  {/* Tile peserta */}
                  <div
                    className={`absolute bottom-[250px] right-3 z-30 hidden w-[132px] rounded-[10px] bg-[#1B1E24] p-3 text-center sm:right-4 md:block ${
                      isListening ? 'ring-2 ring-success' : 'ring-1 ring-white/15'
                    }`}
                  >
                    <span className="mx-auto inline-flex h-10 w-10 items-center justify-center rounded-full sm:h-11 sm:w-11 bg-primary text-sm font-semibold text-white">
                      A
                    </span>
                    <p className="mt-1.5 truncate text-xs font-medium text-white">Kamu</p>
                    <p className={`text-[11px] font-medium ${isListening ? 'text-success' : 'text-white/50'}`}>
                      {isTranscribing ? 'Mentranskrip jawaban' : isListening ? 'Mendengarkan, bicara sekarang' : autoVoice ? 'Mic otomatis' : 'Mic manual'}
                    </p>
                    <p className="flex items-center justify-center gap-1 text-[11px] text-white/60">
                      <Icon name={isListening ? 'mic' : 'mic-off'} className="h-3 w-3" />
                      <span className="font-mono tabular-nums">{formatTime(answerTime)}</span>
                    </p>
                    <div className="mt-1.5 flex h-5 items-center justify-center gap-[3px]" aria-hidden="true">
                      {[0.5, 0.8, 1, 0.65, 0.9, 0.45, 0.75, 1, 0.55, 0.85].map((factor, i) => (
                        <span
                          key={i}
                          className={`${isListening ? 'bg-success' : 'bg-white/25'} w-[3px] rounded transition-[height] duration-100`}
                          style={{
                            height: isListening
                              ? Math.max(3, Math.round(3 + micLevel * 17 * factor))
                              : 4,
                          }}
                        />
                      ))}
                    </div>
                  </div>

                  {/* Bar kontrol ala Zoom */}
                  <div className="absolute inset-x-0 bottom-0 flex items-end justify-center gap-0.5 bg-[#17191F] px-2 py-2 sm:gap-2">
                    {controlButton(
                      isListening ? 'Berhenti' : micStarting ? 'Menyiapkan' : 'Mic',
                      <Icon name={isListening ? 'stop' : 'mic'} className="h-5 w-5" />,
                      isListening || micStarting ? handleStopListening : handleStartListening,
                      { active: !isListening, danger: isListening, disabled: state.isLoading || isPaused }
                    )}
                    {controlButton(
                      isMuted ? 'Suara mati' : 'Mute',
                      <Icon name={isMuted ? 'mic-off' : 'mic'} className="h-5 w-5" />,
                      handleToggleMute,
                      { pressed: isMuted, active: isMuted }
                    )}
                    {controlButton(
                      isPaused ? 'Lanjut' : 'Jeda',
                      <Icon name={isPaused ? 'play' : 'pause'} className="h-5 w-5" />,
                      () => {
                        if (!isPaused) {
                          stopAudio();
                          setIsSpeaking(false);
                          if (isListening) handleStopListening();
                          pausedRef.current = true;
                          setIsPaused(true);
                        } else {
                          pausedRef.current = false;
                          setIsPaused(false);
                          if (currentQuestion && !state.isLoading) maybeAutoListen();
                        }
                      },
                      { pressed: isPaused, active: isPaused }
                    )}
                    {controlButton(
                      'Ulangi',
                      <Icon name="refresh" className="h-5 w-5" />,
                      () => currentQuestion && speak(currentQuestion, true),
                      { disabled: !currentQuestion }
                    )}
                    {controlButton(
                      'Penjelasan',
                      <Icon name="message" className="h-5 w-5" />,
                      () => handleSendMessage('Mohon jelaskan maksud pertanyaan terakhir dengan lebih sederhana.'),
                      { disabled: state.isLoading || !currentQuestion }
                    )}
                    {controlButton(
                      'Otomatis',
                      <Icon name="video" className="h-5 w-5" />,
                      toggleAutoVoice,
                      { pressed: autoVoice, active: autoVoice }
                    )}
                    {controlButton(
                      'Akhiri Sesi',
                      <Icon name="stop" className="h-4 w-4" />,
                      handleEndSession,
                      { danger: true, disabled: state.isLoading }
                    )}
                  </div>
                </div>
              </div>

              {skipWarning && (
                <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/55 p-3 sm:items-center" role="dialog" aria-modal="true" aria-label="Slide belum dijelaskan">
                  <div className="w-full max-w-md rounded-[10px] bg-white p-5 shadow-lg">
                    <h3 className="text-lg font-bold text-ink">{skipWarning.length} dari {slides.length} slide belum dijelaskan</h3>
                    <p className="mt-2 text-sm leading-relaxed text-secondary">
                      Slide {skipWarning.map((i) => i + 1).join(', ')} dilewati atau penjelasannya terlalu pendek.
                      Penguji akan tahu dan bisa bertanya isi slide itu.
                    </p>
                    <div className="mt-5 flex flex-col gap-2 sm:flex-row">
                      <button
                        onClick={() => { setSlideIndex(skipWarning[0]); setSkipWarning(null); }}
                        className="inline-flex min-h-[48px] flex-1 items-center justify-center rounded-lg bg-primary px-4 py-3 font-medium text-white hover:bg-primary-hover"
                      >
                        Lanjut menjelaskan
                      </button>
                      <button
                        onClick={() => {
                          setSkipWarning(null);
                          setPhase('tanyajawab');
                          void handleSendMessage(buildPresentationSummary(slides, explanationsRef.current));
                        }}
                        className="inline-flex min-h-[48px] flex-1 items-center justify-center rounded-lg border border-line px-4 py-3 font-medium text-ink"
                      >
                        Tetap tanya jawab
                      </button>
                    </div>
                  </div>
                </div>
              )}

              {/* Jawaban teks dan status di bawah panggung */}
              <div className="mt-3 rounded-[10px] border border-line bg-surface p-4 shadow-subtle">
                <p className="text-xs text-secondary" aria-live="polite">
                  {micStarting
                    ? 'Menyiapkan mikrofon, izinkan bila browser bertanya...'
                    : isTranscribing
                      ? 'Mentranskrip jawaban...'
                      : isListening
                      ? autoVoice
                        ? 'Mendengarkan, bicara sekarang. Berhenti bicara sebentar, jawaban terkirim sendiri.'
                        : 'Sedang mendengarkan, jawabanmu tampil di kotak bawah. Tekan Berhenti bila selesai.'
                      : voiceInputSupported
                        ? autoVoice
                          ? `Mode otomatis menyala. Mic menyala sendiri setelah penguji selesai bicara. Waktu jawaban ${formatTime(answerTime)}.`
                          : `Tekan Mic untuk menjawab dengan suara. Waktu jawaban ${formatTime(answerTime)}.`
                        : 'Browser ini tidak mendukung input suara. Jawab dengan teks, atau buka di Chrome.'}
                </p>
                {autoCountdownMs !== null && (
                  <div className="mt-3 flex flex-wrap items-center gap-3 rounded-lg border border-primary/40 bg-[#EAF2EC] p-3" role="status">
                    <p className="text-sm font-medium text-ink">
                      Mengirim jawaban dalam {(autoCountdownMs / 1000).toFixed(1).replace('.', ',')} detik.
                      Lanjut bicara untuk menambah.
                    </p>
                    <span className="h-1.5 min-w-[80px] flex-1 overflow-hidden rounded bg-primary/20" aria-hidden="true">
                      <span
                        className="block h-full bg-primary transition-[width] duration-200"
                        style={{ width: `${Math.round((autoCountdownMs / SILENCE_MS) * 100)}%` }}
                      />
                    </span>
                    <button
                      onClick={() => {
                        autoSendRef.current = cancelAutoSend(autoSendRef.current);
                        setAutoCountdownMs(null);
                      }}
                      className="inline-flex min-h-[44px] items-center rounded-lg border border-line bg-surface px-4 py-2 text-sm font-medium text-ink hover:border-primary"
                    >
                      Batal kirim
                    </button>
                  </div>
                )}
                {voiceError && (
                  <p className="mt-3 rounded-lg border border-danger/40 bg-[#FDECEC] p-3 text-sm text-danger" role="alert">
                    {voiceError}
                  </p>
                )}
                {state.error && (
                  <p className="mt-3 rounded-lg border border-danger/40 bg-[#FDECEC] p-3 text-sm text-danger" role="alert">
                    {state.error}
                  </p>
                )}
                <div className="mt-3 flex gap-2">
                  <input
                    type="text"
                    value={inputMessage}
                    onChange={(e) => {
                      // Mengetik membatalkan auto-kirim dan mematikan mic,
                      // agar hasil suara tidak menimpa ketikan.
                      if (isListening || micStarting) stopAutoListening();
                      autoSendRef.current = cancelAutoSend(autoSendRef.current);
                      setAutoCountdownMs(null);
                      setInputMessage(e.target.value);
                    }}
                    onKeyDown={(e) => e.key === 'Enter' && !e.shiftKey && handleSendMessage()}
                    placeholder={phase === 'presentasi' ? 'Ketik penjelasan slide ini...' : 'Atau ketik jawaban Anda...'}
                    aria-label="Jawaban teks"
                    disabled={state.isLoading || isPaused}
                    className="min-h-[48px] min-w-0 flex-1 rounded-lg border border-line px-4 py-3 focus:border-primary focus:outline-none disabled:opacity-60"
                  />
                  <button
                    onClick={() => handleSendMessage()}
                    disabled={state.isLoading || !inputMessage.trim() || isPaused}
                    className="inline-flex min-h-[48px] shrink-0 items-center gap-2 rounded-lg bg-ink px-5 py-3 font-medium text-white transition-opacity hover:opacity-90 disabled:opacity-50"
                  >
                    <Icon name="send" className="h-4 w-4" />
                    Kirim
                  </button>
                </div>
              </div>

              {/* Topik dan fokus */}
              <div className="mt-4 grid gap-px overflow-hidden rounded-[10px] border border-line bg-line sm:grid-cols-2">
                <div className="flex gap-3 bg-surface p-5">
                  <span className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-[#EAF2EC] text-primary">
                    <Icon name="book" className="h-5 w-5" />
                  </span>
                  <div className="min-w-0">
                    <p className="text-xs text-muted">Topik Saat Ini</p>
                    <p className="mt-0.5 font-semibold">{fieldOfStudy || personaField || 'Penelitianmu'}</p>
                    <p className="mt-0.5 line-clamp-2 text-sm text-secondary">{thesisTitle}</p>
                  </div>
                </div>
                <div className="flex gap-3 bg-surface p-5">
                  <span className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-[#EAF2EC] text-primary">
                    <Icon name="clock" className="h-5 w-5" />
                  </span>
                  <div>
                    <p className="text-xs text-muted">Fokus Penguji</p>
                    <p className="mt-0.5 text-sm leading-relaxed text-secondary">
                      {personaTraits.join('. ') || 'Pertanyaan mengikuti isi penelitianmu.'}
                    </p>
                  </div>
                </div>
              </div>
            </section>

            {/* Panel samping: transkrip, catatan, progres */}
            <aside className="space-y-4">
              <div className="rounded-[10px] border border-line bg-surface shadow-subtle">
                <div className="flex border-b border-line" role="tablist" aria-label="Transkrip dan catatan">
                  {(
                    [
                      { id: 'transkrip', label: 'Transkrip' },
                      { id: 'catatan', label: 'Catatan Saya' },
                    ] as const
                  ).map((tab) => (
                    <button
                      key={tab.id}
                      role="tab"
                      aria-selected={rightTab === tab.id}
                      onClick={() => setRightTab(tab.id)}
                      className={`min-h-[48px] flex-1 px-4 py-3 text-sm transition-colors ${
                        rightTab === tab.id
                          ? 'border-b-2 border-primary font-semibold text-ink'
                          : 'text-secondary hover:text-ink'
                      }`}
                    >
                      {tab.label}
                    </button>
                  ))}
                </div>
                {rightTab === 'transkrip' ? (
                  <div className="max-h-[420px] space-y-4 overflow-y-auto p-4">
                    {state.messages.length === 0 ? (
                      <p className="py-4 text-center text-sm text-muted">Belum ada percakapan.</p>
                    ) : (
                      state.messages.map((msg, i) => {
                        // The first user message is the generated opening prompt, not an answer.
                        if (msg.role === 'user' && i === 0) return null;
                        const isAssistant = msg.role === 'assistant';
                        return (
                          <div key={msg.id} className="flex gap-3">
                            {isAssistant ? (
                              <PersonaAvatar personaId={persona?.id} name={persona?.name || '?'} size="sm" />
                            ) : (
                              <span className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-primary text-xs font-semibold text-white">
                                A
                              </span>
                            )}
                            <div className="min-w-0">
                              <p className="text-sm">
                                <span className="font-semibold">{isAssistant ? persona?.name : 'Anda'}</span>{' '}
                                <span className="text-xs tabular-nums text-muted">
                                  {new Date(msg.timestamp).toLocaleTimeString('id-ID', {
                                    hour: '2-digit',
                                    minute: '2-digit',
                                  })}
                                </span>
                              </p>
                              <p className="mt-0.5 text-sm leading-relaxed text-secondary">{msg.content}</p>
                            </div>
                          </div>
                        );
                      })
                    )}
                    {isListening && (
                      <p className="pl-12 text-sm italic text-muted">
                        {transcript || '...'}
                        <span className="block not-italic">(Sedang menjawab)</span>
                      </p>
                    )}
                    <div ref={messagesEndRef} />
                  </div>
                ) : (
                  <div className="p-4">
                    <label htmlFor="session-notes" className="sr-only">Catatan saya</label>
                    <textarea
                      id="session-notes"
                      value={notes}
                      onChange={(e) => setNotes(e.target.value)}
                      rows={8}
                      placeholder="Tulis catatan selama sesi. Catatan hanya ada di halaman ini."
                      className="w-full resize-none rounded-lg border border-line px-3 py-2.5 text-sm focus:border-primary focus:outline-none"
                    />
                  </div>
                )}
              </div>

              <div className="rounded-[10px] border border-line bg-surface p-5 shadow-subtle">
                <h2 className="flex items-center gap-2 font-semibold">
                  <span className="inline-flex h-8 w-8 items-center justify-center rounded-full bg-[#EAF2EC] text-primary">
                    <Icon name="chart" className="h-4 w-4" />
                  </span>
                  Progres Sesi
                </h2>
                <dl className="mt-4 space-y-3 text-sm">
                  <div className="flex items-center justify-between">
                    <dt className="text-secondary">Pertanyaan penguji</dt>
                    <dd className="font-semibold tabular-nums">{assistantMessages.length}</dd>
                  </div>
                  <div className="flex items-center justify-between">
                    <dt className="text-secondary">Jawaban terkirim</dt>
                    <dd className="font-semibold tabular-nums">{userAnswers}</dd>
                  </div>
                  <div className="flex items-center justify-between">
                    <dt className="text-secondary">Durasi sesi</dt>
                    <dd className="font-semibold tabular-nums">{formatTime(sessionTime)}</dd>
                  </div>
                </dl>
                <p className="mt-4 border-t border-line pt-3 text-xs leading-relaxed text-muted">
                  Evaluasi dan skor dibuat setelah sesi berakhir. Skor AI adalah bahan latihan,
                  bukan jaminan hasil sidang sebenarnya.
                </p>
              </div>

              <div className="rounded-[10px] border border-line bg-surface p-5 shadow-subtle">
                <h2 className="text-base font-semibold">Daftar Penguji</h2>
                <div className="mt-3 space-y-2">
                  {panelExaminers.map((p, i) => (
                    <div
                      key={p.id}
                      className={`flex items-center gap-3 rounded-[10px] border bg-surface p-3 ${
                        p.id === persona?.id ? 'border-primary bg-[#EAF2EC]' : 'border-line'
                      }`}
                    >
                      <PersonaAvatar personaId={p.id} name={p.name} tone={i} />
                      <div className="min-w-0">
                        <p className="truncate text-sm font-semibold">{p.name}</p>
                        <p className="truncate text-xs text-secondary">{p.description.split('•')[0]}</p>
                      </div>
                      {p.id === persona?.id && (
                        <span className="ml-auto shrink-0 rounded-full bg-[#E9F6F0] px-2 py-0.5 text-[11px] font-medium text-success">
                          Menguji
                        </span>
                      )}
                    </div>
                  ))}
                </div>
              </div>
            </aside>
          </div>
        </main>
      </div>
    );
  }

  // Step 4: Feedback
  const getScoreColor = (score: number) => {
    if (score >= 85) return 'text-success';
    if (score >= 70) return 'text-primary';
    if (score >= 55) return 'text-warning';
    return 'text-danger';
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
    <div className="min-h-screen bg-paper text-ink">
      <SiteHeader active="Simulasi" />
      <main className="mx-auto max-w-[1100px] px-4 py-10 sm:px-6 lg:px-10">
        <p className="text-xs font-semibold uppercase tracking-[0.18em] text-secondary">Simulasi Selesai</p>
        <h1 className="mt-2 text-3xl font-bold tracking-tight sm:text-4xl">Hasil Simulasi Sidang</h1>
        <p className="mt-2 text-secondary">Berikut hasil evaluasi performa sidang kamu.</p>

        {evaluationFailed ? (
          <div className="mt-8 rounded-[10px] border border-danger/40 bg-surface p-6 shadow-subtle" role="alert">
            <h2 className="text-lg font-semibold text-danger">Evaluasi gagal dibuat</h2>
            <p className="mt-2 max-w-2xl text-sm leading-relaxed text-secondary">
              Model AI tidak mengembalikan evaluasi yang bisa dibaca. Skor tidak tersedia untuk
              sesi ini. Kami tidak mengarang angka pengganti. Coba buat evaluasi lagi, atau selesai
              tanpa skor. Transkrip sesi tetap tersimpan di riwayat.
            </p>
            <div className="mt-5 flex flex-wrap gap-3">
              <button
                onClick={handleEndSession}
                disabled={state.isLoading}
                className="inline-flex min-h-[48px] items-center gap-2 rounded-lg bg-primary px-5 py-3 font-medium text-white transition-colors hover:bg-primary-hover disabled:opacity-50"
              >
                <Icon name="refresh" className="h-4 w-4" />
                {state.isLoading ? 'Membuat evaluasi...' : 'Coba Evaluasi Lagi'}
              </button>
              <Link
                href="/history"
                className="inline-flex min-h-[48px] items-center rounded-lg border border-line bg-surface px-5 py-3 font-medium transition-colors hover:border-ink"
              >
                Selesai Tanpa Skor
              </Link>
              <Link
                href="/"
                className="inline-flex min-h-[48px] items-center rounded-lg border border-line bg-surface px-5 py-3 font-medium transition-colors hover:border-ink"
              >
                Kembali ke Beranda
              </Link>
            </div>
          </div>
        ) : (
          <div className="mt-8 grid gap-6 lg:grid-cols-3">
            <div className="lg:col-span-1">
              <div className="rounded-[10px] border border-line bg-surface p-6 text-center shadow-subtle lg:sticky lg:top-24">
                <PersonaAvatar personaId={state.currentPersona?.id} name={state.currentPersona?.name || '?'} size="lg" />
                <p className="mt-3 text-sm text-secondary">{state.currentPersona?.name}</p>

                <div className="relative mx-auto mt-5 h-32 w-32">
                  <svg className="h-full w-full -rotate-90" viewBox="0 0 128 128" aria-hidden="true">
                    <circle cx="64" cy="64" r="56" stroke="#E5E5E3" strokeWidth="8" fill="none" />
                    <circle
                      cx="64" cy="64" r="56"
                      stroke="#1E5B4A"
                      strokeWidth="8"
                      fill="none"
                      strokeLinecap="round"
                      strokeDasharray={`${(feedback?.overallScore || 0) * 3.52} 352`}
                    />
                  </svg>
                  <div className="absolute inset-0 flex flex-col items-center justify-center">
                    <span className={`text-4xl font-bold tabular-nums ${getScoreColor(feedback?.overallScore || 0)}`}>
                      {feedback?.overallScore ?? '-'}
                    </span>
                    <span className="text-xs text-muted">dari 100</span>
                  </div>
                </div>

                <p className="mt-4 inline-block rounded-lg border border-line px-4 py-2 text-lg font-bold">
                  Nilai: {feedback ? getGrade(feedback.overallScore) : '-'}
                </p>

                <dl className="mt-5 space-y-2 border-t border-line pt-4 text-sm">
                  <div className="flex justify-between">
                    <dt className="text-secondary">Durasi</dt>
                    <dd className="font-mono tabular-nums">{formatTime(sessionTime)}</dd>
                  </div>
                  <div className="flex justify-between">
                    <dt className="text-secondary">Pertanyaan</dt>
                    <dd className="tabular-nums">{assistantMessages.length}</dd>
                  </div>
                  <div className="flex justify-between">
                    <dt className="text-secondary">Jawaban</dt>
                    <dd className="tabular-nums">{userAnswers}</dd>
                  </div>
                </dl>
                <p className="mt-4 text-xs leading-relaxed text-muted">
                  Skor ini dibuat AI dari transkrip sesi. Pakai sebagai bahan latihan, bukan
                  jaminan hasil sidang sebenarnya.
                </p>
              </div>
            </div>

            <div className="space-y-6 lg:col-span-2">
              {feedback?.summary && (
                <section className="rounded-[10px] border border-line bg-surface p-6 shadow-subtle">
                  <h2 className="font-semibold">Ringkasan Penilaian</h2>
                  <p className="mt-3 leading-relaxed text-secondary">{feedback.summary}</p>
                </section>
              )}

              {feedback?.strengths && feedback.strengths.length > 0 && (
                <section className="rounded-[10px] border border-line bg-surface p-6 shadow-subtle">
                  <h2 className="font-semibold text-success">Kelebihan</h2>
                  <ul className="mt-3 space-y-2.5">
                    {feedback.strengths.map((s, i) => (
                      <li key={i} className="flex items-start gap-2.5 text-secondary">
                        <Icon name="check" className="mt-0.5 h-4 w-4 shrink-0 text-success" />
                        {s}
                      </li>
                    ))}
                  </ul>
                </section>
              )}

              {feedback?.improvements && feedback.improvements.length > 0 && (
                <section className="rounded-[10px] border border-line bg-surface p-6 shadow-subtle">
                  <h2 className="font-semibold">Saran Perbaikan</h2>
                  <ul className="mt-3 space-y-2.5">
                    {feedback.improvements.map((s, i) => (
                      <li key={i} className="flex items-start gap-2.5 text-secondary">
                        <span className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-warning" aria-hidden="true" />
                        {s}
                      </li>
                    ))}
                  </ul>
                </section>
              )}

              <div className="flex flex-wrap gap-3">
                <Link href="/" className="inline-flex min-h-[48px] flex-1 items-center justify-center rounded-lg border border-line bg-surface px-4 py-3 font-medium transition-colors hover:border-ink">
                  Kembali ke Beranda
                </Link>
                <Link href="/history" className="inline-flex min-h-[48px] flex-1 items-center justify-center rounded-lg border border-line bg-surface px-4 py-3 font-medium transition-colors hover:border-ink">
                  Lihat Riwayat
                </Link>
                <button
                  onClick={() => { setStep('persona'); setSessionTime(0); setAnswerTime(0); setFeedback(null); setEvaluationFailed(false); }}
                  className="inline-flex min-h-[48px] flex-1 items-center justify-center gap-2 rounded-lg bg-primary px-4 py-3 font-medium text-white transition-colors hover:bg-primary-hover"
                >
                  <Icon name="refresh" className="h-4 w-4" />
                  Latihan Lagi
                </button>
              </div>
            </div>
          </div>
        )}
      </main>
      <SiteFooter />
    </div>
  );
}
