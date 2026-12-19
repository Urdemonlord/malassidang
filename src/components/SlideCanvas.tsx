'use client';

import { useEffect, useRef } from 'react';
import type { SlideRender } from '@/lib/slides';
import { drawPresentationSlide } from '@/lib/slide-render';

export interface SlideCanvasProps {
  label: string;
  title: string;
  bullets: string[];
  /** Render setia-asli dari PPTX, bila slide berasal dari PPT user. */
  render?: SlideRender;
  className?: string;
}

/**
 * Canvas responsif untuk satu slide, gambar yang sama dengan
 * proyektor voxel. Lebar mengikuti wadah, tinggi mengikuti rasio
 * slide asli atau 16:9 untuk format Gladi.
 */
export default function SlideCanvas({ label, title, bullets, render, className }: SlideCanvasProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const aspect = render ? render.heightEmu / render.widthEmu : 9 / 16;
  const width = 1600;
  const height = Math.max(1, Math.round(width * aspect));

  useEffect(() => {
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext('2d');
    if (!canvas || !ctx) return;
    let active = true;
    const draw = () => {
      drawPresentationSlide(ctx, canvas.width, canvas.height, { label, title, bullets, render }, () => {
        // Gambar tertanam selesai dimuat, gambar ulang sekali.
        if (active) draw();
      });
    };
    draw();
    return () => {
      active = false;
    };
  }, [label, title, bullets, render]);

  return (
    <canvas
      ref={canvasRef}
      width={width}
      height={height}
      className={className}
      style={{ width: '100%', height: 'auto', display: 'block' }}
      role="img"
      aria-label={title}
    />
  );
}
