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
  isNew?: boolean; // shows a "New" tag next to the title
  subs?: SubCategory[]; // tabs inside the modal ("All" + one per sub-category)
}

export interface SubCategory { key: string; title: { en: string; es: string }; videos: string[] }

const uniq = (...lists: string[][]) => [...new Set(lists.flat())];

// Social Media: [video, date, tabs]. The page sorts it by date, newest first: to add a video, add a line.
const SOCIAL: [id: string, date: string, ...tabs: string[]][] = [
  ["/videos/magallanes-y-drake.mp4", "2026-12-23T19:28", "narrative"],
  ["/videos/la-bomba-del-zar.mp4", "2026-12-23T19:22", "narrative"],
  ["/videos/el-palo-que-midio-la-tierra.mp4", "2026-12-23T19:20", "narrative"],
  ["/videos/amores-prohibidos.mp4", "2026-12-23T16:30", "narrative"],
  ["/videos/apples-new-ceo.mp4", "2026-12-23T16:20", "narrative"],
  ["/videos/tres-anos-de-milei.mp4", "2026-12-23T16:14", "narrative"],
  ["/videos/la-luz-de-la-luna.mp4", "2026-12-23T15:27", "narrative"],
  ["Ve4P_4IE6ug", "2026-12-16", "narrative"],
  ["SloaggIpNEI", "2026-12-09T15:00", "narrative"],
  ["eHEoG_OARIE", "2026-12-09T10:00", "narrative"],
  ["7o-OslG00po", "2026-12-08T21:00", "narrative"],
  ["S00uE7onk0s", "2026-12-08T19:00", "narrative"],
  ["eo6fX_9n2dQ", "2026-12-08T17:00", "narrative"],
  ["-dff63avEx8", "2026-12-01", "narrative"],
  ["BHAjy1JD5ZM", "2026-11-26", "ai", "narrative"],
  ["BXKrqcyz-pk", "2026-11-25T17:59", "ai", "narrative"],
  ["U57Bh14GLQk", "2026-11-25T17:41", "ai", "narrative"],
  ["VOx9DeAi1rg", "2026-11-25T17:08", "ai", "narrative"],
  ["FNh6MTrWGWc", "2026-11-25T17:07", "ai", "narrative"],
  ["ictQAlYS0MU", "2026-11-25T16:27", "ai", "narrative"],
  ["U6O9YYA4-3c", "2026-10-07T14:13", "ads", "ai"],
  ["A8VsAxeQFkI", "2026-10-07T14:12", "ai"],
  ["LfhWfHBPOMU", "2026-10-07T14:11", "ai"],
  ["ZsfVYNSwr4A", "2026-08-30T14:32", "ai"],
  ["rmQQdkXtuTE", "2026-08-30T14:30", "ads", "ai"],
  ["c8RDT3T0qNY", "2026-08-11", "ads", "ai"],
  ["6-GJIqHH7wg", "2026-07-05", "ai", "narrative"],
  ["rYUx7LVM_iw", "2026-05-03", "narrative"],
  ["YrATij0ilZY", "2026-04-13", "ads"],
  ["sgKGJz_Nrbw", "2026-04-11", "ads"],
  ["3BxmxXZetrQ", "2026-04-10T15:03", "ads"],
  ["ZFhZstN-gV0", "2026-04-10T14:55", "narrative"],
  ["Sq8HyEhXAYM", "2026-04-10T14:54", "narrative"],
  ["ScWMtJoviDk", "2026-04-10T13:43", "ads"],
  ["_vw2Ws0V5k8", "2026-04-10T13:42", "ads"],
  ["WhpoBDGP3Nc", "2026-04-10T13:41", "ads"],
];
const social = [...SOCIAL].sort((a, b) => b[1].localeCompare(a[1]));
const inTab = (key: string) => social.filter(([, , ...tabs]) => tabs.includes(key)).map(([id]) => id);

const SOCIAL_SUBS: SubCategory[] = [
  { key: "ads", title: { en: "Commercials", es: "Comerciales" }, videos: inTab("ads") },
  { key: "ai", title: { en: "AI Gen", es: "Generado con IA" }, videos: inTab("ai") },
  { key: "narrative", title: { en: "Narrative & Explainers", es: "Narrativa y Explainers" }, videos: inTab("narrative") },
];

