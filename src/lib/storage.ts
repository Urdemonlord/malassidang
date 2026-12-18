import type { AIMode, ExaminerPersona, SimulationSession } from './types';
import { STORAGE_KEYS } from './types';
import { DEFAULT_MODEL_ID } from './config';

/**
 * Safely get a value from localStorage with JSON parsing
 */
export function safeLocalStorageGet<T>(key: string, defaultValue: T): T {
  if (typeof window === 'undefined') return defaultValue;

  try {
    const item = localStorage.getItem(key);
    if (item === null) return defaultValue;
    return JSON.parse(item) as T;
  } catch (error) {
    console.error(`Error reading from localStorage: ${key}`, error);
    return defaultValue;
  }
}

/**
 * Safely set a value in localStorage with JSON serialization
 */
export function safeLocalStorageSet(key: string, value: unknown): boolean {
  if (typeof window === 'undefined') return false;

  try {
    localStorage.setItem(key, JSON.stringify(value));
    return true;
  } catch (error) {
    console.error(`Error writing to localStorage: ${key}`, error);
    return false;
  }
}

// ==================== PERSONA OPERATIONS ====================

/**
 * Get all custom personas from localStorage
 */
export function getPersonas(): ExaminerPersona[] {
  return safeLocalStorageGet<ExaminerPersona[]>(STORAGE_KEYS.PERSONAS, []);
}

/**
 * Save a persona to localStorage
 */
export function savePersona(persona: ExaminerPersona): boolean {
  const personas = getPersonas();
  const existingIndex = personas.findIndex((p) => p.id === persona.id);

  if (existingIndex >= 0) {
    personas[existingIndex] = { ...persona, updatedAt: new Date().toISOString() };
  } else {
    personas.push(persona);
  }

  return safeLocalStorageSet(STORAGE_KEYS.PERSONAS, personas);
}

/**
 * Delete a persona from localStorage
 */
export function deletePersona(id: string): boolean {
  const personas = getPersonas();
  const filtered = personas.filter((p) => p.id !== id);
  return safeLocalStorageSet(STORAGE_KEYS.PERSONAS, filtered);
}

/**
 * Get a persona by ID
 */
export function getPersonaById(id: string): ExaminerPersona | null {
  const personas = getPersonas();
  return personas.find((p) => p.id === id) || null;
}

// ==================== SESSION OPERATIONS ====================

/**
 * Get all sessions from localStorage
 */
export function getSessions(): SimulationSession[] {
  return safeLocalStorageGet<SimulationSession[]>(STORAGE_KEYS.SESSIONS, []);
}

/**
 * Get a session by ID
 */
export function getSession(id: string): SimulationSession | null {
  const sessions = getSessions();
  return sessions.find((s) => s.id === id) || null;
}

/**
 * Save a session to localStorage
 */
export function saveSession(session: SimulationSession): boolean {
  const sessions = getSessions();
  const existingIndex = sessions.findIndex((s) => s.id === session.id);

  if (existingIndex >= 0) {
    sessions[existingIndex] = session;
  } else {
    sessions.push(session);
  }

  return safeLocalStorageSet(STORAGE_KEYS.SESSIONS, sessions);
}

/**
 * Delete a session from localStorage
 */
export function deleteSession(id: string): boolean {
  const sessions = getSessions();
  const filtered = sessions.filter((s) => s.id !== id);
  return safeLocalStorageSet(STORAGE_KEYS.SESSIONS, filtered);
}

/**
 * Get sessions by persona ID
 */
export function getSessionsByPersona(personaId: string): SimulationSession[] {
  const sessions = getSessions();
  return sessions.filter((s) => s.personaId === personaId);
}

// ==================== MODEL SELECTION ====================

/**
 * Get the currently selected model ID
 */
export function getSelectedModel(): string {
  return safeLocalStorageGet<string>(STORAGE_KEYS.SELECTED_MODEL, DEFAULT_MODEL_ID);
}

/**
 * Set the selected model ID
 */
export function setSelectedModel(modelId: string): boolean {
  return safeLocalStorageSet(STORAGE_KEYS.SELECTED_MODEL, modelId);
}

// ==================== AI MODE ====================

/**
 * Get the AI mode. Default is the free Meow Labs engine, no API key needed.
 */
export function getAIMode(): AIMode {
  const mode = safeLocalStorageGet<string>(STORAGE_KEYS.AI_MODE, 'meowlabs');
  return mode === 'byok' ? 'byok' : 'meowlabs';
}

/**
 * Set the AI mode
 */
export function setAIMode(mode: AIMode): boolean {
  return safeLocalStorageSet(STORAGE_KEYS.AI_MODE, mode);
}
