/**
 * Liquid glass for browsers that cannot bend their own backdrop (Safari, every iPhone browser, Firefox).
 * Each frame it redraws, in a canvas the size of the bar, what the page has behind the bar (background,
 * boxes, images, lines, text), and a small shader bends that picture with the same lens Chrome uses.
 * Only elements close to the bar are drawn, and nothing runs while the bar is off screen.
 */
const SKIP = "nav, .grain-overlay, [role=dialog], script, style, [data-glass-skip]";
const NEAR = 160; // px around the bar that are kept ready for fast scrolls
const IDLE_MS = 220; // redraw pace while the page is still (only the slow background glow moves)
const BUSY_MS = 60; // same, with something animated behind the bar

const VERT = "attribute vec2 p; void main(){ gl_Position = vec4(p, 0., 1.); }";
// Same formula as lensMap() in LiquidGlass.tsx
const FRAG = `precision highp float;
uniform sampler2D tex; uniform vec2 size; uniform float dpr; uniform float strength;
vec3 soft(vec2 q){
  vec3 c = vec3(0.);
  c += texture2D(tex, (q + vec2(.6, .2)) / size).rgb; c += texture2D(tex, (q + vec2(-.6, -.2)) / size).rgb;
  c += texture2D(tex, (q + vec2(-.2, .6)) / size).rgb; c += texture2D(tex, (q + vec2(.2, -.6)) / size).rgb;
  return c * .25;
}
void main(){
  vec2 q = vec2(gl_FragCoord.x / dpr, size.y - gl_FragCoord.y / dpr);
  float r = min(size.x, size.y) * .5;
  vec2 d = q - clamp(q, vec2(r), size - r);
  float len = max(length(d), .001);
  float bend = pow(min(len / r, 1.), 2.6);
  float calm = 1. - bend;
  vec2 ripple = calm * vec2(.2 * sin(q.x / 46. + q.y / 17.), .24 * sin(q.x / 61. - q.y / 23. + 1.3));
  vec2 off = (-d / len * bend + ripple) * .5 * strength;
  vec3 c = vec3(soft(q + off).r, soft(q + off * .975).g, soft(q + off * .95).b);
  float l = dot(c, vec3(.213, .715, .072));
  gl_FragColor = vec4(clamp(mix(vec3(l), c, 1.25), 0., 1.), 1.);
}`;

type Clip = { r: DOMRect; radius: number };
type State = { alpha: number; clips: Clip[] };
type Run = { s: string; x: number; y: number };

const COLOR = /(?:rgba?|color|oklab|oklch|lab|lch|hsla?)\([^()]*\)/g;
const STOP = /((?:rgba?|color|oklab|oklch|lab|lch|hsla?)\([^()]*\))(?:\s+([\d.]+)%)?/g;
const clear = (c: string) => !c || c === "transparent" || /[,/]\s*0(?:\.0+)?\)$/.test(c) && /rgba|\//.test(c);

