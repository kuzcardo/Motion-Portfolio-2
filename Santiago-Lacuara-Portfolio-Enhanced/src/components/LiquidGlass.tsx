import { useEffect, useRef, useState } from "react";
import { startGlassMirror } from "./glassMirror";

/** Glass layer for a pill-shaped parent (position: relative). Goes first inside it, behind the content.
 *  Without WebGL it falls back to the plain glass in index.css. */
export default function LiquidGlass() {
  const lens = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const [on, setOn] = useState(false);

  // runs only while this bar is the one showing at this screen size
  useEffect(() => {
    const el = lens.current, out = canvas.current;
    if (!el || !out) return;
    let stop: (() => void) | null = null;
    const sync = () => {
      const shown = el.offsetWidth > 0;
      if (shown && !stop) { stop = startGlassMirror(el, out); setOn(!!stop); }
      else if (!shown && stop) { stop(); stop = null; }
    };
    const ro = new ResizeObserver(sync);
    const lost = () => { stop?.(); stop = null; ro.disconnect(); setOn(false); };
    ro.observe(el);
    out.addEventListener("webglcontextlost", lost);
    sync();
    return () => { ro.disconnect(); out.removeEventListener("webglcontextlost", lost); stop?.(); };
  }, []);

  return (
    <>
      <canvas ref={canvas} aria-hidden="true" className="glass-mirror" style={{ opacity: on ? 1 : 0 }} />
      <div ref={lens} aria-hidden="true" className="glass-lens"
        style={on ? { backdropFilter: "none", WebkitBackdropFilter: "none" } : undefined} />
    </>
  );
}
