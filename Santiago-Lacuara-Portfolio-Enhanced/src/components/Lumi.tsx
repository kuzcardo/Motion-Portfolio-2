import { motion, useMotionValue, useSpring, useTransform, useAnimationControls, useInView } from "motion/react";
import { useEffect, useId, useRef, useState } from "react";

/**
 * Lumi — the little golden star that sits on the hero ring.
 * Rebuilt in code from Santiago's Rive design (lumi.riv): same look and behaviour,
 * no runtime and no watermark.
 *  - eyes + face follow the cursor anywhere on the page (highlight moves the other way)
 *  - idle: floats, breathes, blinks every ~4.5s, a spark orbits the thin ring
 *  - hover: grows with a springy bounce, cheeks blush
 *  - click / tap ("poke"): squash & stretch, big eyes, "O" mouth, golden wave
 */
export default function Lumi({ delay = 0 }: { delay?: number }) {
  const uid = useId().replace(/:/g, "");
  const ref = useRef<SVGSVGElement>(null);
  const [reduce] = useState(() => typeof window !== "undefined" && window.matchMedia("(prefers-reduced-motion: reduce)").matches);
  const still = !useInView(ref, { margin: "80px" }) || reduce; // out of view: no loops running
  const [hover, setHover] = useState(false);
  const [poked, setPoked] = useState(false);
  const orb = useAnimationControls();
  const wave = useAnimationControls();

  // where it looks: -1…1, smoothed with a soft spring
  const tx = useMotionValue(0), ty = useMotionValue(0);
  const lx = useSpring(tx, { stiffness: 90, damping: 16, mass: 0.6 });
  const ly = useSpring(ty, { stiffness: 90, damping: 16, mass: 0.6 });
  const eyeX = useTransform(lx, (v) => v * 5), eyeY = useTransform(ly, (v) => v * 4);
  const faceX = useTransform(lx, (v) => v * 4.5), faceY = useTransform(ly, (v) => v * 4);
  const hiX = useTransform(lx, (v) => v * -4), hiY = useTransform(ly, (v) => v * -3);

  useEffect(() => {
    const reach = 420; // px to look "all the way"
    const clamp = (v: number) => Math.max(-1, Math.min(1, v));
    const aim = (e: PointerEvent) => {
      const b = ref.current?.getBoundingClientRect();
      if (!b) return;
      tx.set(clamp((e.clientX - (b.left + b.width / 2)) / reach));
      ty.set(clamp((e.clientY - (b.top + b.height * 0.43)) / reach));
    };
    const rest = () => { tx.set(0); ty.set(0); };
    window.addEventListener("pointermove", aim, { passive: true });
    window.addEventListener("blur", rest);
    document.documentElement.addEventListener("pointerleave", rest);
    return () => {
      window.removeEventListener("pointermove", aim);
      window.removeEventListener("blur", rest);
      document.documentElement.removeEventListener("pointerleave", rest);
    };
  }, []);

  const poke = () => {
    if (poked) return;
    setPoked(true);
    orb.start({
      scaleX: [1, 1.2, 0.88, 1.05, 1],
      scaleY: [1, 0.8, 1.14, 0.97, 1],
      transition: { duration: 0.65, times: [0, 0.18, 0.45, 0.72, 1], ease: "easeInOut" },
    });
    wave.start({ scale: [1, 2.25], opacity: [0.9, 0], strokeWidth: [2.5, 0.25], transition: { duration: 0.9, ease: [0.22, 1, 0.36, 1] } });
    setTimeout(() => setPoked(false), 750);
  };

  const g = (n: string) => `${n}-${uid}`;
  const loop = (duration: number) => (still ? { duration: 0 } : { duration, repeat: Infinity, ease: "easeInOut" as const });

  return (
    <motion.svg
      ref={ref}
      viewBox="0 12 200 150"
      className="lumi w-full h-auto overflow-visible select-none"
      initial={{ opacity: 0, y: -60, scale: 0.6 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      transition={{ delay, opacity: { delay, duration: 0.3 }, y: { delay, type: "spring", stiffness: 180, damping: 11 }, scale: { delay, type: "spring", stiffness: 200, damping: 12 } }}
      style={{ transformOrigin: "50% 70%" }}
      aria-hidden
    >
      <defs>
        <radialGradient id={g("orb")} cx="36%" cy="30%" r="78%">
          <stop offset="0%" stopColor="#FFF4DE" />
          <stop offset="32%" stopColor="#F5D9A8" />
          <stop offset="70%" stopColor="#E9B872" />
          <stop offset="100%" stopColor="#B9823F" />
        </radialGradient>
        <radialGradient id={g("glow")}>
          <stop offset="0%" stopColor="#E9B872" stopOpacity="0.55" />
          <stop offset="55%" stopColor="#E9B872" stopOpacity="0.14" />
          <stop offset="100%" stopColor="#E9B872" stopOpacity="0" />
        </radialGradient>
        <radialGradient id={g("hi")}>
          <stop offset="0%" stopColor="#fff" stopOpacity="0.85" />
          <stop offset="100%" stopColor="#fff" stopOpacity="0" />
        </radialGradient>
        <filter id={g("soft")} x="-50%" y="-200%" width="200%" height="500%"><feGaussianBlur stdDeviation="4" /></filter>
        <filter id={g("spark")} x="-200%" y="-200%" width="500%" height="500%"><feGaussianBlur stdDeviation="2" /></filter>
      </defs>

      <motion.g animate={{ y: still ? 0 : [0, -7, 0] }} transition={loop(4)}>
        {/* breathing glow */}
        <motion.circle cx="100" cy="95" r="84" fill={`url(#${g("glow")})`}
          animate={still ? { opacity: 0.75, scale: 0.96 } : { opacity: [0.75, 1, 0.75], scale: [0.96, 1.04, 0.96] }} transition={loop(4)}
          style={{ transformOrigin: "100px 95px" }} />

        {/* thin orbit ring with a spark going round */}
        <circle cx="100" cy="95" r="68" className="lumi__ring" />
        <motion.g animate={{ rotate: still ? 0 : 360 }} transition={still ? { duration: 0 } : { duration: 8, repeat: Infinity, ease: "linear" }} style={{ transformOrigin: "100px 95px" }}>
          <circle cx="100" cy="27" r="5" fill="#F5D9A8" opacity="0.7" filter={`url(#${g("spark")})`} />
          <circle cx="100" cy="27" r="2" fill="#FFF4DE" />
        </motion.g>

        {/* poke wave */}
        <motion.circle cx="100" cy="95" r="52" fill="none" stroke="#E9B872" initial={{ opacity: 0 }} animate={wave} style={{ transformOrigin: "100px 95px" }} />

        {/* the orb: hover = bouncy grow, poke = squash & stretch */}
        <motion.g
          animate={{ scale: hover ? 1.08 : 1 }}
          transition={{ type: "spring", stiffness: 320, damping: 9 }}
          style={{ transformOrigin: "100px 140px" }}
        >
          <motion.g animate={orb} style={{ transformOrigin: "100px 147px" }}>
            <circle
              cx="100" cy="95" r="52" fill={`url(#${g("orb")})`}
              className="cursor-grow cursor-pointer" style={{ pointerEvents: "all" }}
              onPointerEnter={(e) => e.pointerType === "mouse" && setHover(true)}
              onPointerLeave={() => setHover(false)}
              onPointerDown={poke}
            />
            {/* specular highlight — slides opposite to the gaze */}
            <motion.ellipse cx="80" cy="70" rx="20" ry="13" fill={`url(#${g("hi")})`} style={{ x: hiX, y: hiY, pointerEvents: "none" }} />

            <motion.g style={{ x: faceX, y: faceY, pointerEvents: "none" }}>
              {/* cheeks */}
              <motion.g initial={false} animate={{ opacity: hover || poked ? 0.95 : 0.6 }} transition={{ duration: 0.3 }}>
                <ellipse cx="70" cy="112" rx="9" ry="4.8" fill="#EE7F6C" />
                <ellipse cx="130" cy="112" rx="9" ry="4.8" fill="#EE7F6C" />
              </motion.g>

              {/* eyes: follow + blink + go big on poke */}
              <motion.g style={{ x: eyeX, y: eyeY }}>
                <motion.g
                  animate={{ scaleY: still ? 1 : [1, 1, 0.1, 1, 1] }}
                  transition={still ? { duration: 0 } : { duration: 4.5, times: [0, 0.9, 0.93, 0.96, 1], repeat: Infinity, ease: "easeInOut" }}
                  style={{ transformOrigin: "100px 98px" }}
                >
                  <motion.g animate={{ scale: poked ? 1.35 : 1 }} transition={{ type: "spring", stiffness: 400, damping: 14 }} style={{ transformOrigin: "100px 98px" }}>
                    <ellipse cx="82" cy="98" rx="6.5" ry="8.5" fill="#1A1612" />
                    <ellipse cx="118" cy="98" rx="6.5" ry="8.5" fill="#1A1612" />
                    <circle cx="84.4" cy="94.6" r="2.3" fill="#fff" />
                    <circle cx="120.4" cy="94.6" r="2.3" fill="#fff" />
                  </motion.g>
                </motion.g>
              </motion.g>

              {/* mouth: smile ⇄ "O" */}
              {poked ? (
                <motion.ellipse cx="100" cy="117" rx="4.5" ry="5.5" fill="#1A1612" initial={{ scale: 0 }} animate={{ scale: 1 }} style={{ transformOrigin: "100px 117px" }} />
              ) : (
                <path d="M92.5 112.5 Q100 122 107.5 112.5 Q100 115.5 92.5 112.5 Z" fill="#1A1612" />
              )}
            </motion.g>
          </motion.g>
        </motion.g>
      </motion.g>
    </motion.svg>
  );
}
