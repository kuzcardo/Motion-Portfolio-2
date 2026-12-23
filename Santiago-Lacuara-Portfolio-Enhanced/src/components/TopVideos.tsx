import { useEffect, useState, type CSSProperties } from "react";
import { createPortal } from "react-dom";
import { AnimatePresence, motion } from "motion/react";
import { Play } from "lucide-react";
import { useLanguage } from "../context/LanguageContext";
import { horizontalIds, isFile, posterOf, topVideos } from "../data/projects";
import FullPlayer, { nameOf } from "./FullPlayer";

const RATIO = { h: 16 / 9, v: 9 / 16, empty: 4 / 5 };
const ratioOf = (id: string | null) => (!id ? RATIO.empty : horizontalIds.has(id) ? RATIO.h : RATIO.v);

/** Cover that plays without sound under the mouse; a click opens the video with audio. */
function Card({ id, onOpen }: { id: string; onOpen: () => void }) {
  const [on, setOn] = useState(false);
  const hover = (v: boolean) => { if (isFile(id) && window.matchMedia("(hover: hover)").matches) setOn(v); };
  return (
    <button type="button" className="top-card" onClick={() => { setOn(false); onOpen(); }} aria-label={`Play ${nameOf(id)}`}
      onMouseEnter={() => hover(true)} onMouseLeave={() => hover(false)}>
      <img src={posterOf(id)} alt="" loading="lazy" />
      {on && <video src={id} muted loop playsInline autoPlay />}
      <span className="top-card__play" aria-hidden><Play size={18} fill="currentColor" /></span>
    </button>
  );
}

export default function TopVideos() {
  const { t } = useLanguage();
  const [open, setOpen] = useState<string | null>(null);
  // the phone's back button closes the video instead of leaving the site
  const show = (id: string) => { window.history.pushState({ player: true }, ""); setOpen(id); };
  useEffect(() => {
    if (!open) return;
    const onPop = () => setOpen(null);
    const bar = (hide: boolean) => window.dispatchEvent(new CustomEvent("toggleNavbar", { detail: hide }));
    window.addEventListener("popstate", onPop);
    document.body.style.overflow = "hidden";
    bar(true);
    return () => { window.removeEventListener("popstate", onPop); document.body.style.overflow = ""; bar(false); };
  }, [open]);

  // widths follow each video's shape, so vertical and horizontal ones end up the same height
  const total = topVideos.reduce((sum, id) => sum + ratioOf(id), 0);
  return (
    <section id="top" className="relative py-20 md:py-28 px-6 md:px-12">
      <div className="max-w-screen-xl mx-auto">
        <span className="text-[10px] font-grotesk font-medium uppercase tracking-[0.6em] mb-4 block" style={{ color: "var(--accent-ink)" }}>{t("top.label")}</span>
        <h2 className="text-4xl md:text-6xl font-display font-bold uppercase tracking-tighter leading-[0.95] mb-10 md:mb-14">{t("top.title")}</h2>
        <ol className="top-list" style={{ "--sum": total } as CSSProperties}>
          {topVideos.map((id, i) => (
            <motion.li key={i} style={{ "--r": ratioOf(id) } as CSSProperties}
              initial={{ opacity: 0, y: 30 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true, margin: "-60px" }}
              transition={{ duration: 0.7, delay: i * 0.1, ease: [0.22, 1, 0.36, 1] }}>
              <div className={`top-frame ${id ? "" : "is-empty"}`}>
                {id ? <Card id={id} onOpen={() => show(id)} /> : (
                  <div className="top-empty">
                    <svg className="tl-card__stroke" aria-hidden><rect x="0.75" y="0.75" rx="20" ry="20" /></svg>
                    <b className="font-display stroke-text" aria-hidden>{i + 1}</b>
                  </div>
                )}
              </div>
              <p className="top-name font-grotesk">
                <span style={{ color: "var(--accent-ink)" }}>{String(i + 1).padStart(2, "0")}</span>
                <span className={id ? "" : "text-white/60"}>{id ? nameOf(id) : t("top.soon")}</span>
              </p>
            </motion.li>
          ))}
        </ol>
      </div>
      {createPortal(
        <AnimatePresence>
          {open && <FullPlayer key={open} id={open} horizontal={horizontalIds.has(open)} shared={false} onClose={() => window.history.back()} />}
        </AnimatePresence>, document.body)}
    </section>
  );
}
