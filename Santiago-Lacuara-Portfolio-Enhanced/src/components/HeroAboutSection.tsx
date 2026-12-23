import { motion, animate, useMotionValue, useSpring, useTransform } from "motion/react";
import { useState, useEffect, useRef } from "react";
import { useLanguage } from "../context/LanguageContext";
import Timeline from "./Timeline";
import AboutPhoto from "./AboutPhoto";
import ReelButton from "./ReelButton";
import Lumi from "./Lumi";
import TopVideos from "./TopVideos";
import Software from "./Software";

// Hero halo entrance timing (seconds). The pulse fires when the scale peaks.
const HALO_DELAY = 1.6;          // the intro loader slides away at 1.1–1.8s; start as the center clears
const HALO_DUR = 1.25;
const HALO_PEAK_T = 0.4;          // fraction of the animation where it reaches HALO_MAX
const HALO_MAX = 1.16;
const HALO_PEAK = HALO_DELAY + HALO_DUR * HALO_PEAK_T;

export default function HeroAboutSection() {
  const { t } = useLanguage();
  const [reduceMotion] = useState(() => typeof window !== "undefined" && window.matchMedia("(prefers-reduced-motion: reduce)").matches);

  // Typewriter state for the hero title
  const [typed1, setTyped1] = useState("");
  const [typed2, setTyped2] = useState("");

  // Typewriter sequence: types "Santiago" then "Lacuara" (slower, no caret)
  useEffect(() => {
    const w1 = "Santiago", w2 = "Lacuara", speed = 75;
    let i = 0, j = 0;
    const timers: ReturnType<typeof setTimeout>[] = [];
    const step2 = () => {
      if (j <= w2.length) { setTyped2(w2.slice(0, j)); j++; timers.push(setTimeout(step2, speed)); }
    };
    const step1 = () => {
      if (i <= w1.length) { setTyped1(w1.slice(0, i)); i++; timers.push(setTimeout(step1, speed)); }
      else { timers.push(setTimeout(step2, 160)); }
    };
    timers.push(setTimeout(step1, 1300));
    return () => timers.forEach(clearTimeout);
  }, []);

  // Interactive halo: the radial glow hotspot follows the mouse in real time.
  useEffect(() => {
    let raf = 0;
    const onMove = (e: MouseEvent) => {
      cancelAnimationFrame(raf);
      raf = requestAnimationFrame(() => {
        const halos = document.querySelectorAll<HTMLElement>('.halo-follow');
        halos.forEach((el) => {
          const r = el.getBoundingClientRect();
          if (!r.width) return;
          const mx = ((e.clientX - r.left) / r.width) * 100;
          const my = ((e.clientY - r.top) / r.height) * 100;
          el.style.setProperty('--mx', `${mx}%`);
          el.style.setProperty('--my', `${my}%`);
        });
      });
    };
    window.addEventListener('mousemove', onMove);
    return () => {
      window.removeEventListener('mousemove', onMove);
      cancelAnimationFrame(raf);
    };
  }, []);

  // Hero ring rotation = entry spin + cursor-driven turn. Both ease in and out:
  // the entry is a tween with an in-out curve, the cursor part a soft, heavy spring.
  const entrySpin = useMotionValue(-180);
  const cursorSpin = useSpring(0, { stiffness: 22, damping: 14, mass: 1.6 });
  const ringRotate = useTransform([entrySpin, cursorSpin], ([a, b]: number[]) => a + b);
  useEffect(() => {
    const ctrl = animate(entrySpin, 0, { duration: 2.2, delay: HALO_DELAY, ease: [0.65, 0, 0.35, 1] });
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) { ctrl.stop(); entrySpin.set(0); return; }
    const onMove = (e: MouseEvent) => {
      const nx = e.clientX / window.innerWidth - 0.5;
      const ny = e.clientY / window.innerHeight - 0.5;
      cursorSpin.set(nx * 140 + ny * 40);
    };
    window.addEventListener("mousemove", onMove);
    return () => { ctrl.stop(); window.removeEventListener("mousemove", onMove); };
  }, []);

  const { language } = useLanguage();
  const subtitleText = t('hero.subtitle');
  const words = subtitleText.split(" ");
  // The long intro delay only applies on first load; switching language replays instantly.
  const introDone = useRef(false);
  useEffect(() => { const tm = setTimeout(() => { introDone.current = true; }, 3000); return () => clearTimeout(tm); }, []);
  const subDelay = introDone.current ? 0 : 2.5;

  return (
    <>
      {/* ===================== HERO ===================== */}
      <section className="relative h-screen w-full flex items-center justify-center overflow-hidden">
        {/* Pulse: dashed rings that ripple out the moment the halo hits its max scale */}
        {!reduceMotion && [0, 1, 2].map((i) => (
          <motion.svg
            key={i}
            viewBox="0 0 100 100"
            initial={{ scale: 1, opacity: 0 }}
            animate={{ scale: [1, 1.75], opacity: [0, 0.95 - i * 0.2, 0] }}
            transition={{ duration: 1.5, delay: HALO_PEAK + i * 0.2, ease: [0.22, 1, 0.36, 1], times: [0, 0.08, 1] }}
            className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[260px] h-[260px] md:w-[450px] md:h-[450px] overflow-visible pointer-events-none z-0"
            aria-hidden
          >
            <circle cx="50" cy="50" r="49.6" pathLength={100} className="halo-ripple" style={{ rotate: `${i * 12}deg`, transformOrigin: "50px 50px" }} />
          </motion.svg>
        ))}

        {/* Halo — bouncy scale-in: overshoots, settles back, small rebound */}
        <motion.div
          initial={{ scale: 0, opacity: 0 }}
          animate={{ scale: [0, HALO_MAX, 0.93, 1.03, 1], opacity: [0, 1, 1, 1, 1] }}
          transition={{ duration: HALO_DUR, delay: HALO_DELAY, times: [0, HALO_PEAK_T, 0.66, 0.85, 1], ease: [[0.34, 1.3, 0.64, 1], [0.45, 0, 0.55, 1], [0.45, 0, 0.55, 1], [0.45, 0, 0.55, 1]] }}
          className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[260px] h-[260px] md:w-[450px] md:h-[450px] rounded-full halo-glow z-0"
        >
          {/* dashed ring — spins in on entry and turns with the cursor (eased both ways) */}
          <motion.svg style={{ rotate: ringRotate }} viewBox="0 0 100 100" className="absolute inset-0 w-full h-full overflow-visible" aria-hidden>
            <circle cx="50" cy="50" r="49.6" pathLength={100} className="halo-ring" />
          </motion.svg>
          <div className="halo-follow" />
        </motion.div>

        {/* Lumi — perched on top of the ring, drops in once the halo has landed */}
        <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[260px] h-[260px] md:w-[450px] md:h-[450px] pointer-events-none z-20">
          <div className="lumi-perch">
            <Lumi delay={HALO_DELAY + HALO_DUR + 0.15} />
          </div>
        </div>

        {/* Title */}
        <div className="relative z-30 flex flex-col items-center pointer-events-none px-4">
          <h1 className="text-[15vw] md:text-[11vw] font-display font-bold uppercase text-white leading-[1.0] text-center tracking-tight">
            <span className="flex justify-center items-end min-h-[1em]">{typed1}</span>
            <span className="flex justify-center items-end min-h-[1em] gold-text">{typed2}</span>
          </h1>
          <div className="mt-8 md:mt-10">
            <ReelButton delay={2.8} />
          </div>
        </div>

        {/* Subtitle (bottom) */}
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 2.5 }}
          className="absolute bottom-10 md:bottom-12 flex flex-col items-center gap-4 z-20"
        >
          <div className="flex gap-2 md:gap-3 flex-wrap justify-center px-4">
            {words.map((word, i) => (
              <motion.span
                key={`${language}-${i}`}
                initial={{ y: 20, opacity: 0 }}
                animate={{ y: 0, opacity: 1 }}
                transition={{ delay: subDelay + (i * 0.08), duration: 0.8, ease: [0.215, 0.61, 0.355, 1] }}
                className="text-[9px] md:text-[10px] font-grotesk font-light uppercase tracking-[0.4em] md:tracking-[0.6em] text-white inline-block"
              >
                {word}
              </motion.span>
            ))}
          </div>
          <motion.div
            initial={{ scaleY: 0, originY: 0 }}
            animate={{ scaleY: 1 }}
            transition={{ delay: 2.9, duration: 1 }}
            className="w-[1px] h-12 md:h-16 bg-white"
          />
        </motion.div>
      </section>

      <TopVideos />

      {/* ===================== ABOUT ===================== */}
      <section id="about" className="relative py-24 md:py-40 px-6 md:px-12 overflow-hidden">
        <div className="max-w-screen-xl mx-auto grid grid-cols-1 md:grid-cols-2 gap-12 md:gap-24 items-center">
          {/* Photo — cursor shape-layer reveal */}
          <AboutPhoto />

          {/* Text */}
          <motion.div
            initial={{ opacity: 0, x: -20 }}
            whileInView={{ opacity: 1, x: 0 }}
            viewport={{ once: true, margin: "-100px" }}
            transition={{ duration: 0.9, ease: [0.22, 1, 0.36, 1] }}
            className="text-left pl-5 md:pl-8 border-l border-white/20"
          >
            <span className="text-[10px] font-grotesk font-medium uppercase tracking-[0.6em] mb-6 block" style={{ color: "var(--accent-ink)" }}>{t('about.label')}</span>
            <div className="space-y-6 text-base md:text-lg text-white/80 leading-relaxed font-light">
              <p>{t('about.p1')}</p>
              <p>{t('about.p2')}</p>
            </div>
          </motion.div>
        </div>

        {/* Software and level */}
        <Software />

        {/* Career timeline */}
        <Timeline />

      </section>
    </>
  );
}
