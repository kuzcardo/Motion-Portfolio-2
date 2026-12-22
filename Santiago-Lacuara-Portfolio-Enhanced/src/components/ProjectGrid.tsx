import { motion, AnimatePresence, useScroll, useTransform, useMotionValueEvent, type MotionValue } from "motion/react";
import { useState, useEffect, useRef } from "react";
import { useLanguage } from "../context/LanguageContext";
import { X, Lock, MousePointerClick, Hand, Share2, Check, RectangleHorizontal, RectangleVertical } from "lucide-react";
import RivePiece, { type RiveSpec } from "./RivePiece";

interface Project {
  id: number;
  title: string;
  category: string;
  image?: string; // optional: cards without an image show a typographic cover
  videos?: string[]; // YouTube video IDs
  requestAccess?: boolean; // not clickable: visitors ask by email for access to a private Drive
  rive?: RiveSpec[]; // interactive pieces: the modal shows live Rive canvases instead of videos
  subs?: SubCategory[]; // tabs inside the modal ("All" + one per sub-category)
}

interface SubCategory { key: string; title: { en: string; es: string }; videos: string[] }

const uniq = (...lists: string[][]) => [...new Set(lists.flat())];

// Description + tools shown on the right side of each card
const BASE = ["After Effects", "Premiere Pro"];
// extra scroll (in viewport heights) after the last card so it rests in focus
const STACK_TAIL = 0.35;
const details: Record<number, { en: string; es: string; tags: string[] }> = {
  2: { en: "Type that moves with rhythm and intention. Every word is timed to the voice and the music, with weight, speed and spacing that follow the emotion of the script, so the message lands even with the sound off. Ideal for quotes, podcasts, ads and launch teasers.",
       es: "Tipografía que se mueve con ritmo e intención. Cada palabra está sincronizada con la voz y la música, con peso, velocidad y espaciado que siguen la emoción del guion, para que el mensaje llegue incluso sin sonido. Ideal para frases, podcasts, anuncios y teasers de lanzamiento.",
       tags: [...BASE, "Illustrator"] },
  3: { en: "Clean, Dan Koe–style animation: few elements, precise timing and plenty of negative space. Simple shapes, a restrained palette and smooth easing keep all the attention on the idea, perfect for creators, educational content and brands that want to look calm and premium.",
       es: "Animación limpia al estilo Dan Koe: pocos elementos, timing preciso y mucho espacio negativo. Formas simples, una paleta contenida y curvas de animación suaves mantienen toda la atención en la idea; perfecta para creadores, contenido educativo y marcas que quieren verse calmas y premium.",
       tags: [...BASE] },
  4: { en: "Content built for Reels, TikTok and Shorts: ads for brands like Cashea, Mercado Libre, Corona and Addnice, AI-generated videos finished with motion design, and story-driven explainers animated scene by scene. Fast hooks in the first second, captions, sound design and clean voice-overs, so people watch until the end.",
       es: "Contenido pensado para Reels, TikTok y Shorts: anuncios para marcas como Cashea, Mercado Libre, Corona y Addnice, videos generados con IA y terminados con motion design, y explainers con narrativa animados escena por escena. Ganchos rápidos en el primer segundo, subtítulos, diseño sonoro y voces limpias, para que la gente mire hasta el final.",
       tags: [...BASE, "Illustrator", "Photoshop", "ElevenLabs", "Higgsfield", "Runway", "Seedream", "Remotion", "Magnific", "Claude Code"] },
  6: { en: "Logo reveals and brand intros that give an identity its first heartbeat. I study the shapes and the personality of the brand to build an animation that feels like it, with versions for intros, outros, socials and presentations, so the logo moves the same way everywhere.",
       es: "Revelados de logo e intros de marca que le dan a una identidad su primer latido. Estudio las formas y la personalidad de la marca para crear una animación que se sienta propia, con versiones para intros, cierres, redes y presentaciones, así el logo se mueve igual en todos lados.",
       tags: [...BASE] },
  7: { en: "Interface animation and product showcases for apps, websites and SaaS platforms. I take real screens and turn them into clear, smooth demos — onboarding flows, feature launches and dashboard walkthroughs — that show how the product feels, not just how it looks.",
       es: "Animación de interfaces y showcases de producto para apps, sitios web y plataformas SaaS. Tomo pantallas reales y las convierto en demos claras y fluidas —onboardings, lanzamientos de funciones y recorridos de dashboards— que muestran cómo se siente el producto, no solo cómo se ve.",
       tags: [...BASE] },
  8: { en: "Looping, generative backgrounds for screens, events, stages and live streams. Organic shapes, light and texture that move continuously without distracting, designed to loop seamlessly and to match the colours and the mood of each brand or show.",
       es: "Fondos generativos en loop para pantallas, eventos, escenarios y transmisiones en vivo. Formas orgánicas, luz y textura que se mueven todo el tiempo sin distraer, diseñadas para repetirse sin cortes y para acompañar los colores y el clima de cada marca o show.",
       tags: [...BASE] },
  9: { en: "Longer edits — YouTube videos, interviews, podcasts and event recaps. I shape the story in the edit, find the pace, clean up the audio and add motion graphics and sound design. These projects are client work protected by copyright and confidentiality agreements, so they aren't public: request access and I'll share the private Drive folder with you.",
       es: "Ediciones largas: videos de YouTube, entrevistas, podcasts y resúmenes de eventos. Armo la historia en la edición, encuentro el ritmo, limpio el audio y sumo motion graphics y diseño sonoro. Estos proyectos son trabajos para clientes protegidos por derechos de autor y acuerdos de confidencialidad, por eso no son públicos: pedí acceso y te comparto la carpeta privada de Drive.",
       tags: [...BASE, "ElevenLabs"] },
  11: { en: "Motion you can play with. I design and animate interactive pieces in Rive — buttons, selectors and characters with state machines that react to hover, clicks and taps — ready to drop into websites and apps as tiny, sharp files that run in real time.",
        es: "Motion para jugar. Diseño y animo piezas interactivas en Rive —botones, selectores y personajes con state machines que reaccionan al mouse, a los clicks y al toque— listas para sumar a webs y apps como archivos livianos y nítidos que corren en tiempo real.",
        tags: ["Rive", "State Machines", "Data Binding", "Web Runtime"] },
};

