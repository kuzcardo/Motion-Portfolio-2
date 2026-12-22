// Build step: writes dist/v/<key>/index.html for every video. It is the same page as the site, with
// the video's own title and image in the tags that WhatsApp, LinkedIn, X, etc. read (they don't run JS).
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import type { Plugin } from "vite";
import { allVideos, fileTitles, isFile, posterOf, projects, shareKey, sharePath } from "../src/data/projects";

const SITE = "https://santiagolacuaramotiongraphics.vercel.app";
const NAME = "Santiago Lacuara — Motion Graphics";
const esc = (s: string) => s.replace(/&/g, "&amp;").replace(/"/g, "&quot;").replace(/</g, "&lt;").replace(/>/g, "&gt;");

export function sharePages(): Plugin {
  let out = "dist";
  return {
    name: "share-pages",
    apply: "build",
    configResolved(c) { out = join(c.root, c.build.outDir); },
    closeBundle() {
      const home = readFileSync(join(out, "index.html"), "utf8");
      const titles: Record<string, string> = JSON.parse(readFileSync("src/data/video-titles.json", "utf8"));
      const base = home.replace(/\s*<meta property="og:[^>]*>/g, "").replace(/\s*<title>[^<]*<\/title>/, "");
      if (base === home || !base.includes("</head>")) throw new Error("share-pages: index.html changed shape");
      for (const id of allVideos()) {
        const key = shareKey(id);
        const style = projects.find((p) => p.videos?.includes(id))!.title;
        const name = fileTitles[id]?.replace(/ \((horizontal|vertical)\)$/, "") ?? titles[id] ?? style;
        const own = existsSync(`public/og/${key}.jpg`);
        if (!own) this.warn(`no preview image for ${key}: run "npm run previews"`);
        const image = own ? `${SITE}/og/${encodeURIComponent(key)}.jpg` : isFile(id) ? SITE + posterOf(id) : posterOf(id);
        const url = SITE + sharePath(id);
        const tags = [
          `<title>${esc(`${name} — Santiago Lacuara`)}</title>`,
          `<link rel="canonical" href="${url}" />`,
          ...Object.entries({
            "og:site_name": NAME, "og:type": "website", "og:url": url, "og:title": `${name} — Santiago Lacuara`,
            "og:description": `${style} · Motion Graphics`, "og:image": image, "og:image:alt": name,
            ...(own ? { "og:image:width": "1200", "og:image:height": "630" } : {}),
          }).map(([k, v]) => `<meta property="${k}" content="${esc(v)}" />`),
          `<meta name="twitter:card" content="summary_large_image" />`,
        ];
        const dir = join(out, "v", key);
        mkdirSync(dir, { recursive: true });
        writeFileSync(join(dir, "index.html"), base.replace("</head>", () => `  ${tags.join("\n    ")}\n  </head>`));
      }
    },
  };
}
