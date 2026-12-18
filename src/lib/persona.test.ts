import { describe, expect, it } from 'vitest';
import { DEFAULT_PERSONAS } from './config';
import { resolvePersonaGender } from './persona';

describe('gender persona penguji', () => {
  it('persona bawaan laki-laki dan perempuan sesuai nama', () => {
    const byId = Object.fromEntries(DEFAULT_PERSONAS.map((p) => [p.id, p.gender]));
    expect(byId).toEqual({
      'prof-hardono': 'male',
      'bu-sari': 'female',
      'pak-wijaya': 'male',
      'bu-ratna': 'female',
      'pak-ahmad': 'male',
      'bu-maya': 'female',
    });
    for (const persona of DEFAULT_PERSONAS) {
      expect(resolvePersonaGender(persona)).toBe(persona.gender);
    }
  });

  it('field gender eksplisit menang atas tebakan nama', () => {
    expect(resolvePersonaGender({ name: 'Dr. Sari Dewi', gender: 'male' })).toBe('male');
    expect(resolvePersonaGender({ name: 'Pak Budi', gender: 'female' })).toBe('female');
  });

  it('persona custom lama tanpa gender ditebak dari sapaan', () => {
    expect(resolvePersonaGender({ name: 'Bu Ratna' })).toBe('female');
    expect(resolvePersonaGender({ name: 'Pak Wijaya' })).toBe('male');
    expect(resolvePersonaGender({ name: 'Penguji Misterius' })).toBe('female');
    expect(resolvePersonaGender(null)).toBe('female');
  });
});