const SOCIAL_SUBS: SubCategory[] = [
  { key: "ads", title: { en: "Commercials", es: "Comerciales" }, videos: ["5wCe-o8G3Sw", "3BxmxXZetrQ", "WhpoBDGP3Nc", "_vw2Ws0V5k8", "ScWMtJoviDk", "sgKGJz_Nrbw", "YrATij0ilZY", "c8RDT3T0qNY", "rmQQdkXtuTE", "U6O9YYA4-3c"] },
  { key: "ai", title: { en: "AI Gen", es: "Generado con IA" }, videos: ["ictQAlYS0MU", "FNh6MTrWGWc", "VOx9DeAi1rg", "U57Bh14GLQk", "BXKrqcyz-pk", "BHAjy1JD5ZM", "6-GJIqHH7wg", "c8RDT3T0qNY", "rmQQdkXtuTE", "ZsfVYNSwr4A", "LfhWfHBPOMU", "A8VsAxeQFkI", "U6O9YYA4-3c"] },
  { key: "narrative", title: { en: "Narrative & Explainers", es: "Narrativa y Explainers" }, videos: ["ictQAlYS0MU", "FNh6MTrWGWc", "VOx9DeAi1rg", "U57Bh14GLQk", "BXKrqcyz-pk", "BHAjy1JD5ZM", "Sq8HyEhXAYM", "ZFhZstN-gV0", "rYUx7LVM_iw", "6-GJIqHH7wg", "-dff63avEx8", "eo6fX_9n2dQ", "S00uE7onk0s", "7o-OslG00po", "eHEoG_OARIE", "SloaggIpNEI", "Ve4P_4IE6ug"] },
];

const projects: Project[] = [
  {
    id: 4,
    title: "Social Media",
    category: "Content",
    image: "/covers/social-media.webp",
    // three former styles merged; a video can sit in two tabs but "All" shows it once
    subs: SOCIAL_SUBS,
    videos: uniq(...SOCIAL_SUBS.map((x) => x.videos)),
  },
  {
    id: 7,
    title: "UX UI & SaaS",
    category: "Interface",
    image: "/covers/ux-ui.webp",
    videos: ["/videos/spotify-saas-horizontal.mp4", "/videos/spotify-saas-vertical.mp4", "/videos/pinterest-saas-horizontal.mp4", "/videos/pinterest-saas-vertical.mp4", "09rOZHMihbc", "ajPRSX3PAgk", "8N2LEo9ysXc", "F40p_FA9BnU", "x4VkU7qg_LQ"]
  },
  {
    id: 11,
    title: "Interactive Motion",
    category: "Interactive",
    rive: [
      {
        key: "octopus", src: "/rive/criaturas.riv", artboard: "Octopus", stateMachine: "OctoSM",
        title: { en: "Octopus", es: "Pulpo" },
        hint: { en: "Hover · click for color", es: "Pasá el mouse · click: color" },
        fit: "cover", aspect: "4 / 3", look: 380,
      },
      {
        key: "dragon", src: "/rive/criaturas.riv", artboard: "Dragon", stateMachine: "DragonSM",
        title: { en: "Dragon", es: "Dragón" },
        hint: { en: "Hover · click for fire", es: "Pasá el mouse · click: fuego" },
        fit: "cover", aspect: "4 / 3", look: 380,
      },
      {
        key: "style-dial", src: "/rive/site-motion.riv", artboard: "StyleDial", stateMachine: "DialSM",
        title: { en: "Style Dial", es: "Selector de estilos" },
        hint: { en: "Hover the dial · click a style", es: "Pasá el mouse · elegí un estilo" },
      },
      {
        key: "reel-button", src: "/rive/site-motion.riv", artboard: "ReelButton", stateMachine: "ReelSM",
        title: { en: "Demo Reel Button", es: "Botón Demo Reel" },
        hint: { en: "Hover · click", es: "Pasá el mouse · hacé click" },
        strings: { label: { en: "WATCH DEMO REEL", es: "VER DEMO REEL" } },
      },
      {
        key: "barquito", src: "/rive/barquito.riv", artboard: "Boat_Scene", stateMachine: "State Machine 1",
        title: { en: "Little Boat", es: "Barquito" },
        hint: { en: "Hover the boat", es: "Pasá el mouse por el bote" },
        tapToggle: "isRowing", fit: "cover",
      },
    ],
  },
  {
    id: 6,
    title: "Logo & Brand Intros",
    category: "Branding",
    image: "/covers/logo-animation.webp",
    videos: ["YOyoXkFTp50", "gKfQuRYIzS0", "36Zd44weTmA", "4YD__Ie-ghY", "Ua3sqZmoKrQ", "eOTPjy-Fow8", "rZVFAHm61UM", "DOMCyp-lHq0", "bBcI5DwbNrw", "s0AvuRQP16M"]
  },
  {
    id: 2,
    title: "Kinetic Typography",
    category: "Typography",
    image: "/covers/kinetic.webp",
    videos: ["Rc0yG9p9-ns", "PpMRNkPnA6o", "LuYrlKh2_Lo"]
  },
  {
    id: 3,
    title: "Minimalist",
    category: "Style",
    image: "/covers/minimalist.webp",
    videos: ["PTHEPM34wlk", "PgOQ2mEBIFw", "20b8lFZ3I9c", "NTON1b1vmeI"]
  },
  {
    id: 8,
    title: "Dynamic Backgrounds",
    category: "Generative",
    image: "/covers/dynamic.webp",
    videos: ["2_jLrn3C_rk", "PFzDJlHQ35o", "YIgjFZhLYd0", "OJUA6cSnMI8", "-iWsnjFEJu0", "k2wqBYzhlfs", "3AkLAKfi98I"]
  },
  {
    id: 9,
    title: "Long Form",
    category: "Video Editing",
    image: "/covers/long-form.webp",
    // Client work under copyright: no public videos, visitors request access to the Drive by email
    videos: [],
    requestAccess: true
  }
];

