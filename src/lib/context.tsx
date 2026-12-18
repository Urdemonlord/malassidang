'use client';

import React, { createContext, useContext, useReducer, useEffect, useCallback, useState } from 'react';
import type { AIMode, AIModel, ExaminerPersona, Message, SimulationSession, SessionFeedback } from './types';
import { DEFAULT_PERSONAS, AVAILABLE_MODELS, DEFAULT_MODEL_ID } from './config';
import * as storage from './storage';

// ==================== STATE ====================
interface AppState {
  // Personas
  personas: ExaminerPersona[];
  currentPersona: ExaminerPersona | null;

  // Session
  currentSession: SimulationSession | null;
  messages: Message[];

  // Settings
  selectedModel: string;
  mode: AIMode;

  // UI State
  isLoading: boolean;
  error: string | null;

  // Voice
  isListening: boolean;
  isSpeaking: boolean;
}

// ==================== ACTIONS ====================
type AppAction =
  | { type: 'SET_PERSONAS'; payload: ExaminerPersona[] }
  | { type: 'SELECT_PERSONA'; payload: ExaminerPersona }
  | { type: 'CLEAR_PERSONA' }
  | { type: 'SET_SESSION'; payload: SimulationSession }
  | { type: 'CLEAR_SESSION' }
  | { type: 'SET_MESSAGES'; payload: Message[] }
  | { type: 'ADD_MESSAGE'; payload: Message }
  | { type: 'SELECT_MODEL'; payload: string }
  | { type: 'SET_MODE'; payload: AIMode }
  | { type: 'SET_LOADING'; payload: boolean }
  | { type: 'SET_ERROR'; payload: string | null }
  | { type: 'SET_LISTENING'; payload: boolean }
  | { type: 'SET_SPEAKING'; payload: boolean }
  | { type: 'SET_FEEDBACK'; payload: SessionFeedback };

// ==================== INITIAL STATE ====================
const initialState: AppState = {
  personas: [],
  currentPersona: null,
  currentSession: null,
  messages: [],
  selectedModel: DEFAULT_MODEL_ID,
  mode: 'meowlabs',
  isLoading: false,
  error: null,
  isListening: false,
  isSpeaking: false,
};

// ==================== REDUCER ====================
function appReducer(state: AppState, action: AppAction): AppState {
  switch (action.type) {
    case 'SET_PERSONAS':
      return { ...state, personas: action.payload };
    case 'SELECT_PERSONA':
      return { ...state, currentPersona: action.payload, messages: [], error: null };
    case 'CLEAR_PERSONA':
      return { ...state, currentPersona: null, messages: [], currentSession: null };
    case 'SET_SESSION':
      return { ...state, currentSession: action.payload, messages: action.payload.messages };
    case 'CLEAR_SESSION':
      return { ...state, currentSession: null, messages: [] };
    case 'SET_MESSAGES':
      return { ...state, messages: action.payload };
    case 'ADD_MESSAGE':
      return { ...state, messages: [...state.messages, action.payload] };
    case 'SELECT_MODEL':
      return { ...state, selectedModel: action.payload };
    case 'SET_MODE':
      return { ...state, mode: action.payload };
    case 'SET_LOADING':
      return { ...state, isLoading: action.payload };
    case 'SET_ERROR':
      return { ...state, error: action.payload };
    case 'SET_LISTENING':
      return { ...state, isListening: action.payload };
    case 'SET_SPEAKING':
      return { ...state, isSpeaking: action.payload };
    case 'SET_FEEDBACK':
      if (!state.currentSession) return state;
      return {
        ...state,
        currentSession: { ...state.currentSession, feedback: action.payload },
      };
    default:
      return state;
  }
}

// ==================== CONTEXT ====================
interface AppContextValue {
  state: AppState;
  // Persona actions
  selectPersona: (persona: ExaminerPersona) => void;
  clearPersona: () => void;
  saveCustomPersona: (persona: ExaminerPersona) => void;
  deleteCustomPersona: (id: string) => void;
  // Session actions
  startSession: (session: SimulationSession) => void;
  endSession: (feedback?: SessionFeedback) => void;
  clearSession: () => void;
  // Message actions
  addMessage: (message: Message) => void;
  // Model actions
  selectModel: (modelId: string) => void;
  setMode: (mode: AIMode) => void;
  // UI actions
  setLoading: (loading: boolean) => void;
  setError: (error: string | null) => void;
  setListening: (listening: boolean) => void;
  setSpeaking: (speaking: boolean) => void;
  // Data
  availableModels: AIModel[];
}

const AppContext = createContext<AppContextValue | null>(null);

