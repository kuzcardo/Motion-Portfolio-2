import { motion, AnimatePresence } from "motion/react";
import { useState, useEffect } from "react";
import { createPortal } from "react-dom";
import { Play, X } from "lucide-react";
import { useLanguage } from "../context/LanguageContext";

const REEL_ID = "zYzLro-d5jo"; // Demo Reel Santiago Lacuara (16:9)

/** "Watch reel" pill for the hero + the modal that plays the demo reel. */
export default function ReelButton({ delay = 0 }: { delay?: number }) {
  const { language } = useLanguage();
  const [open, setOpen] = useState(false);
  const label = language === "es" ? "Ver Demo Reel" : "Watch Demo Reel";

  useEffect(() => {
    if (!open) return;
    window.dispatchEvent(new CustomEvent("toggleNavbar", { detail: true }));
    document.body.style.overflow = "hidden";
    const onKey = (e: KeyboardEvent) => { if (e.key === "Escape") setOpen(false); };
    window.addEventListener("keydown", onKey);
    return () => {
      window.removeEventListener("keydown", onKey);
      document.body.style.overflow = "";
      window.dispatchEvent(new CustomEvent("toggleNavbar", { detail: false }));
    };
  }, [open]);

  return (
    <>
      <motion.button
        type="button"
        onClick={() => setOpen(true)}
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay, duration: 0.8, ease: [0.22, 1, 0.36, 1] }}
        className="reel-btn cursor-grow pointer-events-auto group inline-flex items-center gap-3 rounded-full pl-2 pr-5 py-2 bg-black/75 border border-white/20 hover:border-[var(--accent-ink)] backdrop-blur-md transition-colors"
      >
        <span className="flex items-center justify-center w-8 h-8 rounded-full bg-amber-400 text-black transition-transform duration-300 group-hover:scale-110">
          <Play size={14} fill="currentColor" className="ml-0.5" />
        </span>
        <span className="text-[10px] md:text-[11px] font-grotesk font-medium uppercase tracking-[0.35em] text-white">
          {label}
        </span>
      </motion.button>

      {createPortal(
        <AnimatePresence>
          {open && (
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setOpen(false)}
              className="fixed inset-0 z-50 flex items-center justify-center p-4 md:p-12 bg-black/85 backdrop-blur-sm"
              role="dialog"
              aria-modal="true"
              aria-label={label}
            >
              <motion.div
                initial={{ scale: 0.95, opacity: 0, y: 20 }}
                animate={{ scale: 1, opacity: 1, y: 0 }}
                exit={{ scale: 0.95, opacity: 0, y: 20 }}
                onClick={(e) => e.stopPropagation()}
                className="relative w-full max-w-6xl"
              >
                <button
                  onClick={() => setOpen(false)}
                  className="absolute -top-12 right-0 text-white/80 hover:text-white bg-black/60 hover:bg-black/80 backdrop-blur p-2 rounded-full transition-colors"
                  aria-label={language === "es" ? "Cerrar" : "Close"}
                >
                  <X size={22} />
                </button>
                <div className="aspect-video w-full rounded-2xl overflow-hidden bg-[#111] border border-white/10 shadow-2xl">
                  <iframe
                    className="w-full h-full"
                    src={`https://www.youtube.com/embed/${REEL_ID}?rel=0&autoplay=1&playsinline=1`}
                    title="Demo Reel — Santiago Lacuara"
                    frameBorder="0"
                    allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                    allowFullScreen
                  />
                </div>
              </motion.div>
            </motion.div>
          )}
        </AnimatePresence>,
        document.body
      )}
    </>
  );
}