// Horizontal (16:9) videos — everything else is a vertical Short (verified against YouTube)
const horizontalIds = new Set(['-dff63avEx8', 'gKfQuRYIzS0', '2_jLrn3C_rk', 'Ua3sqZmoKrQ', '8N2LEo9ysXc', 'eOTPjy-Fow8', 'PpMRNkPnA6o', 'F40p_FA9BnU', 'NTON1b1vmeI', 'zYzLro-d5jo', 'k2wqBYzhlfs', 'ZsfVYNSwr4A', 'LfhWfHBPOMU', 'A8VsAxeQFkI', '/videos/spotify-saas-horizontal.mp4', '/videos/pinterest-saas-horizontal.mp4']);

// Videos hosted on the site (public/videos) instead of YouTube: the id is the file path,
// and the poster is the same name in .jpg
const isFile = (id: string) => id.startsWith("/");
const posterOf = (id: string) => (isFile(id) ? id.replace(/\.mp4$/, ".jpg") : `https://i.ytimg.com/vi/${id}/hqdefault.jpg`);
const fileTitles: Record<string, string> = {
  "/videos/spotify-saas-horizontal.mp4": "Spotify SaaS (horizontal)",
  "/videos/spotify-saas-vertical.mp4": "Spotify SaaS (vertical)",
  "/videos/pinterest-saas-horizontal.mp4": "Pinterest SaaS (horizontal)",
  "/videos/pinterest-saas-vertical.mp4": "Pinterest SaaS (vertical)",
};

