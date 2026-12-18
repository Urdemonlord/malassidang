import type { ExaminerPersona, PersonaGender } from './types';

/**
 * Gender suara persona. Persona bawaan dan custom baru membawa field
 * gender eksplisit. Persona custom lama di localStorage belum punya,
 * jadi ditebak dari sapaan dan nama yang dikenal. Tebakan hanya
 * untuk data lama, form custom sekarang mewajibkan pilihan.
 */
const FEMALE_HINTS = [
  'bu ', 'ibu', 'sari', 'dewi', 'ratna', 'kusuma', 'maya', 'indira',
  'putri', 'ayu', 'rina', 'sinta', 'diah', 'fitri', 'nur', 'wati',
];
const MALE_HINTS = [
  'pak ', 'bapak', 'hardono', 'wijaya', 'ahmad', 'faisal', 'budi',
  'agus', 'joko', 'andi', 'rizki', 'dedi', 'hendra', 'bambang',
];

export function resolvePersonaGender(
  persona: Pick<ExaminerPersona, 'name' | 'gender'> | null | undefined
): PersonaGender {
  if (persona?.gender === 'male' || persona?.gender === 'female') return persona.gender;
  const name = ` ${(persona?.name || '').toLowerCase()} `;
  if (FEMALE_HINTS.some((hint) => name.includes(hint))) return 'female';
  if (MALE_HINTS.some((hint) => name.includes(hint))) return 'male';
  // Tanpa petunjuk, suara perempuan adalah bawaan mesin lama.
  return 'female';
}
