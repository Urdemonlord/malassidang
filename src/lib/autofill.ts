/**
 * Field boleh diisi otomatis bila masih kosong, atau isinya persis hasil
 * auto-fill dokumen sebelumnya yang belum diubah manual oleh user.
 * Ketikan manual tidak pernah ditimpa dokumen baru.
 */
export function canAutoFill(current: string, lastAutoFilled: string | undefined): boolean {
  return current === '' || current === lastAutoFilled;
}