// Share links point to the portfolio, not to YouTube: /?v=<key> opens the style with that video on top.
// The key is the YouTube id, or the file name for videos hosted here.
const shareKey = (id: string) => (isFile(id) ? id.replace(/^\/videos\//, "").replace(/\.mp4$/, "") : id);
const shareUrl = (id: string) => `${window.location.origin}/?v=${encodeURIComponent(shareKey(id))}`;
function sharedFromUrl() {
  const key = new URLSearchParams(window.location.search).get("v");
  if (!key) return null;
  for (const project of projects) {
    const id = project.videos?.find((v) => shareKey(v) === key);
    if (id) return { project, id };
  }
  return null;
}
function clearShareUrl() {
  const url = new URL(window.location.href);
  if (!url.searchParams.has("v")) return;
  url.searchParams.delete("v");
  window.history.replaceState(null, "", url);
}

// Projects whose videos are all horizontal (16:9) unless listed otherwise
const horizontalByDefault = new Set<number>([9]);

// Long Form: the button opens the visitor's mail app with a ready-to-send access request
const ACCESS_EMAIL = "santilacuara@gmail.com";
function accessMailto(lang: string) {
  const es = lang === "es";
  const subject = es ? "Solicitud de acceso — Long Form" : "Access request — Long Form";
  const body = es
    ? "Hola Santiago,\n\nVi tu portfolio y me gustaría ver tus trabajos de Long Form. ¿Me podrías dar acceso a la carpeta de Drive?\n\nNombre:\nEmpresa:\n\n¡Gracias!"
    : "Hi Santiago,\n\nI saw your portfolio and would like to see your Long Form work. Could you give me access to the Drive folder?\n\nName:\nCompany:\n\nThanks!";
  return `mailto:${ACCESS_EMAIL}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
}

type Orient = "all" | "v" | "h";

export default function ProjectGrid() {
  const { t, language } = useLanguage();
  // Bilingual project titles (only the ones that differ per language)
  const titleES: Record<string, string> = {
    "Kinetic Typography": "Tipografía Cinética",
    Minimalist: "Minimalista",
    "Social Media": "Redes Sociales",
    "Logo & Brand Intros": "Logos e Intros de Marca",
    "UX UI & SaaS": "UX UI y SaaS",
    "Dynamic Backgrounds": "Fondos Dinámicos",
    "Long Form": "Formato Largo",
    "Interactive Motion": "Motion Interactivo",
  };
  const projTitle = (title: string) =>
    language === "es" ? titleES[title] || title : title;
  // Bilingual category labels
  const catES: Record<string, string> = {
    Animation: "Animación",
    Typography: "Tipografía",
    Style: "Estilo",
    Content: "Contenido",
    Branding: "Marca",
    Interface: "Interfaz",
    Generative: "Generativo",
    "Video Editing": "Edición de Video",
    "AI Video": "Video con IA",
  };
  const projCat = (cat: string) => (language === "es" ? catES[cat] || cat : cat);
  const [selectedProject, setSelectedProject] = useState<Project | null>(null);
  const [sub, setSub] = useState("all"); // active tab inside the modal
  const [fullId, setFullId] = useState<string | null>(null); // phone: video open full screen
  const [orient, setOrient] = useState<Orient>("all"); // vertical / horizontal filter inside the modal
  const [shared, setShared] = useState(false); // the full-screen video came from a share link
  useEffect(() => { setSub("all"); setOrient("all"); }, [selectedProject]);
  useEffect(() => {
    const hit = sharedFromUrl();
    if (!hit) return;
    // wait for the intro loader (1.1s): when it ends it gives the page its scroll back
    const tmr = setTimeout(() => {
      setSelectedProject(hit.project);
      setShared(true);
      setFullId(hit.id);
    }, 1200);
    return () => clearTimeout(tmr);
  }, []);
  const closeFull = () => { setFullId(null); setShared(false); clearShareUrl(); };
  useEffect(() => {
    // Notify Navbar to hide/show
    const event = new CustomEvent('toggleNavbar', { detail: selectedProject !== null });
    window.dispatchEvent(event);

    if (selectedProject) {
      document.body.style.overflow = 'hidden';
    } else {
      document.body.style.overflow = 'unset';
    }
    if (!selectedProject) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== 'Escape') return;
      if (document.querySelector('.yt-full')) return; // the full-screen player closes first
      setSelectedProject(null);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [selectedProject]);

  // Stacking cards. Everything is measured in real pixels from the DOM (never from
  // `vh`): on iPhone the Safari / in-app browser bars change the visible height, so
  // vh-based maths drifted and cards stayed dimmed while on top.
  const stackRef = useRef<HTMLDivElement>(null);
  const { scrollY } = useScroll();
  const isMobile = useIsMobile();
  const [metrics, setMetrics] = useState({ top: 0, slot: 1 });
  useEffect(() => {
    const measure = () => {
      const el = stackRef.current;
      const slot = el?.children[0] as HTMLElement | undefined;
      if (!el || !slot) return;
      const top = Math.round(el.getBoundingClientRect().top + window.scrollY);
      const h = slot.offsetHeight || 1;
      setMetrics((m) => (m.top === top && m.slot === h ? m : { top, slot: h }));
    };
    measure();
    // layout above the stack can change (photo, fonts, timeline) → re-measure
    const ro = new ResizeObserver(measure);
    ro.observe(document.body);
    window.addEventListener("resize", measure);
    return () => { ro.disconnect(); window.removeEventListener("resize", measure); };
  }, []);

  // which card is on top: the next one takes over once it's half-way in
  const [current, setCurrent] = useState(0);
  const [inStack, setInStack] = useState(false);
  const update = (y: number) => {
    const rel = (y - metrics.top) / metrics.slot;
    const i = Math.min(projects.length - 1, Math.max(0, Math.floor(rel + 0.5)));
    setCurrent((prev) => (prev === i ? prev : i));
    const vh = window.innerHeight;
    const stackH = stackRef.current?.offsetHeight ?? 0;
    const on = y + vh * 0.5 > metrics.top && y + vh * 0.6 < metrics.top + stackH;
    setInStack((p) => (p === on ? p : on));
  };
  useMotionValueEvent(scrollY, "change", update);
  useEffect(() => { update(window.scrollY); }, [metrics]);

  const jumpTo = (i: number) => {
    window.scrollTo({ top: metrics.top + i * metrics.slot + 2, behavior: "smooth" });
  };

  const handleProjectClick = (project: Project) => {
    setSelectedProject(project);
  };

  return (
    <section id="work" className="relative pt-24 pb-6 md:py-40 px-4 md:px-12 overflow-x-clip">
      <div className="max-w-screen-2xl mx-auto relative z-10">
        <motion.div
          initial={{ opacity: 0 }}
          whileInView={{ opacity: 1 }}
          viewport={{ once: true }}
          className="mb-16 md:mb-24 flex flex-col sm:flex-row justify-between items-start sm:items-end gap-4"
        >
          <div>
            <span className="text-[10px] font-grotesk font-medium uppercase tracking-[0.5em] block mb-4" style={{ color: "var(--accent-ink)" }}>
              {t('projects.label')}
            </span>
            <h2 className="text-5xl md:text-8xl font-display font-bold uppercase tracking-tighter leading-[0.9]">{t('projects.title')}</h2>
          </div>
          <span className="text-[10px] font-grotesk font-light uppercase tracking-[0.4em] text-white/60">
            <span style={{ color: "var(--accent-ink)" }}>{String(current + 1).padStart(2, "0")}</span> — {String(projects.length).padStart(2, "0")}
          </span>
        </motion.div>

        {/* Stacking cards — each one sticks to the top and the next slides over it */}
        <div ref={stackRef} className="relative lg:pr-[310px] xl:pr-[320px]">
          {projects.map((project, index) => (
            <StackCard
              key={project.id}
              project={project}
              index={index}
              total={projects.length}
              scrollY={scrollY}
              metrics={metrics}
              lite={isMobile}
              isTop={index === current}
              isPast={index < current}
              title={projTitle(project.title)}
              category={language === "es" ? "Estilo" : "Style"}
              viewLabel={t('projects.view')}
              accessLabel={language === "es" ? "Solicitar acceso" : "Request access"}
              accessHref={accessMailto(language)}
              desc={details[project.id]?.[language] ?? ""}
              tags={details[project.id]?.tags ?? []}
              onOpen={() => handleProjectClick(project)}
            />
          ))}
          {/* tail: lets the last cards rest in focus before the stack scrolls away */}
          <div aria-hidden style={{ height: `${STACK_TAIL * 100}vh` }} />
        </div>
      </div>

      <StyleIndex
        titles={projects.map((p) => projTitle(p.title))}
        current={current}
        visible={inStack && !selectedProject && !isMobile}
        label={t('projects.title')}
        onJump={jumpTo}
      />

      {/* Video Modal Popup */}
      <AnimatePresence>
        {selectedProject && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => setSelectedProject(null)}
            className="fixed inset-0 z-50 flex items-center justify-center p-4 md:p-12 bg-black/80 backdrop-blur-sm"
          >
            <motion.div
              initial={{ scale: 0.95, opacity: 0, y: 20 }}
              animate={{ scale: 1, opacity: 1, y: 0 }}
              exit={{ scale: 0.95, opacity: 0, y: 20 }}
              onClick={(e) => e.stopPropagation()}
              className="relative w-full max-w-5xl max-h-[90vh] overflow-y-auto overscroll-contain liquid-glass reel-modal rounded-3xl px-4 pb-6 sm:px-8 sm:pb-8 md:px-12 md:pb-12 border border-white/10 shadow-2xl"
            >
              {/* Sticky so it stays reachable while scrolling long reels */}
              <div className="sticky top-0 z-20 flex justify-end pt-4 md:pt-6 -mb-12 pointer-events-none">
                <button
                  onClick={() => setSelectedProject(null)}
                  className="pointer-events-auto text-white/70 hover:text-white transition-colors bg-black/60 hover:bg-black/80 backdrop-blur p-2 rounded-full"
                  aria-label="Close modal"
                >
                  <X size={24} />
                </button>
              </div>

              <div className="mb-6 md:mb-10 pt-6 md:pt-10 pr-14">
                <span className="text-[10px] font-poppins font-bold uppercase tracking-[0.3em] text-white/50 mb-2 block text-shadow-strong">
                  {language === "es" ? "Estilo" : "Style"}
                </span>
                <h3 className="text-3xl md:text-5xl font-poppins font-bold uppercase tracking-tighter text-shadow-strong">
                  {projTitle(selectedProject.title)}
                </h3>
                {details[selectedProject.id] && (
                  <p className="mt-4 max-w-3xl text-sm md:text-base font-light leading-relaxed text-white/70">
                    {details[selectedProject.id][language]}
                  </p>
                )}
              </div>

              {selectedProject.subs && (
                <div role="tablist" className="sub-tabs -mt-2 mb-6 md:mb-8 flex flex-wrap gap-2">
                  {[{ key: "all", title: { en: "All", es: "Todos" }, videos: selectedProject.videos ?? [] }, ...selectedProject.subs].map((t) => (
                    <button key={t.key} role="tab" aria-selected={sub === t.key} onClick={() => setSub(t.key)}
                      className={`sub-tab cursor-grow rounded-full px-4 py-2 text-[10px] md:text-[11px] font-grotesk font-semibold uppercase tracking-[0.18em] ${sub === t.key ? "is-on" : ""}`}>
                      {t.title[language]}
                      <span className="ml-2 tabular-nums opacity-60">{t.videos.length}</span>
                    </button>
                  ))}
                </div>
              )}

              {selectedProject.rive ? (
                <RiveGallery pieces={selectedProject.rive} lang={language} />
              ) : (() => {
                const vids = selectedProject.subs?.find((x) => x.key === sub)?.videos ?? selectedProject.videos ?? [];
                const isH = (id: string) => horizontalByDefault.has(selectedProject.id) || horizontalIds.has(id);
                const allH = vids.filter(isH);
                const allV = vids.filter((v) => !isH(v));
                // a tab without videos in the chosen shape shows everything instead of an empty grid
                const shape: Orient = (orient === "h" && !allH.length) || (orient === "v" && !allV.length) ? "all" : orient;
                const horiz = shape === "v" ? [] : allH;
                const vert = shape === "h" ? [] : allV;
                return (
                  <>
                    {vids.length > 0 && (
                      <OrientFilter value={shape} onChange={setOrient} total={vids.length} v={allV.length} h={allH.length} lang={language} />
                    )}
                    <div key={`${sub}-${shape}`} className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 grid-flow-row-dense gap-3 md:gap-6">
                      {!vids.length && (
                        <div className="col-span-full py-16 text-center text-[10px] font-grotesk uppercase tracking-[0.4em] text-white/50">
                          {t('projects.soon')}
                        </div>
                      )}
                      {/* horizontals first so rows stay clean; verticals after */}
                      {[...horiz, ...vert].map((videoId, idx) => {
                        const isHorizontal = isH(videoId);
                        const lone = isHorizontal && horiz.length % 2 === 1 && idx === horiz.length - 1;
                        return (
                          <div
                            key={videoId}
                            className={`${isHorizontal ? `aspect-video col-span-2 md:col-span-3 ${lone ? 'lg:col-span-4' : 'lg:col-span-2'}` : 'aspect-[9/16]'} rounded-xl overflow-hidden bg-[#111] border border-white/5 relative group`}
                          >
                            <LiteYouTube id={videoId} title={fileTitles[videoId] ?? `${selectedProject.title} video ${idx + 1}`} onFull={isMobile ? setFullId : undefined} />
                          </div>
                        );
                      })}
                    </div>
                  </>
                );
              })()}
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
      {fullId && <FullPlayer id={fullId} shared={shared} onClose={closeFull} />}
    </section>
  );
}

