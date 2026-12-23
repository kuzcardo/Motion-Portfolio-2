import { useEffect, useRef, useState, type PointerEvent as ReactPointerEvent } from "react";

/** One interactive Rive file shown in the "Interactive Motion" category. */
export interface RiveSpec {
  key: string;
  src: string;           // under /public
  artboard: string;
  stateMachine: string;
  title: { en: string; es: string };
  hint: { en: string; es: string };
  /** text runs / VM strings to translate: { propertyName: { en, es } } */
  strings?: Record<string, { en: string; es: string }>;
  /** VM boolean toggled on tap for touch screens (pieces that only react to hover) */
  tapToggle?: string;
  /** "cover" for pieces that bring their own background (fills the stage) */
  fit?: "contain" | "cover";
  /** stage shape, e.g. "4 / 3" (default square) */
  aspect?: string;
  /** VM numbers lookX/lookY (-1…1) follow the cursor; value = px for a full look */
  look?: number;
}

type RiveModule = typeof import("@rive-app/webgl2");
let runtime: Promise<RiveModule> | null = null;
// The runtime (~2.4 MB wasm, self-hosted) only loads the first time a piece is shown.
function loadRuntime() {
  if (!runtime) {
    runtime = import("@rive-app/webgl2").then((m) => {
      m.RuntimeLoader.setWasmUrl("/rive/rive.wasm");
      return m;
    });
  }
  return runtime;
}
// Several artboards share one .riv (site-motion.riv ≈ 900 KB) → download it once.
const files = new Map<string, Promise<ArrayBuffer>>();
function loadFile(src: string) {
  if (!files.has(src)) files.set(src, fetch(src).then((r) => r.arrayBuffer()));
  return files.get(src)!;
}

export default function RivePiece({ spec, lang, className = "", interactive = true, playing = true }: {
  spec: RiveSpec; lang: "en" | "es"; className?: string; interactive?: boolean; playing?: boolean; key?: string | number;
}) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const riveRef = useRef<any>(null);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    let alive = true;
    let ro: ResizeObserver | null = null;
    let stopLook = () => {};
    (async () => {
      const [m, buf] = await Promise.all([loadRuntime(), loadFile(spec.src)]);
      const canvas = canvasRef.current;
      if (!alive || !canvas) return;
      const r = new m.Rive({
        buffer: buf.slice(0),
        canvas,
        artboard: spec.artboard,
        stateMachine: spec.stateMachine,
        autoplay: true,
        autoBind: true,
        useOffscreenRenderer: true, // one shared WebGL context for every piece
        shouldDisableRiveListeners: !interactive,
        layout: new m.Layout({ fit: spec.fit === "cover" ? m.Fit.Cover : m.Fit.Contain, alignment: m.Alignment.Center }),
        onLoad: () => {
          if (!alive) return;
          r.resizeDrawingSurfaceToCanvas();
          applyStrings(r, spec, lang);
          if (spec.look) stopLook = followCursor(canvas, r, spec.look);
          setReady(true);
        },
      });
      riveRef.current = r;
      ro = new ResizeObserver(() => r.resizeDrawingSurfaceToCanvas());
      ro.observe(canvas);
    })();
    return () => {
      alive = false;
      stopLook();
      ro?.disconnect();
      riveRef.current?.cleanup();
      riveRef.current = null;
    };
  }, [spec.key, interactive]);

  useEffect(() => { if (riveRef.current && ready) applyStrings(riveRef.current, spec, lang); }, [lang, ready]);

  // a piece nobody can see stops drawing (it keeps its last frame)
  useEffect(() => {
    if (!ready || !riveRef.current) return;
    if (playing) { riveRef.current.play(); return; }
    const tmr = setTimeout(() => riveRef.current?.pause(), 700); // time for the first frame / the fade
    return () => clearTimeout(tmr);
  }, [playing, ready]);

  // touch screens have no hover: a tap toggles the hover-driven state instead
  const onPointerDown = (e: ReactPointerEvent) => {
    if (!spec.tapToggle || e.pointerType === "mouse") return;
    const b = riveRef.current?.viewModelInstance?.boolean(spec.tapToggle);
    if (b) b.value = !b.value;
  };

  return (
    <canvas
      ref={canvasRef}
      onPointerDown={interactive ? onPointerDown : undefined}
      className={`block w-full h-full transition-opacity duration-500 ${ready ? "opacity-100" : "opacity-0"} ${interactive ? "touch-pan-y" : "pointer-events-none"} ${className}`}
      aria-label={spec.title[lang]}
      role="img"
    />
  );
}

function applyStrings(r: any, spec: RiveSpec, lang: "en" | "es") {
  const vmi = r.viewModelInstance;
  if (!vmi || !spec.strings) return;
  for (const [name, v] of Object.entries(spec.strings)) {
    const s = vmi.string(name);
    if (s) s.value = v[lang];
  }
}

// eyes follow the cursor anywhere on the page, smoothed; idles while off screen
function followCursor(canvas: HTMLCanvasElement, r: any, reach: number) {
  const vmi = r.viewModelInstance;
  const lx = vmi?.number("lookX"), ly = vmi?.number("lookY");
  if (!lx || !ly) return () => {};
  const clamp = (v: number) => Math.max(-1, Math.min(1, v));
  let tx = 0, ty = 0, x = 0, y = 0, raf = 0;
  const aim = (e: PointerEvent) => {
    const b = canvas.getBoundingClientRect();
    tx = clamp((e.clientX - (b.left + b.width / 2)) / reach);
    ty = clamp((e.clientY - (b.top + b.height / 2)) / reach);
  };
  const rest = () => { tx = ty = 0; };
  const tick = () => {
    x += (tx - x) * 0.12; y += (ty - y) * 0.12;
    if (Math.abs(x - lx.value) > 1e-3 || Math.abs(y - ly.value) > 1e-3) { lx.value = x; ly.value = y; }
    raf = requestAnimationFrame(tick);
  };
  window.addEventListener("pointermove", aim, { passive: true });
  document.documentElement.addEventListener("pointerleave", rest);
  raf = requestAnimationFrame(tick);
  return () => {
    cancelAnimationFrame(raf);
    window.removeEventListener("pointermove", aim);
    document.documentElement.removeEventListener("pointerleave", rest);
  };
}
