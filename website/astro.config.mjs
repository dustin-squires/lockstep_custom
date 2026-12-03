// The Lockstep website: landing page and guide, a static site on GitHub Pages
// (smiei.github.io/lockstep). Separate from the app: its own package, its own
// build (.github/workflows/website.yml), nothing shared at runtime.
import fs from "node:fs";
import { defineConfig } from "astro/config";
import starlight from "@astrojs/starlight";

// The site's languages: every src/i18n/<lang>.json (English is the root). A
// language's pages live in src/content/docs/<lang>/; until one is translated,
// Starlight shows the English page with a note.
const words = Object.fromEntries(
  fs
    .readdirSync(new URL("./src/i18n/", import.meta.url))
    .filter((file) => file.endsWith(".json"))
    .map((file) => [file.slice(0, -5), JSON.parse(fs.readFileSync(new URL(`./src/i18n/${file}`, import.meta.url), "utf-8"))]),
);
const others = Object.keys(words).filter((lang) => lang !== "en");
// GoatCounter (repository variable GOATCOUNTER_CODE): counts page views without
// cookies and without storing IP addresses. Unset: no counter at all.
const goatcounter = (process.env.PUBLIC_GOATCOUNTER_CODE ?? "").trim();
if (goatcounter && !/^[a-z0-9-]+$/.test(goatcounter)) throw new Error("GOATCOUNTER_CODE: letters, digits and dashes only");
// Search engine ownership checks (repository variables GOOGLE_SITE_VERIFICATION
// and BING_SITE_VERIFICATION, the content of the meta tag each tool hands out),
// so Google Search Console and Bing Webmaster Tools accept the site and its
// sitemap. Unset: no tag.
const verification = [
  ["google-site-verification", (process.env.PUBLIC_GOOGLE_SITE_VERIFICATION ?? "").trim()],
  ["msvalidate.01", (process.env.PUBLIC_BING_SITE_VERIFICATION ?? "").trim()],
].filter(([, content]) => content);
for (const [name, content] of verification) {
  if (!/^[A-Za-z0-9_-]+$/.test(content)) throw new Error(`${name}: letters, digits, "_" and "-" only`);
}

const group = (key) => ({
  label: words.en.sidebar[key],
  translations: Object.fromEntries(others.map((lang) => [lang, words[lang].sidebar[key]])),
  items: [{ autogenerate: { directory: key } }],
});

export default defineConfig({
  site: "https://smiei.github.io",
  base: "/lockstep",
  integrations: [
    starlight({
      title: "Lockstep",
      description: "A self-hosted Nuzlocke and SoulLink tracker for one to four players.",
      logo: { light: "./public/favicon.svg", dark: "./src/assets/logo-mark.svg", alt: "" },
      favicon: "/favicon.svg",
      defaultLocale: "root",
      locales: {
        root: { label: words.en.language, lang: "en" },
        ...Object.fromEntries(others.map((lang) => [lang, { label: words[lang].language, lang }])),
      },
      social: [{ icon: "github", label: "GitHub", href: "https://github.com/smiei/lockstep" }],
      customCss: [
        "@fontsource/familjen-grotesk/400.css",
        "@fontsource/familjen-grotesk/600.css",
        "@fontsource/familjen-grotesk/700.css",
        "@fontsource/red-hat-mono/400.css",
        "./src/styles/lockstep.css",
      ],
      components: {
        Footer: "./src/components/Footer.astro",
        Hero: "./src/components/Hero.astro",
        SocialIcons: "./src/components/SocialIcons.astro",
        Header: "./src/components/Header.astro",
      },
      sidebar: [
        group("start"),
        // The table of games and what each supports (also linked in the header)
        { slug: "games" },
        group("rules"),
        group("app"),
        group("tracking"),
        group("help"),
      ],
      // A visitor arriving from outside on the English start page whose browser
      // prefers another of the site's languages goes to that language's start
      // page. A language picked on the site (any page reached from another page
      // of it) is remembered and wins over the browser's on later visits, so
      // choosing English in the language menu is never undone.
      head: [
        // The social card for links on Discord, Reddit, Mastodon and in chats:
        // the logo and the tagline on the shell green, no game artwork
        // (public/og.png, rendered from logo-mark.svg).
        ...[
          ["og:image", "https://smiei.github.io/lockstep/og.png"],
          ["og:image:width", "1200"],
          ["og:image:height", "630"],
          ["og:image:alt", "Lockstep, Nuzlocke & SoulLink tracker"],
        ].map(([property, content]) => ({ tag: "meta", attrs: { property, content } })),
        { tag: "meta", attrs: { name: "twitter:image", content: "https://smiei.github.io/lockstep/og.png" } },
        ...verification.map(([name, content]) => ({ tag: "meta", attrs: { name, content } })),
        ...(goatcounter
          ? [{ tag: "script", attrs: { "data-goatcounter": `https://${goatcounter}.goatcounter.com/count`, async: true, src: "https://gc.zgo.at/count.js" } }]
          : []),
        {
          tag: "script",
          content: `(() => {
  const base = "/lockstep/";
  const locales = ${JSON.stringify(others)};
  const first = location.pathname.slice(base.length).split("/")[0];
  const here = locales.includes(first) ? first : "en";
  let fromSite = false;
  try { fromSite = Boolean(document.referrer) && new URL(document.referrer).origin === location.origin; } catch {}
  let saved = null;
  try {
    if (fromSite) localStorage.setItem("lockstep:lang", here);
    saved = localStorage.getItem("lockstep:lang");
  } catch {}
  if (fromSite || (location.pathname !== base && location.pathname !== "/lockstep")) return;
  const go = (lang) => location.replace(base + lang + "/" + location.search + location.hash);
  if (saved) { if (locales.includes(saved)) go(saved); return; }
  for (const tag of navigator.languages || [navigator.language]) {
    const lang = String(tag).slice(0, 2).toLowerCase();
    if (lang === "en") return;
    if (locales.includes(lang)) { go(lang); return; }
  }
})();`,
        },
      ],
      editLink: { baseUrl: "https://github.com/smiei/lockstep/edit/master/website/" },
      lastUpdated: false,
    }),
  ],
});
