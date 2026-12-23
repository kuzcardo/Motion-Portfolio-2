import { motion, AnimatePresence } from "motion/react";
import { useState, useEffect } from "react";
import { createPortal } from "react-dom";
import { Play, X } from "lucide-react";
import { useLanguage } from "../context/LanguageContext";

const REEL = "/videos/demo-reel.mp4"; // 16:9, cover next to it as .jpg

// Safari only plays with sound when asked during the click, so not with autoPlay
const start = (v: HTMLVideoElement | null) => { v?.play().catch(() => {}); };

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
        // mask wipe (left → right) + fast box blur clearing up, like an AE reveal
        initial={{ opacity: 0, filter: "blur(18px)", clipPath: "inset(0% 100% 0% 0% round 26px)" }}
        animate={{ opacity: 1, filter: "blur(0px)", clipPath: "inset(0% 0% 0% 0% round 26px)", transitionEnd: { filter: "none", clipPath: "none" } }}
        transition={{ delay, duration: 0.9, ease: [0.22, 1, 0.36, 1], opacity: { delay, duration: 0.25 }, filter: { delay, duration: 0.8, ease: [0.3, 0.45, 0.35, 1] } }}
        className="reel-btn cursor-grow pointer-events-auto group inline-flex items-center gap-4 rounded-full pl-[9px] pr-6"
      >
        <span className="reel-btn__sheen" aria-hidden />
        <svg className="reel-btn__stroke" aria-hidden>
          <rect x="0" y="0" width="100%" height="100%" rx="26" ry="26" />
        </svg>
        <span className="reel-btn__orb shrink-0">
          <svg className="reel-btn__ring" viewBox="0 0 48 48" aria-hidden><circle cx="24" cy="24" r="23" /></svg>
          <span className="reel-btn__play"><Play size={15} fill="currentColor" className="ml-0.5" /></span>
        </span>
        <span className="relative text-[10px] md:text-[11px] font-grotesk font-medium uppercase tracking-[0.35em] text-white">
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
                  <video
                    className="w-full h-full"
                    src={REEL}
                    poster={REEL.replace(".mp4", ".jpg")}
                    aria-label="Demo Reel — Santiago Lacuara"
                    ref={start}
                    controls playsInline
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
