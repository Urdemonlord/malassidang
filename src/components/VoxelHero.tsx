'use client';

// Hero voxel ruang sidang: scroll menggerakkan adegan three.js yang dipin.
// three.js dimuat dinamis hanya di komponen ini (landing), halaman lain bersih.
// CTA dan copy gratis tampil sejak frame pertama, tanpa menunggu WebGL.
// WebGL gagal atau prefers-reduced-motion: fallback hero statis tampil utuh.

import Link from 'next/link';
import { useEffect, useRef, useState, type ReactNode } from 'react';
import { Icon } from '@/components/ui';

export default function VoxelHero({ fallback }: { fallback: ReactNode }) {
  const sectionRef = useRef<HTMLElement>(null);
  const stageRef = useRef<HTMLDivElement>(null);
  const hudRef = useRef<HTMLDivElement>(null);
  const hudStageRef = useRef<HTMLSpanElement>(null);
  const hudPressureRef = useRef<HTMLDivElement>(null);
  const hudPressureNumRef = useRef<HTMLSpanElement>(null);
  const hudProgressRef = useRef<HTMLDivElement>(null);
  const titleRef = useRef<HTMLDivElement>(null);
  const bubbleRef = useRef<HTMLDivElement>(null);
  const bubbleNameRef = useRef<HTMLDivElement>(null);
  const bubbleTextRef = useRef<HTMLDivElement>(null);
  const stampRef = useRef<HTMLDivElement>(null);
  const ctaRef = useRef<HTMLDivElement>(null);
  const hintRef = useRef<HTMLDivElement>(null);
  const [failed, setFailed] = useState(false);
  const [reduced, setReduced] = useState(false);

  useEffect(() => {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      setReduced(true);
      return;
    }
    let disposed = false;
    let cleanup: (() => void) | undefined;

    (async () => {
      try {
        const [THREE, sceneMod] = await Promise.all([
          import('three'),
          import('./voxel-scene'),
        ]);
        if (disposed || !stageRef.current || !sectionRef.current) return;
        const els = {
          hud: hudRef.current!,
          hudStage: hudStageRef.current!,
          hudPressure: hudPressureRef.current!,
          hudPressureNum: hudPressureNumRef.current!,
          hudProgress: hudProgressRef.current!,
          title: titleRef.current!,
          bubble: bubbleRef.current!,
          bubbleName: bubbleNameRef.current!,
          bubbleText: bubbleTextRef.current!,
          stamp: stampRef.current!,
          cta: ctaRef.current!,
          hint: hintRef.current!,
        };
        const scene = sceneMod.createVoxelScene(THREE, stageRef.current, els);

        let ticking = false;
        let visible = true;
        const update = () => {
          ticking = false;
          if (!visible || !sectionRef.current) return;
          const rect = sectionRef.current.getBoundingClientRect();
          const total = rect.height - window.innerHeight;
          const p = total > 0 ? Math.max(0, Math.min(1, -rect.top / total)) : 0;
          scene.setProgress(p);
        };
        const onScroll = () => {
          if (ticking) return;
          ticking = true;
          requestAnimationFrame(update);
        };
        // Berhenti render saat panggung di luar viewport.
        const io = new IntersectionObserver(
          (entries) => {
            visible = entries[0]?.isIntersecting ?? true;
            if (visible) onScroll();
          },
          { threshold: 0 },
        );
        io.observe(sectionRef.current);
        window.addEventListener('scroll', onScroll, { passive: true });
        window.addEventListener('resize', onScroll);
        update();
        cleanup = () => {
          io.disconnect();
          window.removeEventListener('scroll', onScroll);
          window.removeEventListener('resize', onScroll);
          scene.dispose();
        };
      } catch {
        if (!disposed) setFailed(true);
      }
    })();

    return () => {
      disposed = true;
      cleanup?.();
    };
  }, []);

  if (failed || reduced) return <>{fallback}</>;

  return (
    <section ref={sectionRef} aria-label="Contoh alur simulasi sidang" className="relative h-[520vh]">
      <div className="sticky top-0 h-[100svh] overflow-hidden bg-[#1c1712] text-[#fff8ec]">
        <div ref={stageRef} className="absolute inset-0 [&>canvas]:block" aria-hidden="true" />
        <div
          className="pointer-events-none absolute inset-0"
          style={{ background: 'radial-gradient(ellipse at 50% 42%, transparent 55%, rgba(28,16,6,.42) 100%)' }}
          aria-hidden="true"
        />

        {/* HUD: latar solid dan di atas balon ucapan, chip tetap terbaca
            di atas papan 3D. Ukuran mengecil di mobile agar tiga chip muat. */}
        <div
          ref={hudRef}
          className="pointer-events-none absolute inset-x-0 top-[7.5rem] z-20 flex items-center gap-1.5 px-3 pt-3 sm:gap-2 sm:px-4 lg:top-16 lg:px-10"
        >
          <span
            ref={hudStageRef}
            className="whitespace-nowrap border border-[#fff8ec]/40 bg-[#1c1712] px-2 py-1 text-[10px] font-semibold sm:px-2.5 sm:text-[11px]"
          >
            Tahap: Pembukaan
          </span>
          <span className="whitespace-nowrap border border-[#fff8ec]/40 bg-[#1c1712] px-1.5 py-1 text-[9px] font-semibold uppercase tracking-[0.08em] text-[#fff8ec]/85 sm:px-2 sm:text-[10px] sm:tracking-[0.14em]">
            Contoh alur
          </span>
          <div className="ml-auto min-w-[84px] border border-[#fff8ec]/40 bg-[#1c1712] px-1.5 py-1 text-right sm:min-w-[96px] sm:px-2">
            <span className="text-[9px] font-semibold uppercase tracking-[0.08em] text-[#fff8ec]/85 sm:text-[10px] sm:tracking-[0.14em]">
              Tekanan
            </span>
            <span ref={hudPressureNumRef} className="ml-1.5 text-sm font-extrabold text-[#ffb3a7]">
              22%
            </span>
            <div className="mt-1 h-2 overflow-hidden bg-[#fff8ec]/25">
              <div ref={hudPressureRef} className="h-full bg-[#e8734a]" style={{ width: '22%' }} />
            </div>
          </div>
        </div>

        {/* Judul + CTA sejak awal, tanpa menunggu WebGL */}
        <div
          ref={titleRef}
          className="absolute inset-x-4 bottom-[16svh] pointer-events-none lg:inset-x-10"
          style={{ textShadow: '0 3px 24px rgba(20,10,0,.55)' }}
        >
          <h1 className="text-[clamp(44px,11vw,110px)] font-extrabold leading-[0.96] tracking-[-0.02em]">
            SIDANG
            <br />
            BESOK<span className="text-[#ff6b5e]">?</span>
          </h1>
          <p className="mt-3 max-w-[34ch] text-base font-medium leading-relaxed sm:text-lg">
            Scroll untuk masuk ruang sidang. Uji dirimu sebelum diuji dosen. Gratis tanpa API
            key, tanpa akun.
          </p>
          <div className="pointer-events-auto mt-5">
            <Link
              href="/simulation"
              className="inline-flex min-h-[52px] items-center gap-2 border-2 border-[#10231C] bg-primary px-7 py-3 font-bold text-white shadow-[5px_6px_0_rgba(13,27,46,.9)] transition-colors hover:bg-primary-hover"
            >
              Mulai Simulasi
              <Icon name="arrow-right" className="h-4 w-4" />
            </Link>
          </div>
        </div>

        <div
          ref={hintRef}
          className="pointer-events-none absolute inset-x-0 bottom-8 text-center text-[13px] font-bold uppercase tracking-[0.18em]"
          style={{ textShadow: '0 2px 12px rgba(20,10,0,.6)' }}
          aria-hidden="true"
        >
          Scroll ↓
        </div>

        {/* Balon ucapan */}
        <div
          ref={bubbleRef}
          className="pointer-events-none invisible absolute z-10 w-[min(300px,78vw)] -translate-x-1/2 -translate-y-full border-2 border-[#221a12] bg-[#fffdf6] px-4 py-3 text-[#221a12] opacity-0 shadow-[5px_6px_0_rgba(20,14,8,.85)]"
          aria-hidden="true"
        >
          <div ref={bubbleNameRef} className="text-[11px] font-extrabold uppercase tracking-[0.1em] text-[#b5503f]" />
          <div ref={bubbleTextRef} className="mt-1 min-h-[48px] text-[17px] font-semibold leading-snug" />
        </div>

        {/* Stempel */}
        <div
          ref={stampRef}
          className="pointer-events-none invisible absolute left-1/2 top-[34%] whitespace-nowrap border-[5px] border-[#2e9e5b] bg-[#fffdf6]/90 px-6 py-2.5 text-[clamp(26px,7.6vw,44px)] font-black tracking-[0.06em] text-[#2e9e5b] opacity-0"
          aria-hidden="true"
        >
          LULUS LATIHAN
        </div>

        {/* CTA akhir adegan */}
        <div
          ref={ctaRef}
          className="invisible absolute bottom-[9svh] left-1/2 w-max max-w-[92vw] -translate-x-1/2 text-center opacity-0"
        >
          <Link
            href="/simulation"
            className="inline-block border-2 border-[#10231C] bg-primary px-8 py-4 text-lg font-extrabold text-white shadow-[5px_6px_0_rgba(13,27,46,.9)] transition-colors hover:bg-primary-hover"
          >
            Mulai Simulasi Gratis
          </Link>
          <p
            className="mt-3 text-sm font-semibold"
            style={{ textShadow: '0 2px 12px rgba(20,10,0,.65)' }}
          >
            Gratis tanpa API key, tanpa akun. Skor contoh, tidak menjamin hasil sidang.
          </p>
        </div>

        <div className="absolute inset-x-0 bottom-0 h-[5px] bg-black/35" aria-hidden="true">
          <div ref={hudProgressRef} className="h-full bg-[#2f9e8f]" style={{ width: '0%' }} />
        </div>
      </div>
    </section>
  );
}
