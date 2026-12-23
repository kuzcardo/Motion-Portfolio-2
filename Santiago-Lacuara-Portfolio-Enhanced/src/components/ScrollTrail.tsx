import { useMotionValueEvent, useScroll, useSpring } from "motion/react";
import { useEffect, useRef, useState } from "react";

// The route, in % of the viewport (x, y pairs). A river that winds across the
// background from the top-left to the bottom of the screen.
const ROUTE: [string, number[]][] = [
  ["M", [3, 12]],
  ["C", [30, 3, 62, 5, 90, 15]],
  ["S", [90, 37, 58, 40]],
  ["S", [6, 45, 9, 60]],
  ["S", [50, 74, 82, 70]],
  ["S", [99, 86, 76, 92]],
  ["S", [30, 91, 5, 95]],
];

const toPixels = (w: number, h: number) =>
  ROUTE.map(([cmd, nums]) => `${cmd} ${nums.map((n, i) => (i % 2 ? (n * h) / 100 : (n * w) / 100).toFixed(1)).join(" ")}`).join(" ");

const PIECES = 18;

/** Cuts the route into short lines, so drawing it only repaints the piece where the tip is. */
function cut(d: string) {
  const path = document.createElementNS("http://www.w3.org/2000/svg", "path");
  path.setAttribute("d", d);
  const size = path.getTotalLength() / PIECES;
  return {
    size,
    pieces: Array.from({ length: PIECES }, (_, i) =>
      Array.from({ length: 25 }, (_, k) => {
        const p = path.getPointAtLength(size * (i + k / 24));
        return `${k ? "L" : "M"}${p.x.toFixed(2)} ${p.y.toFixed(2)}`;
      }).join("")),
  };
}

/**
 * Page scroll progress as a "trim path": a dashed route winds across the
 * background and a solid line draws along it as you scroll.
 */
export default function ScrollTrail() {
  const { scrollYProgress } = useScroll();
  const smooth = useSpring(scrollYProgress, { stiffness: 90, damping: 24, mass: 0.5 });
  // mobile: follow the scroll directly (no extra spring frames after you stop)
  const [isMobile] = useState(() => typeof window !== "undefined" && window.matchMedia("(max-width: 767px)").matches);
  const progress = isMobile ? scrollYProgress : smooth;

  const [route, setRoute] = useState<{ d: string; size: number; pieces: string[] } | null>(null);
  useEffect(() => {
    const build = () => { const d = toPixels(window.innerWidth, window.innerHeight); setRoute({ d, ...cut(d) }); };
    build();
    window.addEventListener("resize", build);
    return () => window.removeEventListener("resize", build);
  }, []);

  const lines = useRef<(SVGPathElement | null)[]>([]);
  const draw = (v: number) => {
    if (!route) return;
    lines.current.forEach((el, i) => {
      if (!el) return;
      const part = Math.max(0, Math.min(1, v * PIECES - i));
      const dash = part >= 1 ? "none" : `${(part * route.size).toFixed(1)} ${(route.size + 9).toFixed(1)}`;
      if (el.dataset.dash === dash) return; // this piece did not change: nothing to repaint
      el.dataset.dash = dash;
      el.style.strokeDasharray = dash;
      el.style.visibility = part > 0 ? "visible" : "hidden";
    });
  };
  useMotionValueEvent(progress, "change", draw);
  useEffect(() => { lines.current.forEach((el) => { if (el) delete el.dataset.dash; }); draw(progress.get()); }, [route]);

  return (
    <div className="trail-layer" aria-hidden>
      <svg className="absolute inset-0 w-full h-full overflow-visible">
        {route && <path d={route.d} className="trail-route" />}
        {route?.pieces.map((d, i) => (
          <path key={i} ref={(el) => { lines.current[i] = el; }} d={d} className="trail-line" style={{ visibility: "hidden" }} />
        ))}
      </svg>
    </div>
  );
}