// true on phones (≤767px). Read once and on resize — never per scroll frame.
function useIsMobile() {
  const q = "(max-width: 767px)";
  const [m, setM] = useState(() => typeof window !== "undefined" && window.matchMedia(q).matches);
  useEffect(() => {
    const mq = window.matchMedia(q);
    const on = () => setM(mq.matches);
    mq.addEventListener("change", on);
    return () => mq.removeEventListener("change", on);
  }, []);
  return m;
}

function StackCard({
  project, index, total, scrollY, metrics, lite, isTop, isPast, title, category, viewLabel, accessLabel, accessHref, desc, tags, onOpen,
}: {
  project: Project; index: number; total: number; scrollY: MotionValue<number>; metrics: { top: number; slot: number };
  lite: boolean; isTop: boolean; isPast: boolean;
  title: string; category: string; viewLabel: string; accessLabel: string; accessHref: string; desc: string; tags: string[]; onOpen: () => void; key?: string | number;
}) {
  const isLast = index === total - 1;
  const locked = !!project.requestAccess;
  // Desktop: from the moment this card lands until the next one covers it, shrink a
  // little and dim — driven by scroll. Mobile ("lite"): nothing runs per frame; the
  // sticky stacking is native (compositor) and the dim is a CSS transition.
  const start = metrics.top + index * metrics.slot;
  const next = start + metrics.slot;
  const end = metrics.top + (total - 1) * metrics.slot;
  const scale = useTransform(scrollY, [start, Math.max(start + 1, end)], [1, isLast ? 1 : 1 - (total - 1 - index) * 0.025]);
  const dim = useTransform(scrollY, [start + metrics.slot * 0.5, next], [0, isLast ? 0 : 0.6]);

  return (
    <div className="sticky top-0 h-[86svh] md:h-[88vh] flex items-start justify-center">
      <motion.div
        style={lite ? { top: `calc(10svh + ${index * 10}px)` } : { scale, top: `calc(12vh + ${index * 14}px)` }}
        onClick={locked ? undefined : onOpen}
        data-card-id={project.id}
        className={`stack-card ${locked ? "" : "cursor-grow cursor-pointer"} group relative origin-top w-full max-w-6xl h-[72svh] md:h-[66vh] rounded-3xl overflow-hidden bg-zinc-900 grid ${locked ? "grid-rows-[18%_1fr]" : "grid-rows-[36%_1fr]"} md:grid-rows-1 md:grid-cols-[1.1fr_1fr] md:shadow-[0_-20px_60px_-20px_var(--card-shadow)]`}
      >
        {/* Left: image */}
        <div className="relative overflow-hidden">
          {project.rive ? (
            <LiveCover spec={project.rive[0]} active={isTop} />
          ) : project.image ? (
            <img
              src={project.image}
              alt={project.title}
              loading="eager"
              decoding="async"
              fetchPriority={index < 2 ? "high" : "low"}
              // mobile: always fully visible — no filter, zoom or fade tied to scroll (iOS runs JS late during momentum scroll)
              className={`stack-card__img absolute inset-0 w-full h-full object-cover transition-[opacity,transform,filter] duration-700 ease-out
                ${isTop ? "md:opacity-100 md:grayscale-0 md:scale-100" : "md:opacity-60 md:grayscale md:scale-105"} md:group-hover:scale-[1.04]`}
              referrerPolicy="no-referrer"
            />
          ) : (
            <div className={`absolute inset-0 card-cover ${isTop ? "is-active" : ""}`}>
              <span className="card-cover__word font-display font-bold uppercase tracking-tighter">
                {project.title === "AI Gen" ? "AI" : "16:9"}
              </span>
            </div>
          )}
        </div>

        {/* Right: info panel */}
        <div className="stack-card__panel relative flex flex-col p-6 md:p-8 xl:p-10 min-h-0">
          <div className="flex items-center gap-3">
            <span className="stack-card__pill px-3 py-1 rounded-full text-[9px] md:text-[10px] font-grotesk font-medium uppercase tracking-[0.25em]">
              {category}
            </span>
            <span className="text-[10px] font-grotesk tracking-[0.3em] text-white/40">
              {String(index + 1).padStart(2, "0")} / {String(total).padStart(2, "0")}
            </span>
          </div>

          <h3 className={`mt-4 md:mt-5 text-3xl ${title.length > 22 ? "md:text-[2rem] xl:text-[2.6rem]" : "md:text-4xl xl:text-5xl"} font-poppins font-bold tracking-tight leading-[1.02]`}>
            {title}
          </h3>
          <p className={`mt-3 md:mt-5 text-[13px] md:text-[15px] font-light leading-relaxed text-white/65 ${locked ? "md:line-clamp-[8]" : "line-clamp-4 md:line-clamp-7"}`}>
            {desc}
          </p>

          <div className="mt-auto pt-5">
            <div className="flex flex-wrap gap-2">
              {tags.map((tag) => (
                <span key={tag} className="stack-card__tag px-3 py-1 rounded-full text-[10px] md:text-[11px] font-grotesk text-white/50">
                  {tag}
                </span>
              ))}
            </div>
            <div className="stack-card__divider my-4 md:my-5" />
            {locked ? (
              <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
                <a
                  href={accessHref}
                  className="cursor-grow inline-flex items-center gap-2 min-h-[44px] px-5 rounded-full text-sm md:text-base font-grotesk font-semibold text-[#1A1612] transition-transform duration-300 hover:scale-[1.03]"
                  style={{ background: "#E9B872" }}
                >
                  <Lock aria-hidden size={16} strokeWidth={2.4} /> {accessLabel}
                </a>
                <span className="text-[11px] md:text-xs font-grotesk text-white/45 select-all">{ACCESS_EMAIL}</span>
              </div>
            ) : (
              <span className="inline-flex items-center gap-2 text-sm md:text-base font-grotesk text-white/90">
                {viewLabel}
                <span aria-hidden className="transition-transform duration-500 group-hover:translate-x-1 group-hover:-translate-y-1" style={{ color: "var(--accent-ink)" }}>↗</span>
              </span>
            )}
          </div>
        </div>

        {/* dashed amber stroke, marching on the card that's on top */}
        <svg className={`stack-card__stroke ${isTop ? "is-top" : ""}`} aria-hidden>
          <rect x="0.75" y="0.75" rx="24" ry="24" />
        </svg>

        {/* dims as the next card slides over */}
        {lite ? (
          <div className={`absolute inset-0 bg-black pointer-events-none z-20 transition-opacity duration-500 ${isPast ? "opacity-60" : "opacity-0"}`} />
        ) : (
          <motion.div style={{ opacity: dim }} className="absolute inset-0 bg-black pointer-events-none z-20" />
        )}
      </motion.div>
    </div>
  );
}

