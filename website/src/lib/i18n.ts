// The words of the site's own components (hero, landing page, video, footer,
// sidebar groups), one file per language in src/i18n/<lang>.json. English is
// the source; a language exists on the site once its file is there (see
// astro.config.mjs). Pages themselves live in src/content/docs/<lang>/.
// scripts/translation-export.mjs and translation-import.mjs move both to an
// outside translator and back.
import en from "../i18n/en.json";

export type Strings = typeof en;

const files = import.meta.glob<{ default: Strings }>("../i18n/*.json", { eager: true });

export function langOf(locale: string | undefined): string {
  return locale && files[`../i18n/${locale}.json`] ? locale : "en";
}

export function strings(lang: string): Strings {
  return (files[`../i18n/${lang}.json`] ?? files["../i18n/en.json"]).default;
}

// "Windows app {version}" with the newest release's version, or without it
export function withVersion(text: string, version: string | null): string {
  return version ? text.replace("{version}", version) : text.replace(/\s*\(?\{version\}\)?/, "");
}
