import type { RiveSpec } from "../components/RivePiece";

// The portfolio's content. Used by the site and by the build (link previews), so keep it free of React.

export interface Project {
  id: number;
  title: string;
  category: string;
  image?: string; // optional: cards without an image show a typographic cover
  videos?: string[]; // YouTube video IDs
  requestAccess?: boolean; // not clickable: visitors ask by email for access to a private Drive
  rive?: RiveSpec[]; // interactive pieces: the modal shows live Rive canvases instead of videos
  subs?: SubCategory[]; // tabs inside the modal ("All" + one per sub-category)
}

export interface SubCategory { key: string; title: { en: string; es: string }; videos: string[] }

const uniq = (...lists: string[][]) => [...new Set(lists.flat())];

const SOCIAL_SUBS: SubCategory[] = [
  { key: "ads", title: { en: "Commercials", es: "Comerciales" }, videos: ["/videos/galaxy-s26-ultra.mp4", "3BxmxXZetrQ", "WhpoBDGP3Nc", "_vw2Ws0V5k8", "ScWMtJoviDk", "sgKGJz_Nrbw", "YrATij0ilZY", "c8RDT3T0qNY", "rmQQdkXtuTE", "U6O9YYA4-3c"] },
  { key: "ai", title: { en: "AI Gen", es: "Generado con IA" }, videos: ["ictQAlYS0MU", "FNh6MTrWGWc", "VOx9DeAi1rg", "U57Bh14GLQk", "BXKrqcyz-pk", "BHAjy1JD5ZM", "6-GJIqHH7wg", "c8RDT3T0qNY", "rmQQdkXtuTE", "ZsfVYNSwr4A", "LfhWfHBPOMU", "A8VsAxeQFkI", "U6O9YYA4-3c"] },
  { key: "narrative", title: { en: "Narrative & Explainers", es: "Narrativa y Explainers" }, videos: ["/videos/el-palo-que-midio-la-tierra.mp4", "/videos/magallanes-y-drake.mp4", "/videos/la-bomba-del-zar.mp4", "/videos/amores-prohibidos.mp4", "/videos/tres-anos-de-milei.mp4", "/videos/apples-new-ceo.mp4", "/videos/la-luz-de-la-luna.mp4", "ictQAlYS0MU", "FNh6MTrWGWc", "VOx9DeAi1rg", "U57Bh14GLQk", "BXKrqcyz-pk", "BHAjy1JD5ZM", "Sq8HyEhXAYM", "ZFhZstN-gV0", "rYUx7LVM_iw", "6-GJIqHH7wg", "-dff63avEx8", "eo6fX_9n2dQ", "S00uE7onk0s", "7o-OslG00po", "eHEoG_OARIE", "SloaggIpNEI", "Ve4P_4IE6ug"] },
];

