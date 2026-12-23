// Makes what a shared link shows in WhatsApp, LinkedIn, etc.: one 1200x630 image per video
// (public/og/<key>.jpg) and its YouTube title (src/data/video-titles.json).
// Run it after adding videos: npm run previews   (needs ffmpeg; skips what already exists)
//   npm run previews -- <key>   redoes one, for example after changing its cover
import { execFile } from "node:child_process";
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { promisify } from "node:util";
import { allVideos, horizontalIds, isFile, posterOf, shareKey } from "../src/data/projects.ts";

const run = promisify(execFile);
const TITLES = "src/data/video-titles.json";
const redo = new Set(process.argv.slice(2));
const titles: Record<string, string> = existsSync(TITLES) ? JSON.parse(readFileSync(TITLES, "utf8")) : {};
const tmp = mkdtempSync(join(tmpdir(), "og-"));
mkdirSync("public/og", { recursive: true });

async function download(url: string, to: string) {
  const res = await fetch(url);
  if (!res.ok) return false;
  writeFileSync(to, Buffer.from(await res.arrayBuffer()));
  return true;
}

async function make(id: string) {
  const key = shareKey(id);
  if (!isFile(id) && !titles[id]) {
    const res = await fetch(`https://www.youtube.com/oembed?format=json&url=https://www.youtube.com/watch?v=${id}`);
    if (res.ok) titles[id] = (await res.json()).title.trim();
    else console.warn("no title:", id, res.status);
  }
  const out = `public/og/${key}.jpg`;
  if (existsSync(out) && !redo.has(key)) return;
  const own = posterOf(id).startsWith("/"); // the cover is in this project
  let src = `public${posterOf(id)}`;
  const vertical = !horizontalIds.has(id);
  let crop = "";
  if (!own) {
    src = join(tmp, `${key}.jpg`);
    const yt = (name: string) => download(`https://i.ytimg.com/vi/${id}/${name}.jpg`, src);
    if (vertical && (await yt("oardefault"))) crop = "";
    else if ((await yt("maxresdefault")) || (await yt("hqdefault"))) crop = vertical ? "crop=ih*9/16:ih," : "crop=iw:iw*9/16,";
    else throw new Error("no thumbnail");
  }
  // vertical videos sit whole in the middle of a blurred copy of themselves
  const filter = vertical
    ? `[0]${crop}split[a][b];[a]scale=1200:630:force_original_aspect_ratio=increase,crop=1200:630,gblur=sigma=40,eq=brightness=-0.12[bg];[b]scale=-2:630:flags=lanczos[fg];[bg][fg]overlay=(W-w)/2:0`
    : `[0]${crop}scale=1200:630:force_original_aspect_ratio=increase:flags=lanczos,crop=1200:630`;
  await run("ffmpeg", ["-y", "-v", "error", "-i", src, "-filter_complex", filter, "-frames:v", "1", "-pix_fmt", "yuvj420p", "-q:v", "4", out]);
  console.log("made", out);
}

const queue = allVideos();
let failed = 0;
await Promise.all(Array.from({ length: 5 }, async () => {
  for (let id = queue.shift(); id; id = queue.shift()) {
    try { await make(id); } catch (e) { failed++; console.warn("failed:", id, (e as Error).message); }
  }
}));
writeFileSync(TITLES, JSON.stringify(Object.fromEntries(Object.entries(titles).sort()), null, 2) + "\n");
rmSync(tmp, { recursive: true });
if (failed) process.exitCode = 1;
