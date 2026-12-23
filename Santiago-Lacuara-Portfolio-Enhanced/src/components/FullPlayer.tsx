import { useEffect, useRef, useState, type CSSProperties } from "react";
import { motion } from "motion/react";
import { Maximize, Pause, Play, Volume2, VolumeX, X } from "lucide-react";
import { useLanguage } from "../context/LanguageContext";
import PhotoCredit from "./PhotoCredit";
import { fileTitles, isFile, posterOf } from "../data/projects";
import titles from "../data/video-titles.json";
import ShareButton from "./ShareButton";

export const nameOf = (id: string) => fileTitles[id]?.replace(/ \((horizontal|vertical)\)$/, "") ?? (titles as Record<string, string>)[id] ?? "Video";
const clock = (s: number) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, "0")}`;

/** Phones, and share links on any screen. YouTube videos keep YouTube's controls; the ones
 *  hosted here get a simple bar under the video. Pull down, X, Escape or "back" close it. */
export default function FullPlayer({ id, horizontal, shared, onClose }: {
  id: string; horizontal: boolean; shared: boolean; onClose: () => void; key?: string;
}) {
  const { language } = useLanguage();
  const es = language === "es";
  const name = nameOf(id);
  const poster = `url("${posterOf(id)}")`;
  const file = isFile(id);
  const video = useRef<HTMLVideoElement>(null);
  const close = useRef(onClose);
  close.current = onClose;

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => { if (e.key === "Escape") { e.stopImmediatePropagation(); close.current(); } };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  return (
    <motion.div className="yt-full" role="dialog" aria-modal="true" aria-label={name}
      initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.2 }}>
      <div className="yt-full__bg" style={{ backgroundImage: poster }} aria-hidden />
      <div className="yt-full__head">
        <p className="yt-full__title">{name}</p>
        <ShareButton id={id} title={name} className="yt-full__btn" />
        <button type="button" onClick={onClose} className="yt-full__btn yt-full__close" aria-label={es ? "Cerrar" : "Close"}>
          <X size={22} />
        </button>
      </div>
      <motion.div className="yt-full__stage" drag="y" dragConstraints={{ top: 0, bottom: 0 }} dragElastic={{ top: 0, bottom: 0.7 }}
        onDragEnd={(_, info) => { if (info.offset.y > 110 || info.velocity.y > 700) onClose(); }}>
        <div className="yt-full__frame" style={{ "--r": horizontal ? 16 / 9 : 9 / 16, backgroundImage: poster } as CSSProperties}>
          {file ? <FileStage video={video} src={id} name={name} autoPlay={!shared} /> : (
            <iframe
              src={`https://www.youtube.com/embed/${id}?rel=0&autoplay=${shared ? 0 : 1}&playsinline=1`}
              title={name}
              allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; fullscreen"
              allowFullScreen
            />
          )}
          <PhotoCredit id={id} />
        </div>
      </motion.div>
      {file && <ControlBar video={video} es={es} />}
    </motion.div>
  );
}

type VideoRef = { current: HTMLVideoElement | null };
const toggle = (v: HTMLVideoElement | null) => { if (v) { if (v.paused) v.play().catch(() => {}); else v.pause(); } };

function FileStage({ video, src, name, autoPlay }: { video: VideoRef; src: string; name: string; autoPlay: boolean }) {
  const [playing, setPlaying] = useState(autoPlay);
  useEffect(() => {
    // iPhone may refuse sound right after opening: then the big play button shows up
    if (autoPlay) video.current?.play().catch(() => setPlaying(false));
  }, []);
  return (
    <>
      <motion.video ref={video} src={src} poster={posterOf(src)} aria-label={name} playsInline preload="auto"
        onTap={() => toggle(video.current)} onPlay={() => setPlaying(true)} onPause={() => setPlaying(false)} />
      {!playing && <div className="yt-full__play" aria-hidden><span><Play size={30} fill="currentColor" /></span></div>}
    </>
  );
}

function ControlBar({ video, es }: { video: VideoRef; es: boolean }) {
  const [playing, setPlaying] = useState(false);
  const [muted, setMuted] = useState(false);
  const [time, setTime] = useState(0);
  const [total, setTotal] = useState(0);
  useEffect(() => {
    const v = video.current;
    if (!v) return;
    let raf = 0;
    const read = () => {
      setPlaying(!v.paused); setMuted(v.muted); setTime(v.currentTime);
      if (Number.isFinite(v.duration)) setTotal(v.duration);
    };
    const tick = () => { read(); if (!v.paused) raf = requestAnimationFrame(tick); };
    const onPlay = () => { cancelAnimationFrame(raf); tick(); };
    const events = ["pause", "ended", "seeked", "loadedmetadata", "durationchange", "volumechange"];
    v.addEventListener("play", onPlay);
    events.forEach((e) => v.addEventListener(e, read));
    onPlay();
    return () => {
      cancelAnimationFrame(raf);
      v.removeEventListener("play", onPlay);
      events.forEach((e) => v.removeEventListener(e, read));
    };
  }, []);
  const fullscreen = () => {
    const v = video.current as (HTMLVideoElement & { webkitEnterFullscreen?: () => void }) | null;
    if (v?.requestFullscreen) v.requestFullscreen().catch(() => {});
    else v?.webkitEnterFullscreen?.(); // iPhone
  };
  return (
    <div className="yt-full__bar">
      <button type="button" className="yt-full__btn" onClick={() => toggle(video.current)} aria-label={playing ? (es ? "Pausar" : "Pause") : (es ? "Reproducir" : "Play")}>
        {playing ? <Pause size={20} fill="currentColor" /> : <Play size={20} fill="currentColor" />}
      </button>
      <input type="range" className="yt-full__seek" min={0} max={total || 1} step={0.01} value={time}
        onChange={(e) => { const t = Number(e.target.value); if (video.current) video.current.currentTime = t; setTime(t); }}
        aria-label={es ? "Avance del video" : "Seek"} aria-valuetext={clock(time)}
        style={{ "--p": `${total ? (time / total) * 100 : 0}%` } as CSSProperties} />
      <span className="yt-full__time">{clock(time)} / {clock(total)}</span>
      <button type="button" className="yt-full__btn" onClick={() => { if (video.current) video.current.muted = !muted; }} aria-label={muted ? (es ? "Activar sonido" : "Unmute") : (es ? "Silenciar" : "Mute")}>
        {muted ? <VolumeX size={20} /> : <Volume2 size={20} />}
      </button>
      <button type="button" className="yt-full__btn" onClick={fullscreen} aria-label={es ? "Pantalla completa" : "Full screen"}>
        <Maximize size={18} />
      </button>
    </div>
  );
}
