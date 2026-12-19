import { describe, expect, it } from 'vitest';
import { clampLook, dragLook, lookHint, viewForLook } from './look';

describe('menoleh POV sesi', () => {
  it('pandangan awal ke dosen, ujung lain ke PPT', () => {
    expect(viewForLook(0)).toBe('dosen');
    expect(viewForLook(0.5)).toBe('bebas');
    expect(viewForLook(1)).toBe('ppt');
    expect(clampLook(-2)).toBe(0);
    expect(clampLook(3)).toBe(1);
  });

  it('seret ke kiri menoleh ke PPT, seret ke kanan kembali ke dosen', () => {
    expect(dragLook(0, -400, 400)).toBe(1);
    expect(dragLook(1, 400, 400)).toBe(0);
    expect(dragLook(0, -90, 400)).toBeCloseTo(0.25);
  });

  it('petunjuk hanya saat belum menghadap sumbernya', () => {
    expect(lookHint(1, true, false)).toBe('dosen');
    expect(lookHint(0, true, false)).toBeNull();
    expect(lookHint(0, false, true)).toBe('ppt');
    expect(lookHint(1, false, true)).toBeNull();
  });
});
