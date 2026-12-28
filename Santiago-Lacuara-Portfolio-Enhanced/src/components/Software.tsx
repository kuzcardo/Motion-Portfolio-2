import { motion } from "motion/react";
import { useLanguage } from "../context/LanguageContext";
import { logos, type Logo, type LogoId } from "../data/logos";

// Level from 1 to 10 = lit pieces of the bar
const MAIN: { ids: LogoId[]; level: number } = { ids: ["ae"], level: 10 };
const TOOLS: { ids: LogoId[]; level: number }[] = [
  { ids: ["pr"], level: 9 },
  { ids: ["ps"], level: 8 },
  { ids: ["blender"], level: 8 },
  { ids: ["ai"], level: 6 },
  { ids: ["elevenlabs"], level: 6 },
  { ids: ["higgsfield", "magnific", "seedream", "runway"], level: 9 },
  { ids: ["claude", "codex", "antigravity"], level: 9 },
  { ids: ["remotion"], level: 9 },
  { ids: ["clickup"], level: 6 },
  { ids: ["rive"], level: 7 },
  { ids: ["html", "css", "react"], level: 6 },
];
const ALSO: LogoId[] = ["notion", "slack", "frameio"];

const levelKey = (n: number) => (n >= 9 ? "soft.expert" : n === 8 ? "soft.advanced" : "soft.proficient");
const namesOf = (ids: LogoId[]) => ids.map((id) => logos[id].name).join(", ");

function Tile({ id }: { id: LogoId; key?: string }) {
  const { tile, ink, box, d }: Logo = logos[id];
  return (
    <span className="soft-logo" style={{ background: tile }} aria-hidden>
      {box === 0 ? (
        <svg viewBox="0 0 24 24" className="soft-logo__full">
          <rect x="3" y="4" width="18" height="16" fill={ink} />
          <path d={d[0]} fill={tile} />
        </svg>
      ) : (
        <svg viewBox={`0 0 ${box} ${box}`}>{d.map((p, i) => <path key={i} d={p} fill={ink} />)}</svg>
      )}
    </span>
  );
}

function Tool({ ids, level, main }: { ids: LogoId[]; level: number; main?: boolean; key?: string }) {
  const { t } = useLanguage();
  return (
    <motion.li
      initial="off" whileInView="on" viewport={{ once: true, margin: "-40px" }}
      variants={{ off: { opacity: 0, y: 16 }, on: { opacity: 1, y: 0, transition: { duration: 0.6, ease: [0.22, 1, 0.36, 1] } } }}
      className={`soft ${main ? "soft--main" : ""} ${ids.length > 1 ? "soft--group" : ""}`}
    >
      {main && <svg className="tl-card__stroke" aria-hidden><rect x="0.75" y="0.75" rx="20" ry="20" /></svg>}
      <div className="soft__head">
        <span className="soft__logos">{ids.map((id) => <Tile key={id} id={id} />)}</span>
        <span className="soft__name font-poppins">
          {main && <small className="font-grotesk">{t("soft.main")}</small>}
          {namesOf(ids)}
        </span>
        <span className="soft__level font-grotesk">{t(levelKey(level))}</span>
      </div>
      <span className="soft__bar" aria-hidden>
        {Array.from({ length: 10 }, (_, i) => (
          <span key={i}>
            {i < level && (
              <motion.i variants={{ off: { scaleX: 0 }, on: { scaleX: 1, transition: { delay: 0.2 + i * 0.07, duration: 0.25, ease: "easeOut" } } }} />
            )}
          </span>
        ))}
      </span>
    </motion.li>
  );
}

export default function Software() {
  const { t } = useLanguage();
  return (
    <div className="relative z-10 max-w-screen-xl mx-auto mt-24 md:mt-40">
      <span className="text-[10px] font-grotesk font-medium uppercase tracking-[0.6em] mb-4 block" style={{ color: "var(--accent-ink)" }}>{t("soft.label")}</span>
      <h3 className="text-4xl md:text-6xl font-display font-bold uppercase tracking-tighter leading-[0.95] mb-10 md:mb-14">{t("soft.title")}</h3>
      <ul className="soft-list">
        <Tool {...MAIN} main />
        {TOOLS.map((tool) => <Tool key={tool.ids[0]} {...tool} />)}
      </ul>
      <div className="soft-also">
        <span className="font-grotesk text-white/60">{t("soft.also")}</span>
        {ALSO.map((id) => <span key={id} className="soft-also__item font-poppins"><Tile id={id} />{logos[id].name}</span>)}
      </div>
    </div>
  );
}