export const projects: Project[] = [
  // The order here is the order on the site
  {
    id: 7,
    title: "UX UI & SaaS",
    category: "Interface",
    image: "/covers/ux-ui.webp",
    videos: ["/videos/quintwell-healthcare-horizontal.mp4", "/videos/quintwell-healthcare-vertical.mp4", "/videos/northkind-healthcare-horizontal.mp4", "/videos/northkind-healthcare-vertical.mp4", "/videos/bbva-saas-horizontal.mp4", "/videos/bbva-saas-vertical.mp4", "/videos/spotify-saas-horizontal.mp4", "/videos/spotify-saas-vertical.mp4", "/videos/pinterest-saas-horizontal.mp4", "/videos/pinterest-saas-vertical.mp4", "/videos/cashea-saas-horizontal.mp4", "/videos/cashea-saas-vertical.mp4", "/videos/arq-saas-horizontal.mp4", "/videos/arq-saas-vertical.mp4", "/videos/clickup-saas-horizontal.mp4", "/videos/clickup-saas-vertical.mp4", "/videos/oscar-health-saas.mp4", "09rOZHMihbc", "ajPRSX3PAgk", "8N2LEo9ysXc", "F40p_FA9BnU", "x4VkU7qg_LQ"]
  },
  {
    id: 12,
    title: "3D Product",
    isNew: true,
    category: "3D",
    image: "/covers/3d-product.webp",
    videos: ["/videos/imax-camera.mp4", "/videos/rolex-no-battery.mp4", "/videos/macbook-pro-inside-out.mp4", "/videos/galaxy-s26-ultra.mp4"]
  },
  {
    id: 4,
    title: "Social Media",
    category: "Content",
    image: "/covers/social-media.webp",
    // three former styles merged; a video can sit in two tabs but "All" shows it once
    subs: SOCIAL_SUBS,
    videos: social.map(([id]) => id),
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
    videos: ["/videos/how-inflation-works.mp4", "/videos/parkinsons-law.mp4", "/videos/how-a-photo-travels.mp4", "/videos/one-day-everything-changes.mp4", "PTHEPM34wlk", "PgOQ2mEBIFw", "20b8lFZ3I9c", "NTON1b1vmeI"]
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
export const horizontalIds = new Set(['-dff63avEx8', 'gKfQuRYIzS0', '2_jLrn3C_rk', 'Ua3sqZmoKrQ', '8N2LEo9ysXc', 'eOTPjy-Fow8', 'PpMRNkPnA6o', 'F40p_FA9BnU', 'NTON1b1vmeI', 'zYzLro-d5jo', 'k2wqBYzhlfs', 'ZsfVYNSwr4A', 'LfhWfHBPOMU', 'A8VsAxeQFkI', '/videos/quintwell-healthcare-horizontal.mp4', '/videos/northkind-healthcare-horizontal.mp4', '/videos/bbva-saas-horizontal.mp4', '/videos/spotify-saas-horizontal.mp4', '/videos/pinterest-saas-horizontal.mp4', '/videos/cashea-saas-horizontal.mp4', '/videos/arq-saas-horizontal.mp4', '/videos/clickup-saas-horizontal.mp4', '/videos/oscar-health-saas.mp4', '/videos/type-beat.mp4', '/videos/macbook-pro-inside-out.mp4', '/videos/rolex-no-battery.mp4']);

// Videos hosted on the site (public/videos) instead of YouTube: the id is the file path,
// and the poster is the same name in .jpg
export const isFile = (id: string) => id.startsWith("/");
// YouTube videos with their own cover here (public/covers/<id>.jpg): on YouTube they only have an automatic frame
const ownCovers = new Set(["3BxmxXZetrQ", "6-GJIqHH7wg", "A8VsAxeQFkI", "LfhWfHBPOMU", "ScWMtJoviDk", "Sq8HyEhXAYM", "U6O9YYA4-3c", "WhpoBDGP3Nc", "YrATij0ilZY", "ZFhZstN-gV0", "ZsfVYNSwr4A", "_vw2Ws0V5k8", "c8RDT3T0qNY", "eo6fX_9n2dQ", "rYUx7LVM_iw", "rmQQdkXtuTE", "sgKGJz_Nrbw"]);
export const posterOf = (id: string) =>
  isFile(id) ? id.replace(/\.mp4$/, ".jpg") : ownCovers.has(id) ? `/covers/${id}.jpg` : `https://i.ytimg.com/vi/${id}/hqdefault.jpg`;
// Photos inside these videos whose licence asks for a credit
export const photoCredits: Record<string, string> = {
  "/videos/tres-anos-de-milei.mp4": "Foto: Gobierno Argentino, CC BY 4.0 (editada)",
  "/videos/apples-new-ceo.mp4": "Photo: © European Union 2026 – Source: EP",
  "/videos/amores-prohibidos.mp4": "Foto: Anderseidesvik, CC BY-SA 4.0 (editada)",
};
export const fileTitles: Record<string, string> = {
  "/videos/quintwell-healthcare-horizontal.mp4": "Quintwell Healthcare (horizontal)",
  "/videos/quintwell-healthcare-vertical.mp4": "Quintwell Healthcare (vertical)",
  "/videos/northkind-healthcare-horizontal.mp4": "Northkind Healthcare (horizontal)",
  "/videos/northkind-healthcare-vertical.mp4": "Northkind Healthcare (vertical)",
  "/videos/bbva-saas-horizontal.mp4": "BBVA SaaS (horizontal)",
  "/videos/bbva-saas-vertical.mp4": "BBVA SaaS (vertical)",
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
  "/videos/imax-camera.mp4": "IMAX: The Biggest Eye in Cinema",
  "/videos/rolex-no-battery.mp4": "Rolex: No Battery",
  "/videos/macbook-pro-inside-out.mp4": "MacBook Pro: Inside Out",
  "/videos/galaxy-s26-ultra.mp4": "Galaxy S26 Ultra",
  "/videos/la-luz-de-la-luna.mp4": "La luz de la Luna",
  "/videos/flower-in-a-hurricane.mp4": "Flower in a Hurricane",
  "/videos/irresponsables.mp4": "Irresponsables",
  "/videos/only-call-me-when-youre-high.mp4": "Only call me when you're high",
  "/videos/how-inflation-works.mp4": "How Inflation Works",
  "/videos/parkinsons-law.mp4": "Parkinson's Law",
  "/videos/how-a-photo-travels.mp4": "How a Photo Travels",
  "/videos/one-day-everything-changes.mp4": "One Day, Everything Changes",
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
