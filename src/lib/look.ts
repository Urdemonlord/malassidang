/**
 * Logika menoleh POV sesi: 0 menghadap dosen di kiri, 1 menghadap
 * layar PPT di kanan. Keduanya tidak terlihat bersamaan, kepala
 * harus menoleh seperti sidang sungguhan.
 */
export type LookView = 'dosen' | 'bebas' | 'ppt';

export function clampLook(value: number): number {
  if (!Number.isFinite(value)) return 0;
  return Math.min(1, Math.max(0, value));
}

export function viewForLook(value: number): LookView {
  const look = clampLook(value);
  if (look < 0.35) return 'dosen';
  if (look > 0.65) return 'ppt';
  return 'bebas';
}

/** Seret horizontal: geser ke kiri menoleh ke PPT, ke kanan ke dosen. */
export function dragLook(start: number, deltaX: number, width: number): number {
  if (width <= 0) return clampLook(start);
  return clampLook(start - deltaX / Math.max(240, width * 0.9));
}

/** Petunjuk menoleh yang layak tampil, atau null bila sudah menghadap. */
export function lookHint(
  look: number,
  speaking: boolean,
  slideChanged: boolean
): 'dosen' | 'ppt' | null {
  if (speaking && clampLook(look) > 0.35) return 'dosen';
  if (slideChanged && clampLook(look) < 0.65) return 'ppt';
  return null;
}
