import { useLanguage } from "../context/LanguageContext";

// Design style names (matches the project styles in the grid)
const ITEMS = {
  en: ["Social Media", "AI Gen", "Motion Narrative & Explainers", "UX / UI", "Interactive Motion", "Logo & Brand Intros", "Kinetic Typography", "Minimalist", "Dynamic Backgrounds", "Long Form"],
  es: ["Redes Sociales", "Generado con IA", "Narrativa Animada y Explainers", "UX / UI", "Motion Interactivo", "Logos e Intros de Marca", "Tipografía Cinética", "Minimalista", "Fondos Dinámicos", "Formato Largo"],
};

export default function Marquee() {
  // Repeat the list twice inside each track so the loop is seamless.
  const { language } = useLanguage();
  const items = ITEMS[language];
  const row = [...items, ...items];

  return (
    <section
      aria-hidden
      className="relative py-10 md:py-14 overflow-hidden"
    >
      <div className="marquee">
        <div className="marquee__track">
          {row.map((item, i) => (
            <span key={`a-${i}`} className="flex items-center gap-8">
              <span className="text-3xl md:text-5xl font-display font-light uppercase tracking-tight stroke-text">
                {item}
              </span>
              <span className="text-accent text-xl md:text-2xl" style={{ color: "var(--accent-ink)" }}>
                ✦
              </span>
            </span>
          ))}
        </div>
        <div className="marquee__track" aria-hidden>
          {row.map((item, i) => (
            <span key={`b-${i}`} className="flex items-center gap-8">
              <span className="text-3xl md:text-5xl font-display font-light uppercase tracking-tight stroke-text">
                {item}
              </span>
              <span className="text-xl md:text-2xl" style={{ color: "var(--accent-ink)" }}>
                ✦
              </span>
            </span>
          ))}
        </div>
      </div>
    </section>
  );
}