// ==================== PROVIDER ====================
export function AppProvider({ children }: { children: React.ReactNode }) {
  const [state, dispatch] = useReducer(appReducer, initialState);
  const [availableModels, setAvailableModels] = useState<AIModel[]>(AVAILABLE_MODELS);

  // Load initial data
  useEffect(() => {
    const customPersonas = storage.getPersonas();
    const allPersonas = [...DEFAULT_PERSONAS, ...customPersonas];
    dispatch({ type: 'SET_PERSONAS', payload: allPersonas });

    const savedModel = storage.getSelectedModel();
    dispatch({ type: 'SELECT_MODEL', payload: savedModel });
    dispatch({ type: 'SET_MODE', payload: storage.getAIMode() });

    // Refresh the free model list from the live OpenRouter catalogue.
    // Free models rotate often. A static list rots. On failure the
    // static fallback in config.ts stays in place.
    let cancelled = false;
    fetch('https://openrouter.ai/api/v1/models')
      .then((res) => (res.ok ? res.json() : Promise.reject(new Error(String(res.status)))))
      .then((data: { data?: Array<{ id: string; name?: string; context_length?: number }> }) => {
        if (cancelled || !Array.isArray(data.data)) return;
        const freeModels: AIModel[] = data.data
          .filter((m) => m.id.endsWith(':free'))
          .map((m) => ({
            id: m.id,
            name: m.name || m.id,
            description: 'Model gratis dari OpenRouter',
            provider: m.id.split('/')[0],
            contextLength: m.context_length || 0,
            isFree: true,
          }));
        if (freeModels.length === 0) return;
        const paidModels = AVAILABLE_MODELS.filter((m) => !m.isFree);
        const liveModels = [...freeModels, ...paidModels];
        setAvailableModels(liveModels);
        if (!liveModels.some((m) => m.id === savedModel)) {
          const fallback = liveModels.some((m) => m.id === DEFAULT_MODEL_ID)
            ? DEFAULT_MODEL_ID
            : freeModels[0].id;
          dispatch({ type: 'SELECT_MODEL', payload: fallback });
          storage.setSelectedModel(fallback);
        }
      })
      .catch(() => {
        // Keep the static fallback list.
      });
    return () => {
      cancelled = true;
    };
  }, []);

  // ==================== PERSONA ACTIONS ====================
  const selectPersona = useCallback((persona: ExaminerPersona) => {
    dispatch({ type: 'SELECT_PERSONA', payload: persona });
  }, []);

  const clearPersona = useCallback(() => {
    dispatch({ type: 'CLEAR_PERSONA' });
  }, []);

  const saveCustomPersona = useCallback((persona: ExaminerPersona) => {
    storage.savePersona(persona);
    const customPersonas = storage.getPersonas();
    const allPersonas = [...DEFAULT_PERSONAS, ...customPersonas];
    dispatch({ type: 'SET_PERSONAS', payload: allPersonas });
  }, []);

  const deleteCustomPersona = useCallback((id: string) => {
    storage.deletePersona(id);
    const customPersonas = storage.getPersonas();
    const allPersonas = [...DEFAULT_PERSONAS, ...customPersonas];
    dispatch({ type: 'SET_PERSONAS', payload: allPersonas });
  }, []);

  // ==================== SESSION ACTIONS ====================
  const startSession = useCallback((session: SimulationSession) => {
    dispatch({ type: 'SET_SESSION', payload: session });
  }, []);

  const endSession = useCallback(
    (feedback?: SessionFeedback) => {
      if (state.currentSession) {
        const completedSession: SimulationSession = {
          ...state.currentSession,
          messages: state.messages,
          completedAt: new Date().toISOString(),
          feedback,
        };
        storage.saveSession(completedSession);
        if (feedback) {
          dispatch({ type: 'SET_FEEDBACK', payload: feedback });
        }
      }
    },
    [state.currentSession, state.messages]
  );

  const clearSession = useCallback(() => {
    dispatch({ type: 'CLEAR_SESSION' });
  }, []);

  // ==================== MESSAGE ACTIONS ====================
  const addMessage = useCallback((message: Message) => {
    dispatch({ type: 'ADD_MESSAGE', payload: message });
  }, []);

  // ==================== MODEL ACTIONS ====================
  const selectModel = useCallback((modelId: string) => {
    dispatch({ type: 'SELECT_MODEL', payload: modelId });
    storage.setSelectedModel(modelId);
  }, []);

  const setMode = useCallback((mode: AIMode) => {
    dispatch({ type: 'SET_MODE', payload: mode });
    storage.setAIMode(mode);
  }, []);

  // ==================== UI ACTIONS ====================
  const setLoading = useCallback((loading: boolean) => {
    dispatch({ type: 'SET_LOADING', payload: loading });
  }, []);

  const setError = useCallback((error: string | null) => {
    dispatch({ type: 'SET_ERROR', payload: error });
  }, []);

  const setListening = useCallback((listening: boolean) => {
    dispatch({ type: 'SET_LISTENING', payload: listening });
  }, []);

  const setSpeaking = useCallback((speaking: boolean) => {
    dispatch({ type: 'SET_SPEAKING', payload: speaking });
  }, []);

  // ==================== CONTEXT VALUE ====================
  const value: AppContextValue = {
    state,
    selectPersona,
    clearPersona,
    saveCustomPersona,
    deleteCustomPersona,
    startSession,
    endSession,
    clearSession,
    addMessage,
    selectModel,
    setMode,
    setLoading,
    setError,
    setListening,
    setSpeaking,
    availableModels,
  };

  return <AppContext.Provider value={value}>{children}</AppContext.Provider>;
}

// ==================== HOOK ====================
export function useApp() {
  const context = useContext(AppContext);
  if (!context) {
    throw new Error('useApp must be used within an AppProvider');
  }
  return context;
}
