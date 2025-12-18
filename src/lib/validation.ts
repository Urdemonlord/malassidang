import type { ExaminerPersona, ValidationResult, ValidationError } from './types';

/**
 * Validates an examiner persona object for required fields
 * Rejects empty or whitespace-only name and systemPrompt
 */
export function validatePersona(persona: Partial<ExaminerPersona>): ValidationResult {
  const errors: ValidationError[] = [];

  // Validate name - must not be empty or whitespace only
  if (!persona.name || persona.name.trim() === '') {
    errors.push({ field: 'name', message: 'Nama persona wajib diisi' });
  }

  // Validate systemPrompt - must not be empty or whitespace only
  if (!persona.systemPrompt || persona.systemPrompt.trim() === '') {
    errors.push({ field: 'systemPrompt', message: 'Behavior prompt wajib diisi' });
  }

  return {
    isValid: errors.length === 0,
    errors,
  };
}

/**
 * Checks if a string is empty or contains only whitespace
 */
export function isEmptyOrWhitespace(value: string | undefined | null): boolean {
  return !value || value.trim() === '';
}

/**
 * Validates thesis input form
 */
export function validateThesisInput(data: {
  title?: string;
  abstract?: string;
  fieldOfStudy?: string;
}): ValidationResult {
  const errors: ValidationError[] = [];

  if (!data.title || data.title.trim() === '') {
    errors.push({ field: 'title', message: 'Judul skripsi/tesis wajib diisi' });
  }

  if (!data.abstract || data.abstract.trim() === '') {
    errors.push({ field: 'abstract', message: 'Abstrak wajib diisi' });
  }

  if (!data.fieldOfStudy || data.fieldOfStudy.trim() === '') {
    errors.push({ field: 'fieldOfStudy', message: 'Bidang studi wajib dipilih' });
  }

  return {
    isValid: errors.length === 0,
    errors,
  };
}