// Lightweight YouTube embed: shows the thumbnail + play button and only loads the
// real player when clicked. Opening a style with 18 videos no longer loads 18 players.
function LiteYouTube({ id, title, onFull }: { id: string; title: string; key?: string | number; onFull?: (id: string) => void }) {
  const [play, setPlay] = useState(false);
  if (play) {
    return (
      <>
      {isFile(id) ? <FileVideo src={id} title={title} /> : (
      <iframe
        className="absolute inset-0 w-full h-full"
        src={`https://www.youtube.com/embed/${id}?rel=0&autoplay=1&playsinline=1`}
        title={title}
        frameBorder="0"
        allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; fullscreen"
        allowFullScreen
      ></iframe>
      )}
      {/* half-way down while playing: the corners belong to the player's own controls */}
      <ShareButton id={id} title={title} className="right-2 top-1/2 -translate-y-1/2" />
      </>
    );
  }
  return (
    <>
    <button
      type="button"
      // phones: open the video full screen instead of playing it in the small tile
      onClick={() => (onFull ? onFull(id) : setPlay(true))}
      aria-label={`Play ${title}`}
      className="cursor-grow group/yt absolute inset-0 w-full h-full"
    >
      <img
        src={posterOf(id)}
        alt=""
        loading="lazy"
        decoding="async"
        className="absolute inset-0 w-full h-full object-cover opacity-80 group-hover/yt:opacity-100 group-hover/yt:scale-105 transition-all duration-500"
      />
      <span className="absolute inset-0 bg-[rgba(0,0,0,0.2)] group-hover/yt:bg-transparent transition-colors" />
    </button>
    <ShareButton id={id} title={title} className="right-2 top-2 md:right-3 md:top-3" />
    </>
  );
}

