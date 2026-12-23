import { useEffect, useState } from "react";
import { Check, Share2 } from "lucide-react";
import { useLanguage } from "../context/LanguageContext";
import { sharePath } from "../data/projects";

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
export default function ShareButton({ id, title, className }: { id: string; title: string; className: string }) {
  const { language } = useLanguage();
  const es = language === "es";
  const [copied, setCopied] = useState(false);
  useEffect(() => {
    if (!copied) return;
    const tmr = setTimeout(() => setCopied(false), 2000);
    return () => clearTimeout(tmr);
  }, [copied]);
  const share = async () => {
    const url = window.location.origin + sharePath(id);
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
      className={`share-btn cursor-grow flex items-center gap-1.5 rounded-full p-2.5 backdrop-blur ${className}`}
    >
      {copied ? <Check size={16} /> : <Share2 size={16} />}
      <span aria-live="polite" className={copied ? "pr-1 text-[11px] font-grotesk font-semibold whitespace-nowrap" : "sr-only"}>
        {copied ? (es ? "Link copiado" : "Link copied") : ""}
      </span>
    </button>
  );
}
