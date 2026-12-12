import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import Lenis from 'lenis';
import { ArrowDown, ArrowRight, Orbit } from 'lucide-react';
import { useEffect, useRef } from 'react';
import { SCROLL_CHAPTERS } from '../../data/presets';
import { useCityStore } from '../../store/useCityStore';

gsap.registerPlugin(ScrollTrigger);

export function ScrollTourOverlay() {
  const viewMode = useCityStore((s) => s.viewMode);
  const activeChapterIndex = useCityStore((s) => s.activeChapterIndex);
  const setScrollProgress = useCityStore((s) => s.setScrollProgress);
  const setViewMode = useCityStore((s) => s.setViewMode);

  const trackRef = useRef<HTMLDivElement>(null);
  const lenisRef = useRef<Lenis | null>(null);

  useEffect(() => {
    if (viewMode !== 'tour') return;

    window.scrollTo(0, 0);
    setScrollProgress(0);

    const lenis = new Lenis({
      duration: 1.25,
      smoothWheel: true,
      wheelMultiplier: 0.95,
    });
    lenisRef.current = lenis;

    lenis.on('scroll', ScrollTrigger.update);

    const rafTick = (time: number) => {
      lenis.raf(time * 1000);
    };
    gsap.ticker.add(rafTick);
    gsap.ticker.lagSmoothing(0);

    const st = ScrollTrigger.create({
      trigger: trackRef.current,
      start: 'top top',
      end: 'bottom bottom',
      scrub: true,
      onUpdate: (self) => {
        setScrollProgress(self.progress);
      },
    });

    return () => {
      st.kill();
      gsap.ticker.remove(rafTick);
      lenis.destroy();
      lenisRef.current = null;
    };
  }, [viewMode, setScrollProgress]);

  if (viewMode !== 'tour') return null;

  const jumpToChapter = (index: number) => {
    const docHeight = document.documentElement.scrollHeight - window.innerHeight;
    const ratio = index / Math.max(1, SCROLL_CHAPTERS.length - 1);
    const targetY = docHeight * ratio;
    if (lenisRef.current) {
      lenisRef.current.scrollTo(targetY, { duration: 1.35 });
    } else {
      window.scrollTo({ top: targetY, behavior: 'smooth' });
    }
  };

  return (
    <div ref={trackRef} className="pointer-events-none relative z-10 w-full">
      {/* Right Edge Altitude Stepper */}
      <nav
        aria-label="Scroll altitude chapters"
        className="pointer-events-auto fixed right-5 top-1/2 z-30 hidden -translate-y-1/2 flex-col items-end gap-3 md:flex"
      >
        {SCROLL_CHAPTERS.map((ch) => {
          const isActive = ch.index === activeChapterIndex;
          return (
            <button
              key={ch.id}
              onClick={() => jumpToChapter(ch.index)}
              className="group flex items-center gap-2.5"
            >
              <span
                className={`rounded-md px-2 py-0.5 font-mono text-[10px] transition ${
                  isActive
                    ? 'bg-cyan-500/20 text-cyan-300 border border-cyan-400/40'
                    : 'bg-slate-950/60 text-slate-500 opacity-0 group-hover:opacity-100'
                }`}
              >
                0{ch.index + 1} // {ch.id.toUpperCase()}
              </span>
              <span
                className={`block rounded-full transition-all ${
                  isActive
                    ? 'h-3.5 w-3.5 bg-cyan-400 shadow-[0_0_12px_#00f0ff]'
                    : 'h-2 w-2 bg-slate-600 group-hover:bg-slate-300'
                }`}
              />
            </button>
          );
        })}
      </nav>

      {/* Scroll Chapters */}
      {SCROLL_CHAPTERS.map((ch, idx) => (
        <section
          key={ch.id}
          className="flex min-h-[90vh] items-end px-4 pb-24 pt-28 md:items-center md:px-10 md:pb-16"
        >
          <div
            className={`pointer-events-auto max-w-md rounded-2xl border p-6 backdrop-blur-xl transition-all duration-500 ${
              activeChapterIndex === idx
                ? 'translate-y-0 border-cyan-400/40 bg-slate-950/78 opacity-100 shadow-[0_0_40px_rgba(0,240,255,0.12)]'
                : 'translate-y-4 border-slate-800/60 bg-slate-950/45 opacity-60'
            }`}
          >
            <div className="mb-2 inline-flex items-center gap-2 rounded-full border border-cyan-400/30 bg-cyan-500/10 px-3 py-1 font-mono text-[10px] font-semibold tracking-wider text-cyan-300">
              {ch.badge}
            </div>
            <h2 className="font-display text-2xl font-bold tracking-tight text-white md:text-3xl">
              {ch.title}
            </h2>
            <p className="mt-1 font-mono text-xs text-indigo-300">{ch.subtitle}</p>
            <p className="mt-3 text-sm leading-relaxed text-slate-300">{ch.description}</p>

            <div className="mt-5 flex flex-wrap items-center gap-3">
              {idx < SCROLL_CHAPTERS.length - 1 ? (
                <button
                  onClick={() => jumpToChapter(idx + 1)}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-cyan-400/40 bg-cyan-500/15 px-3.5 py-2 text-xs font-semibold text-cyan-200 transition hover:bg-cyan-500/25"
                >
                  <span>Dive Deeper</span>
                  <ArrowDown className="h-3.5 w-3.5 animate-bounce" />
                </button>
              ) : (
                <button
                  onClick={() => setViewMode('free')}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-indigo-400/50 bg-indigo-500/25 px-4 py-2 text-xs font-semibold text-indigo-100 transition hover:bg-indigo-500/35"
                >
                  <Orbit className="h-3.5 w-3.5" />
                  <span>Enter 3D Command Mode</span>
                  <ArrowRight className="h-3.5 w-3.5" />
                </button>
              )}

              <button
                onClick={() => setViewMode('free')}
                className="text-xs font-mono text-slate-400 underline-offset-4 hover:text-cyan-300 hover:underline"
              >
                Free-roam & click buildings →
              </button>
            </div>
          </div>
        </section>
      ))}
    </div>
  );
}
