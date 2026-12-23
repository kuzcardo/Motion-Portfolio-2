import { useEffect, useId, useRef, useState } from "react";
import { startGlassMirror } from "./glassMirror";

/** Only Chromium can bend what is behind an element (an SVG filter used as backdrop-filter).
 *  Safari and Firefox accept the CSS but draw nothing, so there glassMirror.ts draws the bent picture.
 *  Every iPhone browser is Safari inside, and none of them says "Chrome/". */
const canRefract = typeof navigator !== "undefined" && /Chrome\//.test(navigator.userAgent);

/** Displacement map of a rounded glass slab. Red = horizontal shift, green = vertical, mid grey = none.
 *  Strong at the rim, where the glass curves; in the middle only a slow ripple is left. */
function lensMap(w: number, h: number) {
  const canvas = document.createElement("canvas");
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext("2d");
  if (!ctx) return "";
  const img = ctx.createImageData(w, h);
  const r = Math.min(w, h) / 2; // pill
  const byte = (n: number) => Math.round(127.5 + 127.5 * Math.max(-1, Math.min(1, n)));
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      // vector from the pill's spine to this pixel, and how far it is from the rim (0 = rim, 1 = spine)
      const px = x + 0.5, py = y + 0.5;
      const dx = px - Math.max(r, Math.min(w - r, px));
      const dy = py - Math.max(r, Math.min(h - r, py));
      const len = Math.hypot(dx, dy) || 1;
      const depth = Math.max(0, Math.min(1, 1 - len / r));
      const bend = Math.pow(1 - depth, 2.6);
      const calm = 1 - bend;
      const rippleX = 0.2 * calm * Math.sin(px / 46 + py / 17);
      const rippleY = 0.24 * calm * Math.sin(px / 61 - py / 23 + 1.3);
      const i = (y * w + x) * 4;
      img.data[i] = byte((-dx / len) * bend + rippleX);
      img.data[i + 1] = byte((-dy / len) * bend + rippleY);
      img.data[i + 2] = 128;
      img.data[i + 3] = 255;
    }
  }
  ctx.putImageData(img, 0, 0);
  return canvas.toDataURL();
}

/** Glass layer for a pill-shaped parent (position: relative). Goes first inside it, behind the content. */
export default function LiquidGlass() {
  const ref = useRef<HTMLDivElement>(null);
  const id = `glass-${useId().replace(/[^\w-]/g, "")}`;
  const canvas = useRef<HTMLCanvasElement>(null);
  const [mirror, setMirror] = useState(false);
  const [lens, setLens] = useState<{ w: number; h: number; map: string } | null>(null);

  useEffect(() => {
    const el = ref.current;
    if (!canRefract || !el) return;
    let timer = 0;
    const build = () => {
      const w = el.offsetWidth, h = el.offsetHeight; // 0 while hidden at this screen size
      if (w && h) setLens((old) => (old && old.w === w && old.h === h ? old : { w, h, map: lensMap(w, h) }));
    };
    const ro = new ResizeObserver(() => { clearTimeout(timer); timer = window.setTimeout(build, 80); });
    ro.observe(el);
    build();
    return () => { clearTimeout(timer); ro.disconnect(); };
  }, []);

  // the other browsers: only while this bar is the one showing at this screen size
  useEffect(() => {
    const el = ref.current, out = canvas.current;
    if (canRefract || !el || !out) return;
    let stop: (() => void) | null = null;
    const sync = () => {
      const shown = el.offsetWidth > 0;
      if (shown && !stop) { stop = startGlassMirror(el, out); setMirror(!!stop); }
      else if (!shown && stop) { stop(); stop = null; }
    };
    const lost = () => { stop?.(); stop = null; ro.disconnect(); setMirror(false); }; // plain glass from index.css
    const ro = new ResizeObserver(sync);
    ro.observe(el);
    out.addEventListener("webglcontextlost", lost);
    sync();
    return () => { ro.disconnect(); out.removeEventListener("webglcontextlost", lost); stop?.(); };
  }, []);

  const strength = lens ? Math.min(110, lens.h * 1.15) : 0;
  // each colour bends a little differently, like in real glass: that gives the thin coloured fringe
  const channels = [
    { name: "r", scale: strength, matrix: "1 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 0 1 0" },
    { name: "g", scale: strength * 0.975, matrix: "0 0 0 0 0  0 1 0 0 0  0 0 0 0 0  0 0 0 1 0" },
    { name: "b", scale: strength * 0.95, matrix: "0 0 0 0 0  0 0 0 0 0  0 0 1 0 0  0 0 0 1 0" },
  ];

  return (
    <>
      {lens && (
        <svg width="0" height="0" className="absolute" aria-hidden="true">
          <filter id={id} filterUnits="userSpaceOnUse" x="0" y="0" width={lens.w} height={lens.h} colorInterpolationFilters="sRGB">
            <feImage href={lens.map} x="0" y="0" width={lens.w} height={lens.h} preserveAspectRatio="none" result="map" />
            <feGaussianBlur in="SourceGraphic" stdDeviation="0.7" result="soft" />
            {channels.map((c) => [
              <feDisplacementMap key={`${c.name}d`} in="soft" in2="map" scale={c.scale} xChannelSelector="R" yChannelSelector="G" result={`${c.name}d`} />,
              <feColorMatrix key={c.name} in={`${c.name}d`} type="matrix" values={c.matrix} result={c.name} />,
            ])}
            <feBlend in="r" in2="g" mode="screen" result="rg" />
            <feBlend in="rg" in2="b" mode="screen" />
          </filter>
        </svg>
      )}
      {!canRefract && <canvas ref={canvas} aria-hidden="true" className="glass-mirror" style={{ opacity: mirror ? 1 : 0 }} />}
      <div ref={ref} aria-hidden="true" className="glass-lens"
        style={mirror ? { backdropFilter: "none", WebkitBackdropFilter: "none" } : lens ? { backdropFilter: `url(#${id}) saturate(1.25)` } : undefined} />
    </>
  );
}