/** Starts mirroring into `out`. Returns the stop function, or null when WebGL is not available. */
export function startGlassMirror(host: HTMLElement, out: HTMLCanvasElement): (() => void) | null {
  const gl = out.getContext("webgl", { alpha: false, antialias: false, depth: false, powerPreference: "low-power" });
  const pic = document.createElement("canvas");
  // kept in normal memory: handing a GPU canvas over to WebGL every frame costs Safari far more
  const ctx = pic.getContext("2d", { alpha: false, willReadFrequently: true });
  const page = document.querySelector<HTMLElement>("#root > div");
  if (!gl || !ctx || !page) return null;

  const program = gl.createProgram()!;
  for (const [type, code] of [[gl.VERTEX_SHADER, VERT], [gl.FRAGMENT_SHADER, FRAG]] as const) {
    const s = gl.createShader(type)!;
    gl.shaderSource(s, code);
    gl.compileShader(s);
    gl.attachShader(program, s);
  }
  gl.linkProgram(program);
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) return null;
  gl.useProgram(program);
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
  gl.enableVertexAttribArray(0);
  gl.bindAttribLocation(program, 0, "p");
  gl.vertexAttribPointer(gl.getAttribLocation(program, "p"), 2, gl.FLOAT, false, 0, 0);
  gl.bindTexture(gl.TEXTURE_2D, gl.createTexture());
  for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, k, v);
  const u = (n: string) => gl.getUniformLocation(program, n);
  const uSize = u("size"), uDpr = u("dpr"), uStrength = u("strength");

  // ---- which elements are near the bar (the browser keeps this list, no per-frame search) ----
  const order = new Map<Element, number>();
  const near = new Set<Element>();
  let list: HTMLElement[] = [];
  let io: IntersectionObserver | null = null;
  let styles = new WeakMap<Element, CSSStyleDeclaration>();
  let texts = new WeakMap<Text, { key: string; runs: Run[] }>();
  const watch = () => {
    io?.disconnect();
    order.clear();
    near.clear();
    const bar = host.offsetHeight + 40;
    io = new IntersectionObserver((entries) => {
      for (const e of entries) if (e.isIntersecting) near.add(e.target); else near.delete(e.target);
      list = ([...near] as HTMLElement[]).sort((a, b) => order.get(a)! - order.get(b)!);
      wake();
    }, { rootMargin: `${NEAR}px 0px ${-Math.max(0, window.innerHeight - bar - NEAR)}px 0px` });
    const visit = (el: Element) => {
      if (el.matches(SKIP)) return;
      order.set(el, order.size);
      io!.observe(el);
      if (el.tagName.toLowerCase() !== "svg") for (const c of el.children) visit(c);
    };
    for (const c of page.children) visit(c);
  };
  let rewatch = 0;
  const later = () => { clearTimeout(rewatch); rewatch = window.setTimeout(watch, 200); };
  const mo = new MutationObserver((ms) => {
    if (ms.some((m) => !(m.target as Element).closest?.(SKIP))) later();
  });

  // ---- drawing ----
  const styleOf = (el: Element) => {
    let s = styles.get(el);
    if (!s) styles.set(el, (s = getComputedStyle(el)));
    return s; // live object: always current
  };
  let states = new Map<Element, State>();
  const stateOf = (el: Element | null): State => {
    if (!el || el === page) return { alpha: 1, clips: [] };
    let s = states.get(el);
    if (s) return s;
    const up = stateOf(el.parentElement);
    const cs = styleOf(el);
    const o = parseFloat(cs.opacity);
    const clips = cs.overflowX !== "visible" || cs.overflowY !== "visible";
    s = { alpha: up.alpha * o, clips: clips ? [...up.clips, { r: el.getBoundingClientRect(), radius: parseFloat(cs.borderTopLeftRadius) || 0 }] : up.clips };
    states.set(el, s);
    return s;
  };
  const box = (r: { left: number; top: number; width: number; height: number }, radius: number, inset = 0) => {
    const w = r.width - inset * 2, h = r.height - inset * 2;
    ctx.beginPath();
    ctx.roundRect(r.left + inset, r.top + inset, Math.max(0, w), Math.max(0, h), Math.max(0, Math.min(radius, w / 2, h / 2)));
  };
  const enter = (s: State) => {
    ctx.save();
    ctx.globalAlpha = s.alpha;
    for (const c of s.clips) { box(c.r, c.radius); ctx.clip(); }
  };

  const paintGradient = (css: string, r: DOMRect, radius: number) => {
    if (!css.startsWith("radial-gradient(circle,") && !css.startsWith("radial-gradient(circle ,")) return;
    const g = ctx.createRadialGradient(r.left + r.width / 2, r.top + r.height / 2, 0, r.left + r.width / 2, r.top + r.height / 2, Math.hypot(r.width, r.height) / 2);
    const stops = [...css.matchAll(STOP)];
    stops.forEach((m, i) => g.addColorStop(Math.min(1, m[2] ? Number(m[2]) / 100 : i / Math.max(1, stops.length - 1)), m[1]));
    ctx.fillStyle = g;
    box(r, radius);
    ctx.fill();
  };
  const paintGrid = (cs: CSSStyleDeclaration, r: DOMRect) => {
    const step = parseFloat(cs.backgroundSize) || 118;
    ctx.fillStyle = cs.backgroundImage.match(COLOR)?.[0] ?? "transparent";
    for (let x = r.left; x < r.right; x += step) ctx.fillRect(x, r.top, 1, r.height);
    for (let y = r.top; y < r.bottom; y += step) ctx.fillRect(r.left, y, r.width, 1);
  };
  const paintImage = (el: HTMLElement, r: DOMRect, cs: CSSStyleDeclaration) => {
    let w = 0, h = 0;
    if (el instanceof HTMLImageElement) { if (!el.complete || new URL(el.currentSrc || el.src, location.href).origin !== location.origin) return; w = el.naturalWidth; h = el.naturalHeight; }
    else if (el instanceof HTMLVideoElement) { if (el.readyState < 2) return; w = el.videoWidth; h = el.videoHeight; }
    else { w = (el as HTMLCanvasElement).width; h = (el as HTMLCanvasElement).height; }
    if (!w || !h) return;
    const k = (cs.objectFit === "contain" ? Math.min : Math.max)(r.width / w, r.height / h);
    const dw = cs.objectFit === "fill" ? r.width : w * k, dh = cs.objectFit === "fill" ? r.height : h * k;
    ctx.save();
    box(r, parseFloat(cs.borderTopLeftRadius) || 0);
    ctx.clip();
    ctx.drawImage(el as HTMLImageElement, r.left + (r.width - dw) / 2, r.top + (r.height - dh) / 2, dw, dh);
    const grey = parseFloat(cs.filter.match(/grayscale\(([\d.]+)/)?.[1] ?? "0");
    if (grey > 0.02) {
      ctx.globalCompositeOperation = "saturation";
      ctx.globalAlpha *= grey;
      ctx.fillStyle = "#808080";
      ctx.fillRect(r.left, r.top, r.width, r.height);
    }
    ctx.restore();
  };
  const paintSvg = (svg: SVGSVGElement, r: DOMRect) => {
    const zoom = svg.clientWidth ? r.width / svg.clientWidth : 1;
    for (const n of svg.querySelectorAll<SVGGeometryElement>("path, rect, circle, ellipse, line, polyline")) {
      if (n.closest("defs, mask, clipPath")) continue;
      const cs = styleOf(n);
      const alpha = parseFloat(cs.opacity);
      const m = n.getCTM();
      if (!m || !alpha || cs.visibility === "hidden") continue;
      const fill = clear(cs.fill) || cs.fill === "none" || cs.fill.startsWith("url") ? "" : cs.fill;
      const line = clear(cs.stroke) || cs.stroke === "none" || cs.stroke.startsWith("url") ? "" : cs.stroke;
      if (!fill && !line) continue;
      let path: Path2D;
      if (n.tagName === "path") path = new Path2D(n.getAttribute("d") ?? "");
      else {
        const b = n.getBBox();
        path = new Path2D();
        if (n.tagName === "rect") path.roundRect(b.x, b.y, b.width, b.height, Math.min(parseFloat(cs.rx) || 0, b.width / 2, b.height / 2));
        else if (n.tagName === "circle" || n.tagName === "ellipse") path.ellipse(b.x + b.width / 2, b.y + b.height / 2, b.width / 2, b.height / 2, 0, 0, Math.PI * 2);
        else { path.moveTo(b.x, b.y); path.lineTo(b.x + b.width, b.y + b.height); }
      }
      ctx.save();
      ctx.globalAlpha *= alpha;
      ctx.translate(r.left, r.top);
      ctx.scale(zoom, zoom);
      ctx.transform(m.a, m.b, m.c, m.d, m.e, m.f);
      if (fill) { ctx.fillStyle = fill; ctx.fill(path); }
      if (line) {
        const fixed = cs.vectorEffect === "non-scaling-stroke" ? 1 / (Math.hypot(m.a, m.b) || 1) : 1;
        const own = Number(n.getAttribute("pathLength"));
        const unit = own ? n.getTotalLength() / own : fixed;
        ctx.strokeStyle = line;
        ctx.lineWidth = parseFloat(cs.strokeWidth) * fixed;
        ctx.lineCap = cs.strokeLinecap as CanvasLineCap;
        const dash = cs.strokeDasharray === "none" ? [] : cs.strokeDasharray.split(/[ ,]+/).map((v) => parseFloat(v) * unit);
        if (dash.length && !dash[0]) { ctx.restore(); continue; }
        ctx.setLineDash(dash);
        ctx.lineDashOffset = parseFloat(cs.strokeDashoffset) * unit || 0;
        ctx.stroke(path);
      }
      ctx.restore();
    }
  };
  const spacing = "letterSpacing" in ctx;
  /** Word positions of a text node, measured once and kept relative to its element. */
  const runsOf = (t: Text, el: HTMLElement, r: DOMRect, zoom: number, upper: boolean) => {
    const key = `${t.data}|${el.offsetWidth}|${ctx.font}`;
    const old = texts.get(t);
    if (old?.key === key) return old.runs;
    const runs: Run[] = [];
    const range = document.createRange();
    const ascent = ctx.measureText("H").fontBoundingBoxAscent;
    for (const m of t.data.matchAll(spacing ? /\S+/g : /\S/g)) {
      range.setStart(t, m.index);
      range.setEnd(t, m.index + m[0].length);
      const b = range.getBoundingClientRect();
      if (b.width) runs.push({ s: upper ? m[0].toUpperCase() : m[0], x: (b.left - r.left) / zoom, y: (b.top - r.top) / zoom + ascent });
    }
    texts.set(t, { key, runs });
    return runs;
  };
  const paintText = (t: Text, el: HTMLElement, r: DOMRect, cs: CSSStyleDeclaration, zoom: number) => {
    let fill = cs.getPropertyValue("-webkit-text-fill-color") || cs.color;
    const outline = parseFloat(cs.getPropertyValue("-webkit-text-stroke-width")) || 0;
    if (clear(fill) && !outline) fill = cs.backgroundImage.match(COLOR)?.[1] ?? "";
    ctx.save();
    ctx.translate(r.left, r.top);
    ctx.scale(zoom, zoom);
    ctx.font = `${cs.fontStyle} ${cs.fontWeight} ${cs.fontSize} ${cs.fontFamily}`;
    if (spacing) (ctx as unknown as { letterSpacing: string }).letterSpacing = cs.letterSpacing === "normal" ? "0px" : cs.letterSpacing;
    for (const w of runsOf(t, el, r, zoom, cs.textTransform === "uppercase")) {
      if (!clear(fill)) { ctx.fillStyle = fill; ctx.fillText(w.s, w.x, w.y); }
      if (outline) { ctx.strokeStyle = cs.getPropertyValue("-webkit-text-stroke-color"); ctx.lineWidth = outline; ctx.strokeText(w.s, w.x, w.y); }
    }
    ctx.restore();
  };

  const paint = (el: HTMLElement, bar: DOMRect) => {
    const r = el.getBoundingClientRect();
    if (r.bottom < bar.top - 4 || r.top > bar.bottom + 4 || r.right < bar.left || r.left > bar.right) return;
    const cs = styleOf(el);
    if (cs.visibility === "hidden") return;
    if (el.matches("canvas, video, .marquee__track, .lumi")) busy = true;
    const own = stateOf(el);
    if (own.alpha < 0.02) return;
    const radius = cs.borderTopLeftRadius.endsWith("%") ? r.width / 2 : parseFloat(cs.borderTopLeftRadius) || 0;
    enter({ alpha: own.alpha, clips: stateOf(el.parentElement).clips });
    if (el.tagName.toLowerCase() === "svg") { paintSvg(el as unknown as SVGSVGElement, r); ctx.restore(); return; }
    if (!clear(cs.backgroundColor)) { ctx.fillStyle = cs.backgroundColor; box(r, radius); ctx.fill(); }
    if (el.classList.contains("bg-grid-global")) paintGrid(cs, r);
    else if (cs.backgroundImage !== "none" && cs.webkitBackgroundClip !== "text") paintGradient(cs.backgroundImage, r, radius);
    if (/^(IMG|CANVAS|VIDEO)$/.test(el.tagName)) paintImage(el, r, cs);
    const edge = parseFloat(cs.borderTopWidth);
    if (edge && cs.borderTopStyle !== "none" && !clear(cs.borderTopColor)) {
      ctx.strokeStyle = cs.borderTopColor;
      ctx.lineWidth = edge;
      ctx.setLineDash(cs.borderTopStyle === "dashed" ? [edge * 3, edge * 3] : []);
      if (parseFloat(cs.borderLeftWidth)) box(r, radius, edge / 2);
      else { ctx.beginPath(); ctx.moveTo(r.left, r.top + edge / 2); ctx.lineTo(r.right, r.top + edge / 2); }
      ctx.stroke();
    }
    ctx.restore();
    let open = false;
    for (const t of el.childNodes) {
      if (t.nodeType !== Node.TEXT_NODE || !(t as Text).data.trim()) continue;
      if (!open) { enter(own); open = true; }
      paintText(t as Text, el, r, cs, el.offsetWidth ? r.width / el.offsetWidth : 1);
    }
    if (open) ctx.restore();
  };

  let busy = false;
  let raf = 0, awakeUntil = 0, last = 0, stopped = false;
  const wake = () => { awakeUntil = performance.now() + 700; };
  const frame = (now: number) => {
    if (stopped) return;
    raf = requestAnimationFrame(frame);
    if (now > awakeUntil && now - last < (busy ? BUSY_MS : IDLE_MS)) return;
    last = now;
    const bar = host.getBoundingClientRect();
    if (!bar.width || bar.bottom <= 0) return;
    const dpr = Math.min(1.5, window.devicePixelRatio || 1); // the lens softens it anyway
    const w = Math.round(bar.width * dpr), h = Math.round(bar.height * dpr);
    if (pic.width !== w || pic.height !== h) { pic.width = out.width = w; pic.height = out.height = h; }
    ctx.setTransform(dpr, 0, 0, dpr, -bar.left * dpr, -bar.top * dpr);
    ctx.globalAlpha = 1;
    ctx.fillStyle = [document.body, document.documentElement].map((e) => styleOf(e).backgroundColor).find((c) => !clear(c)) ?? "#050505";
    ctx.fillRect(bar.left, bar.top, bar.width, bar.height);
    states = new Map();
    busy = false;
    for (const el of list) if (el.isConnected) paint(el, bar);
    gl.viewport(0, 0, w, h);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, gl.RGB, gl.UNSIGNED_BYTE, pic);
    gl.uniform2f(uSize, bar.width, bar.height);
    gl.uniform1f(uDpr, dpr);
    gl.uniform1f(uStrength, Math.min(110, bar.height * 1.15));
    gl.drawArrays(gl.TRIANGLES, 0, 3);
  };

  watch();
  mo.observe(page, { childList: true, subtree: true });
  window.addEventListener("scroll", wake, { passive: true });
  window.addEventListener("resize", later);
  document.fonts?.ready.then(() => { texts = new WeakMap(); });
  raf = requestAnimationFrame(frame);
  return () => {
    stopped = true;
    cancelAnimationFrame(raf);
    clearTimeout(rewatch);
    io?.disconnect();
    mo.disconnect();
    window.removeEventListener("scroll", wake);
    window.removeEventListener("resize", later);
  };
}
