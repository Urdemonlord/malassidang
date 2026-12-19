'use client';

import { useEffect, useRef, useState } from 'react';
import type { VoxelSessionScene, VoxelSessionSlide } from './voxel-session-scene';
import { clampLook, dragLook, lookHint, viewForLook } from '@/lib/look';

interface VoxelSessionProps {
  examiners: { id: string; name: string }[];
  mainIndex: number;
  slide: VoxelSessionSlide;
  speaking: boolean;
  listening: boolean;
  /** Tampilan CSS lama, dipakai bila WebGL gagal atau reduced motion. */
  fallback: React.ReactNode;
  /** Kontrol geser slide HTML, dirender di atas area laptop. */
  controls: React.ReactNode;
}

/**
 * Ruang kelas voxel 3D first person untuk sesi. Dosen di kiri, layar
 * PPT di kanan, keduanya tidak terlihat bersamaan. Kepala menoleh
 * lewat tombol Lihat Dosen / Lihat PPT atau seret horizontal.
 * three.js dimuat dinamis hanya saat sesi dimulai. Bila WebGL tidak
 * tersedia atau pengguna meminta reduced motion, fallback CSS tampil.
 */
export default function VoxelSession({
  examiners,
  mainIndex,
  slide,
  speaking,
  listening,
  fallback,
  controls,
}: VoxelSessionProps) {
  const stageRef = useRef<HTMLDivElement>(null);
  const sceneRef = useRef<VoxelSessionScene | null>(null);
  const [active, setActive] = useState(false);
  const [failed, setFailed] = useState(false);
  const [look, setLook] = useState(0);
  const [hint, setHint] = useState<'dosen' | 'ppt' | null>(null);
  const lookRef = useRef(0);
  const dragRef = useRef<{ id: number; startX: number; startLook: number } | null>(null);
  const examinersKey = examiners.map((e) => e.id).join(',');
  const slideKeyRef = useRef('');
  const slideRef = useRef(slide);
  slideRef.current = slide;

  const turnTo = (value: number) => {
    const next = clampLook(value);
    lookRef.current = next;
    setLook(next);
    sceneRef.current?.setLook(next);
    if (next < 0.35 || next > 0.65) setHint(null);
  };

  useEffect(() => {
    let cancelled = false;
    let scene: VoxelSessionScene | null = null;

    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (reduced) {
      setFailed(true);
      return;
    }

    (async () => {
      try {
        const [THREE, mod] = await Promise.all([
          import('three'),
          import('./voxel-session-scene'),
        ]);
        if (cancelled || !stageRef.current) return;
        scene = mod.createVoxelSessionScene(
          THREE,
          stageRef.current,
          examinersKey.split(',').map((id, i) => ({ id, name: examiners[i]?.name || id })),
          mainIndex
        );
        sceneRef.current = scene;
        scene.setLook(lookRef.current);
        scene.setSlide(slideRef.current);
        slideKeyRef.current = JSON.stringify(slideRef.current);
        setActive(true);
      } catch {
        if (!cancelled) setFailed(true);
      }
    })();

    return () => {
      cancelled = true;
      scene?.dispose();
      sceneRef.current = null;
    };
    // examiners/mainIndex tetap selama satu sesi
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [examinersKey, mainIndex]);

  useEffect(() => {
    if (!active || !sceneRef.current) return;
    const key = JSON.stringify(slide);
    if (key === slideKeyRef.current) return;
    slideKeyRef.current = key;
    sceneRef.current.setSlide(slide);
    // Slide bergeser dari laptop: beri petunjuk menoleh ke PPT.
    setHint(lookHint(lookRef.current, false, true));
  }, [slide, active]);

  useEffect(() => {
    sceneRef.current?.setSpeaking(speaking);
    // Penguji berbicara: beri petunjuk menoleh ke dosen.
    if (speaking) setHint(lookHint(lookRef.current, true, false));
  }, [speaking, active]);

  useEffect(() => {
    sceneRef.current?.setListening(listening);
  }, [listening, active]);

  if (failed) {
    return (
      <div className="relative">
        {fallback}
        {/* Mobile: kontrol di bawah panggung, tidak menutup apa pun,
            info laptop-slide disembunyikan karena baris ringkas
            mobile sudah menampilkan judul dan progres. Desktop:
            di atas area laptop, judul dan progres slide tampil. */}
        <div className="relative z-20 flex justify-center px-3 pb-3 [&_.laptop-slide]:hidden sm:absolute sm:inset-x-0 sm:bottom-[96px] sm:pb-0 sm:[&_.laptop-slide]:block">
          {controls}
        </div>
      </div>
    );
  }

  const view = viewForLook(look);
  const lookButton = (target: 'dosen' | 'ppt', label: string) => (
    <button
      type="button"
      onClick={() => turnTo(target === 'dosen' ? 0 : 1)}
      aria-pressed={view === target}
      className={`inline-flex min-h-[44px] items-center gap-1.5 px-3.5 text-sm font-semibold transition-colors ${
        view === target
          ? 'bg-[#F7F2E4] text-[#173F33]'
          : 'bg-black/55 text-white hover:bg-black/75'
      } ${hint === target ? 'motion-safe:animate-pulse ring-2 ring-[#C0392B]' : ''}`}
    >
      {target === 'dosen' ? '←' : ''} {label} {target === 'ppt' ? '→' : ''}
    </button>
  );

  return (
    <div className="relative">
    <div
      className="relative h-[600px] cursor-grab touch-pan-y select-none active:cursor-grabbing sm:h-[640px]"
      data-voxel-session={active ? 'active' : 'loading'}
      data-look-view={view}
      onPointerDown={(event) => {
        if ((event.target as HTMLElement).closest('button')) return;
        dragRef.current = { id: event.pointerId, startX: event.clientX, startLook: lookRef.current };
        event.currentTarget.setPointerCapture(event.pointerId);
      }}
      onPointerMove={(event) => {
        const drag = dragRef.current;
        if (!drag || drag.id !== event.pointerId) return;
        turnTo(dragLook(drag.startLook, event.clientX - drag.startX, event.currentTarget.clientWidth));
      }}
      onPointerUp={() => { dragRef.current = null; }}
      onPointerCancel={() => { dragRef.current = null; }}
    >
      <div ref={stageRef} className="absolute inset-0" aria-hidden="true" />
      {!active && (
        <div className="absolute inset-0 flex items-center justify-center bg-[#173F33] text-sm text-white/80">
          Menyiapkan ruang sidang...
        </div>
      )}
      {/* Kontrol menoleh: dosen kiri, PPT kanan, tidak bersamaan */}
      {active && (
        <div className="absolute inset-x-0 top-3 z-20 flex flex-col items-center gap-1.5 px-3">
          <div className="flex overflow-hidden rounded-full border border-white/25" role="group" aria-label="Arah pandangan">
            {lookButton('dosen', 'Lihat Dosen')}
            {lookButton('ppt', 'Lihat PPT')}
          </div>
          <p className="rounded-full bg-black/45 px-2.5 py-0.5 text-[11px] text-white/85" aria-live="polite">
            {hint === 'dosen'
              ? 'Penguji berbicara, menoleh ke dosen'
              : hint === 'ppt'
                ? 'Slide berganti, menoleh ke PPT'
                : 'Seret untuk menoleh'}
          </p>
        </div>
      )}
    </div>
    {/* Kontrol geser slide. Mobile: di bawah panggung voxel, di atas
        bottom sheet pertanyaan, tidak menutup laptop 3D, wajah
        penguji, atau layar PPT. Desktop: di atas area laptop 3D. */}
    <div className="relative z-20 flex justify-center bg-[#101216] px-3 pb-3 pt-1 [&_.laptop-slide]:hidden sm:absolute sm:inset-x-0 sm:bottom-[88px] sm:bg-transparent sm:pb-0 sm:pt-0">
      {controls}
    </div>
    </div>
  );
}
