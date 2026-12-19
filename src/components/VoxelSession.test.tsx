// @vitest-environment jsdom
import { render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import VoxelSession from './VoxelSession';

describe('VoxelSession fallback', () => {
  it('desktop: judul dan progres slide tetap tampil di kontrol fallback', () => {
    // Reduced motion memaksa fallback CSS, jalur yang sama dengan
    // WebGL gagal.
    vi.stubGlobal(
      'matchMedia',
      vi.fn(() => ({ matches: true, addEventListener: vi.fn(), removeEventListener: vi.fn() }))
    );
    try {
      const { container } = render(
        <VoxelSession
          examiners={[{ id: 'prof-hardono', name: 'Prof. Hardono' }]}
          mainIndex={0}
          slide={{ label: 'Slide 1 dari 2', title: 'Judul Slide', bullets: [] }}
          speaking={false}
          listening={false}
          fallback={<div>Ruang CSS</div>}
          controls={
            <div>
              <div className="laptop-slide">
                <p>Judul Slide</p>
                <p>Dijelaskan 1 dari 2 slide</p>
              </div>
              <button type="button">Berikut</button>
            </div>
          }
        />
      );
      expect(screen.getByText('Ruang CSS')).toBeTruthy();
      // Info laptop-slide disembunyikan di mobile saja. Di desktop
      // fallback, judul dan progres harus kembali tampil.
      const controlsWrapper = container.querySelector('.laptop-slide')?.closest('div[class*="sm:absolute"]');
      expect(controlsWrapper?.className).toContain('[&_.laptop-slide]:hidden');
      expect(controlsWrapper?.className).toContain('sm:[&_.laptop-slide]:block');
    } finally {
      vi.unstubAllGlobals();
    }
  });
});
