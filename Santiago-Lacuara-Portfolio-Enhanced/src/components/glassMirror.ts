/**
 * Liquid glass of the navbar. No browser lets us choose what its backdrop shows, so the bar redraws what
 * is behind it in a canvas (text, images and boxes) and a small shader bends that picture like a lens.
 * Dashed lines, the background and anything that keeps moving are left out on purpose: the glass stays
 * clean and has nothing to do while the page is still.
 */
const SKIP = "nav, svg, canvas, video, iframe, script, style, [role=dialog], .grain-overlay, .bg-blobs, .bg-grid-global, .trail-layer, .marquee, .rive-cover, .custom-cursor";
const NEAR = 160; // px around the bar that are kept ready for fast scrolls
const SETTLE_MS = 1300; // keep drawing this long after the last change (reveals, colour fades, the bar sliding in)

const VERT = "attribute vec2 p; void main(){ gl_Position = vec4(p, 0., 1.); }";
// Strong at the rim, where the glass curves; a slow ripple in the middle; each colour bends a bit differently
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
      for (const c of el.children) visit(c);
    };
    for (const c of page.children) visit(c);
  };
  let rewatch = 0;
  const later = () => { clearTimeout(rewatch); rewatch = window.setTimeout(watch, 200); };
  const mo = new MutationObserver((ms) => {
    if (ms.some((m) => !(m.target instanceof Element ? m.target : m.target.parentElement)?.closest(SKIP))) later();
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
  const paintImage = (el: HTMLImageElement, r: DOMRect, cs: CSSStyleDeclaration) => {
    if (!el.complete || new URL(el.currentSrc || el.src, location.href).origin !== location.origin) return;
    const w = el.naturalWidth, h = el.naturalHeight;
    if (!w || !h) return;
    const k = (cs.objectFit === "contain" ? Math.min : Math.max)(r.width / w, r.height / h);
    const dw = cs.objectFit === "fill" ? r.width : w * k, dh = cs.objectFit === "fill" ? r.height : h * k;
    ctx.save();
    box(r, parseFloat(cs.borderTopLeftRadius) || 0);
    ctx.clip();
    ctx.drawImage(el, r.left + (r.width - dw) / 2, r.top + (r.height - dh) / 2, dw, dh);
    const grey = parseFloat(cs.filter.match(/grayscale\(([\d.]+)/)?.[1] ?? "0");
    if (grey > 0.02) {
      ctx.globalCompositeOperation = "saturation";
      ctx.globalAlpha *= grey;
      ctx.fillStyle = "#808080";
      ctx.fillRect(r.left, r.top, r.width, r.height);
    }
    ctx.restore();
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

  let inked = false; // did this frame draw anything besides the plain background?
  const paint = (el: HTMLElement, bar: DOMRect) => {
    const r = el.getBoundingClientRect();
    if (r.bottom < bar.top - 4 || r.top > bar.bottom + 4 || r.right < bar.left || r.left > bar.right) return;
    const cs = styleOf(el);
    if (cs.visibility === "hidden") return;
    const own = stateOf(el);
    if (own.alpha < 0.02) return;
    const radius = cs.borderTopLeftRadius.endsWith("%") ? r.width / 2 : parseFloat(cs.borderTopLeftRadius) || 0;
    enter({ alpha: own.alpha, clips: stateOf(el.parentElement).clips });
    if (!clear(cs.backgroundColor)) { ctx.fillStyle = cs.backgroundColor; box(r, radius); ctx.fill(); inked = true; }
    if (cs.backgroundImage !== "none" && cs.webkitBackgroundClip !== "text") { paintGradient(cs.backgroundImage, r, radius); inked = true; }
    if (el instanceof HTMLImageElement) { paintImage(el, r, cs); inked = true; }
    const edge = parseFloat(cs.borderTopWidth);
    if (edge && cs.borderTopStyle === "solid" && !clear(cs.borderTopColor)) {
      inked = true;
      ctx.strokeStyle = cs.borderTopColor;
      ctx.lineWidth = edge;
      if (parseFloat(cs.borderLeftWidth)) box(r, radius, edge / 2);
      else { ctx.beginPath(); ctx.moveTo(r.left, r.top + edge / 2); ctx.lineTo(r.right, r.top + edge / 2); }
      ctx.stroke();
    }
    ctx.restore();
    let open = false;
    for (const t of el.childNodes) {
      if (t.nodeType !== Node.TEXT_NODE || !(t as Text).data.trim()) continue;
      if (!open) { enter(own); open = inked = true; }
      paintText(t as Text, el, r, cs, el.offsetWidth ? r.width / el.offsetWidth : 1);
    }
    if (open) ctx.restore();
  };

  let shown = ""; // the empty picture that is on screen now, if it is an empty one
  let raf = 0, awakeUntil = performance.now() + 7000, stopped = false;
  const wake = () => {
    awakeUntil = Math.max(awakeUntil, performance.now() + SETTLE_MS);
    if (!raf && !stopped) raf = requestAnimationFrame(frame);
  };
  const frame = (now: number) => {
    raf = now < awakeUntil && !stopped ? requestAnimationFrame(frame) : 0; // still page: no work at all
    if (stopped) return;
    const bar = host.getBoundingClientRect();
    if (!bar.width || bar.bottom <= 0) return;
    const dpr = Math.min(1.5, window.devicePixelRatio || 1); // the lens softens it anyway
    const w = Math.round(bar.width * dpr), h = Math.round(bar.height * dpr);
    if (pic.width !== w || pic.height !== h) { pic.width = out.width = w; pic.height = out.height = h; shown = ""; }
    ctx.setTransform(dpr, 0, 0, dpr, -bar.left * dpr, -bar.top * dpr);
    ctx.globalAlpha = 1;
    const plain = [document.body, document.documentElement].map((e) => styleOf(e).backgroundColor).find((c) => !clear(c)) ?? "#050505";
    ctx.fillStyle = plain;
    ctx.fillRect(bar.left, bar.top, bar.width, bar.height);
    states = new Map();
    inked = false;
    for (const el of list) if (el.isConnected) paint(el, bar);
    const empty = inked ? "" : `${w}x${h} ${plain}`;
    if (empty && empty === shown) return; // nothing behind the bar, same as before
    shown = empty;
    gl.viewport(0, 0, w, h);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, gl.RGB, gl.UNSIGNED_BYTE, pic);
    gl.uniform2f(uSize, bar.width, bar.height);
    gl.uniform1f(uDpr, dpr);
    gl.uniform1f(uStrength, Math.min(110, bar.height * 1.15));
    gl.drawArrays(gl.TRIANGLES, 0, 3);
  };

  watch();
  mo.observe(page, { childList: true, characterData: true, subtree: true });
  const theme = new MutationObserver(wake);
  theme.observe(document.documentElement, { attributes: true, attributeFilter: ["class"] });
  page.addEventListener("load", wake, true); // images that finish loading
  window.addEventListener("scroll", wake, { passive: true });
  window.addEventListener("resize", later);
  document.fonts?.ready.then(() => { texts = new WeakMap(); wake(); });
  raf = requestAnimationFrame(frame);
  return () => {
    stopped = true;
    cancelAnimationFrame(raf);
    clearTimeout(rewatch);
    io?.disconnect();
    mo.disconnect();
    theme.disconnect();
    page.removeEventListener("load", wake, true);
    window.removeEventListener("scroll", wake);
    window.removeEventListener("resize", later);
  };
}