// In-app browsers (Instagram, LinkedIn…) can block the clipboard API: fall back to the older copy command
async function copyText(text: string) {
  try { await navigator.clipboard.writeText(text); return true; } catch { /* try the fallback */ }
  const el = document.createElement("textarea");
  el.value = text;
  el.readOnly = true;
  el.style.cssText = "position:fixed;top:0;left:0;opacity:0";
  // inside the full-screen element when there is one: nothing outside it can be selected
  (document.fullscreenElement ?? document.body).appendChild(el);
  el.select();
  let ok = false;
  try { ok = document.execCommand("copy"); } catch { /* not supported */ }
  el.remove();
  return ok;
}

/** Shares a link to this video inside the portfolio: the phone's share sheet, or copy on desktop. */
function ShareButton({ id, title, className }: { id: string; title: string; className: string }) {
  const { language } = useLanguage();
  const es = language === "es";
  const [copied, setCopied] = useState(false);
  useEffect(() => {
    if (!copied) return;
    const tmr = setTimeout(() => setCopied(false), 2000);
    return () => clearTimeout(tmr);
  }, [copied]);
  const share = async () => {
    const url = shareUrl(id);
    if (navigator.share && window.matchMedia("(pointer: coarse)").matches) {
      try { await navigator.share({ title: "Santiago Lacuara — Motion Graphics", url }); return; }
      catch (e) { if ((e as Error).name === "AbortError") return; } // closed the sheet: nothing to do
    }
    if (await copyText(url)) setCopied(true);
    else window.prompt(es ? "Copiá el link:" : "Copy the link:", url);
  };
  return (
    <button
      type="button"
      onClick={share}
      aria-label={`${es ? "Compartir" : "Share"} ${title}`}
      title={es ? "Compartir" : "Share"}
      className={`share-btn cursor-grow absolute z-10 flex items-center gap-1.5 rounded-full p-2.5 backdrop-blur ${className}`}
    >
      {copied ? <Check size={16} /> : <Share2 size={16} />}
      <span aria-live="polite" className={copied ? "pr-1 text-[11px] font-grotesk font-semibold whitespace-nowrap" : "sr-only"}>
        {copied ? (es ? "Link copiado" : "Link copied") : ""}
      </span>
    </button>
  );
}

/** All / vertical / horizontal. A shape with no videos in this style stays visible but disabled. */
function OrientFilter({ value, onChange, total, v, h, lang }: {
  value: Orient; onChange: (o: Orient) => void; total: number; v: number; h: number; lang: "en" | "es";
}) {
  const es = lang === "es";
  const options = [
    { key: "all" as const, label: es ? "Todos" : "All", n: total, icon: null },
    { key: "v" as const, label: es ? "Verticales" : "Vertical", n: v, icon: <RectangleVertical size={14} /> },
    { key: "h" as const, label: es ? "Horizontales" : "Horizontal", n: h, icon: <RectangleHorizontal size={14} /> },
  ];
  return (
    <div role="group" aria-label={es ? "Formato" : "Format"} className="orient mb-5 md:mb-6 flex md:inline-flex rounded-full p-1">
      {options.map((o) => (
        <button key={o.key} type="button" aria-pressed={value === o.key} disabled={!o.n} onClick={() => onChange(o.key)}
          className={`orient__opt cursor-grow flex flex-1 md:flex-none items-center justify-center gap-1 md:gap-1.5 rounded-full px-2 md:px-4 py-2 max-[359px]:[&>svg]:hidden text-[11px] md:text-xs font-grotesk font-medium whitespace-nowrap ${value === o.key ? "is-on" : ""}`}>
          {o.icon}
          {o.label}
          <span className="tabular-nums opacity-60">{o.n}</span>
        </button>
      ))}
    </div>
  );
}

/** Player for videos hosted on the site: native controls, starts on click. */
function FileVideo({ src, title, autoPlay = true }: { src: string; title: string; autoPlay?: boolean }) {
  return (
    <video
      className="absolute inset-0 w-full h-full object-contain bg-black"
      src={src}
      poster={posterOf(src)}
      aria-label={title}
      controls
      autoPlay={autoPlay}
      playsInline
      data-file-video
      // one at a time: starting this one pauses the others
      onPlay={(e) => document.querySelectorAll<HTMLVideoElement>("video[data-file-video]").forEach((v) => { if (v !== e.currentTarget) v.pause(); })}
    />
  );
}

/** Phones, and share links on any screen: the video fills the whole screen (true fullscreen where the browser allows it,
 *  e.g. Android; on iPhone a fixed full-viewport player), with a close button. */