export const projects: Project[] = [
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
    videos: ["/videos/spotify-saas-horizontal.mp4", "/videos/spotify-saas-vertical.mp4", "/videos/pinterest-saas-horizontal.mp4", "/videos/pinterest-saas-vertical.mp4", "/videos/cashea-saas-horizontal.mp4", "/videos/cashea-saas-vertical.mp4", "/videos/arq-saas-horizontal.mp4", "/videos/arq-saas-vertical.mp4", "/videos/clickup-saas-horizontal.mp4", "/videos/clickup-saas-vertical.mp4", "/videos/oscar-health-saas.mp4", "09rOZHMihbc", "ajPRSX3PAgk", "8N2LEo9ysXc", "F40p_FA9BnU", "x4VkU7qg_LQ"]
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
    videos: ["/videos/type-beat.mp4", "/videos/flower-in-a-hurricane.mp4", "/videos/irresponsables.mp4", "/videos/only-call-me-when-youre-high.mp4", "Rc0yG9p9-ns", "PpMRNkPnA6o", "LuYrlKh2_Lo"]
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
export const horizontalIds = new Set(['-dff63avEx8', 'gKfQuRYIzS0', '2_jLrn3C_rk', 'Ua3sqZmoKrQ', '8N2LEo9ysXc', 'eOTPjy-Fow8', 'PpMRNkPnA6o', 'F40p_FA9BnU', 'NTON1b1vmeI', 'zYzLro-d5jo', 'k2wqBYzhlfs', 'ZsfVYNSwr4A', 'LfhWfHBPOMU', 'A8VsAxeQFkI', '/videos/spotify-saas-horizontal.mp4', '/videos/pinterest-saas-horizontal.mp4', '/videos/cashea-saas-horizontal.mp4', '/videos/arq-saas-horizontal.mp4', '/videos/clickup-saas-horizontal.mp4', '/videos/oscar-health-saas.mp4', '/videos/type-beat.mp4']);

// Videos hosted on the site (public/videos) instead of YouTube: the id is the file path,
// and the poster is the same name in .jpg
export const isFile = (id: string) => id.startsWith("/");
// YouTube videos with their own cover here (public/covers/<id>.jpg): on YouTube they only have an automatic frame
const ownCovers = new Set(["3BxmxXZetrQ", "6-GJIqHH7wg", "A8VsAxeQFkI", "LfhWfHBPOMU", "ScWMtJoviDk", "Sq8HyEhXAYM", "U6O9YYA4-3c", "WhpoBDGP3Nc", "YrATij0ilZY", "ZFhZstN-gV0", "ZsfVYNSwr4A", "_vw2Ws0V5k8", "ai-gen.", "c8RDT3T0qNY", "dynamic.", "eo6fX_9n2dQ", "kinetic.", "logo-animation.", "long-form.", "minimalist.", "motion-narrative.", "rYUx7LVM_iw", "rmQQdkXtuTE", "sgKGJz_Nrbw", "social-media.", "ux-ui."]);
export const posterOf = (id: string) =>
  isFile(id) ? id.replace(/\.mp4$/, ".jpg") : ownCovers.has(id) ? `/covers/${id}.jpg` : `https://i.ytimg.com/vi/${id}/hqdefault.jpg`;
// Photos inside these videos whose licence asks for a credit
export const photoCredits: Record<string, string> = {
  "/videos/tres-anos-de-milei.mp4": "Foto: Gobierno Argentino, CC BY 4.0 (editada)",
  "/videos/apples-new-ceo.mp4": "Photo: © European Union 2026 – Source: EP",
  "/videos/amores-prohibidos.mp4": "Foto: Anderseidesvik, CC BY-SA 4.0 (editada)",
};
export const fileTitles: Record<string, string> = {
  "/videos/spotify-saas-horizontal.mp4": "Spotify SaaS (horizontal)",
  "/videos/spotify-saas-vertical.mp4": "Spotify SaaS (vertical)",
  "/videos/pinterest-saas-horizontal.mp4": "Pinterest SaaS (horizontal)",
  "/videos/pinterest-saas-vertical.mp4": "Pinterest SaaS (vertical)",
  "/videos/cashea-saas-horizontal.mp4": "Cashea SaaS (horizontal)",
  "/videos/cashea-saas-vertical.mp4": "Cashea SaaS (vertical)",
  "/videos/arq-saas-horizontal.mp4": "ARQ SaaS (horizontal)",
  "/videos/arq-saas-vertical.mp4": "ARQ SaaS (vertical)",
  "/videos/clickup-saas-horizontal.mp4": "ClickUp SaaS (horizontal)",
  "/videos/clickup-saas-vertical.mp4": "ClickUp SaaS (vertical)",
  "/videos/oscar-health-saas.mp4": "Oscar Health SaaS",
  "/videos/type-beat.mp4": "Type Beat",
  "/videos/el-palo-que-midio-la-tierra.mp4": "El palo que midió la Tierra",
  "/videos/magallanes-y-drake.mp4": "Magallanes y Drake",
  "/videos/la-bomba-del-zar.mp4": "La Bomba del Zar",
  "/videos/amores-prohibidos.mp4": "Jensen Huang: amores prohibidos",
  "/videos/tres-anos-de-milei.mp4": "Tres años de Milei",
  "/videos/apples-new-ceo.mp4": "Apple's New CEO",
  "/videos/galaxy-s26-ultra.mp4": "Galaxy S26 Ultra",
  "/videos/la-luz-de-la-luna.mp4": "La luz de la Luna",
  "/videos/flower-in-a-hurricane.mp4": "Flower in a Hurricane",
  "/videos/irresponsables.mp4": "Irresponsables",
  "/videos/only-call-me-when-youre-high.mp4": "Only call me when you're high",
};

// Share links point to the portfolio, not to YouTube: /v/<key> opens the style with that video on top.
// The key is the YouTube id, or the file name for videos hosted here. The build writes one page per
// link (see vite.config.ts) so chats and social networks show the video's own title and image.
// "My Current Top 3", in order. null leaves the space empty. preview = short silent clip + .jpg cover, for YouTube videos
export const topVideos: ({ id: string; preview?: string } | null)[] = [
  { id: "/videos/flower-in-a-hurricane.mp4" },
  { id: "/videos/arq-saas-vertical.mp4" },
  { id: "/videos/la-luz-de-la-luna.mp4" },
];

export const shareKey = (id: string) => (isFile(id) ? id.replace(/^\/videos\//, "").replace(/\.mp4$/, "") : id);
export const sharePath = (id: string) => `/v/${encodeURIComponent(shareKey(id))}`;
export const allVideos = () => uniq(...projects.map((p) => p.videos ?? []));

// Projects whose videos are all horizontal (16:9) unless listed otherwise
export const horizontalByDefault = new Set<number>([9]);
