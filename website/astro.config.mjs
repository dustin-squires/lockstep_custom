// The Lockstep website: landing page and guide, a static site on GitHub Pages
// (smiei.github.io/lockstep). Separate from the app: its own package, its own
// build (.github/workflows/website.yml), nothing shared at runtime.
import { defineConfig } from "astro/config";
import starlight from "@astrojs/starlight";

const group = (label, de, directory) => ({ label, translations: { de }, items: [{ autogenerate: { directory } }] });

export default defineConfig({
  site: "https://smiei.github.io",
  base: "/lockstep",
  integrations: [
    starlight({
      title: "Lockstep",
      description: "A self-hosted Nuzlocke and SoulLink tracker for one to four players.",
      logo: { src: "./public/favicon.svg", alt: "" },
      favicon: "/favicon.svg",
      defaultLocale: "root",
      locales: {
        root: { label: "English", lang: "en" },
        de: { label: "Deutsch", lang: "de" },
      },
      social: [{ icon: "github", label: "GitHub", href: "https://github.com/smiei/lockstep" }],
      customCss: [
        "@fontsource/familjen-grotesk/400.css",
        "@fontsource/familjen-grotesk/600.css",
        "@fontsource/familjen-grotesk/700.css",
        "@fontsource/red-hat-mono/400.css",
        "./src/styles/lockstep.css",
      ],
      components: { Footer: "./src/components/Footer.astro" },
      sidebar: [
        group("Getting started", "Erste Schritte", "start"),
        group("Rules", "Regeln", "rules"),
        group("The app", "Die App", "app"),
        group("Auto-tracking", "Aus dem Spiel übernehmen", "tracking"),
        group("Help", "Hilfe", "help"),
      ],
      editLink: { baseUrl: "https://github.com/smiei/lockstep/edit/master/website/" },
      lastUpdated: false,
    }),
  ],
});