function FullPlayer({ id, shared, onClose }: { id: string; shared: boolean; onClose: () => void }) {
  const { language } = useLanguage();
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const el = ref.current;
    let entered = false;
    // from a share link there was no tap yet: browsers refuse full screen and sound until there is one
    if (!shared) el?.requestFullscreen?.().then(() => { entered = true; }).catch(() => {});
    const onChange = () => { if (entered && !document.fullscreenElement) onClose(); };
    const onKey = (e: KeyboardEvent) => { if (e.key === "Escape") { e.stopImmediatePropagation(); onClose(); } };
    document.addEventListener("fullscreenchange", onChange);
    window.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("fullscreenchange", onChange);
      window.removeEventListener("keydown", onKey);
      if (document.fullscreenElement) document.exitFullscreen?.().catch(() => {});
    };
  }, []);
  return (
    <div ref={ref} className="yt-full fixed inset-0 z-[70] bg-black" role="dialog" aria-modal="true">
      {isFile(id) ? <FileVideo src={id} title={fileTitles[id] ?? "Video"} autoPlay={!shared} /> : (
      <iframe
        className="absolute inset-0 w-full h-full"
        src={`https://www.youtube.com/embed/${id}?rel=0&autoplay=${shared ? 0 : 1}&playsinline=1`}
        title="Video"
        frameBorder="0"
        allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; fullscreen"
        allowFullScreen
      />
      )}
      <button
        onClick={onClose}
        className="yt-full__close absolute left-3 z-10 text-white bg-black/60 backdrop-blur p-2.5 rounded-full"
        aria-label={language === "es" ? "Cerrar" : "Close"}
      >
        <X size={22} />
      </button>
      <ShareButton id={id} title={fileTitles[id] ?? "video"} className="yt-full__share left-3 h-[42px] min-w-[42px] justify-center" />
    </div>
  );
}

/**
 * Index of the styles (desktop only). A column of amber pills on the right —
 * always readable; the active style is solid amber, the rest tinted. Click to jump.
 */
function StyleIndex({ titles, current, visible, label, onJump }: {
  titles: string[]; current: number; visible: boolean; label: string; onJump: (i: number) => void;
}) {
  const pad = (n: number) => String(n).padStart(2, "0");
  return (
    <AnimatePresence>
      {visible && (
        <motion.nav
          key="rail"
          aria-label={label}
          initial={{ opacity: 0, x: 24 }}
          animate={{ opacity: 1, x: 0 }}
          exit={{ opacity: 0, x: 24 }}
          transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
          className="style-rail hidden lg:flex fixed right-5 xl:right-8 top-1/2 -translate-y-1/2 z-40 flex-col items-end gap-2"
        >
          {titles.map((title, i) => {
            const on = i === current;
            return (
              <button key={title} onClick={() => onJump(i)} aria-current={on ? "true" : undefined}
                className={`style-rail__pill cursor-grow flex items-center gap-2 whitespace-nowrap rounded-full px-3.5 py-1.5 text-[11px] font-grotesk font-semibold uppercase tracking-[0.16em] ${on ? "is-on" : ""}`}>
                <span className="tabular-nums opacity-70">{pad(i + 1)}</span>
                {title}
              </button>
            );
          })}
        </motion.nav>
      )}
    </AnimatePresence>
  );
}

/**
 * Interactive Motion modal: live Rive pieces with room to breathe — big square
 * stages, wide gaps, and a hint under each one telling people how to play.
 */
function RiveGallery({ pieces, lang }: { pieces: RiveSpec[]; lang: "en" | "es" }) {
  const touch = typeof window !== "undefined" && window.matchMedia("(hover: none)").matches;
  return (
    <div className="grid grid-cols-1 md:grid-cols-2 gap-10 md:gap-12">
      {pieces.map((p, i) => {
        const lone = pieces.length % 2 === 1 && i === pieces.length - 1;
        return (
          <figure key={p.key} className={`m-0 ${lone ? "md:col-span-2 md:justify-self-center md:w-[calc(50%-1.5rem)]" : ""}`}>
            <div className="rive-stage relative aspect-square rounded-2xl overflow-hidden" style={p.aspect ? { aspectRatio: p.aspect } : undefined}>
              <RivePiece spec={p} lang={lang} />
            </div>
            <figcaption className="mt-4 flex items-baseline justify-between gap-4">
              <span className="text-lg md:text-xl font-poppins font-bold tracking-tight">{p.title[lang]}</span>
              <span className="inline-flex items-center gap-1.5 text-[10px] md:text-[11px] font-grotesk uppercase tracking-[0.22em] text-white/50 text-right">
                {touch ? <Hand size={13} aria-hidden /> : <MousePointerClick size={13} aria-hidden />}
                {touch ? (lang === "es" ? "Tocá para jugar" : "Tap to play") : p.hint[lang]}
              </span>
            </figcaption>
          </figure>
        );
      })}
    </div>
  );
}

/** Card cover for Interactive Motion: the first piece playing live (no input),
 *  mounted only once the card gets near the screen. */
function LiveCover({ spec, active }: { spec: RiveSpec; active: boolean }) {
  const { language } = useLanguage();
  const ref = useRef<HTMLDivElement>(null);
  const [near, setNear] = useState(false);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const io = new IntersectionObserver(([e]) => { if (e.isIntersecting) { setNear(true); io.disconnect(); } }, { rootMargin: "100% 0px" });
    io.observe(el);
    return () => io.disconnect();
  }, []);
  return (
    <div ref={ref} className={`rive-cover absolute inset-0 transition-[opacity,filter] duration-700 ${active ? "md:opacity-100" : "md:opacity-60 md:grayscale"}`}>
      <span className="rive-cover__word font-display font-bold uppercase tracking-tighter" aria-hidden>Rive</span>
      {near && <div className="absolute inset-[6%]"><RivePiece spec={spec} lang={language} interactive={false} /></div>}
    </div>
  );
}
