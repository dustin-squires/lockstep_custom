// The demo video's YouTube id per language, read at build time: the repository
// variable YOUTUBE_ID_<LANG> (YOUTUBE_ID_DE, _FR, _ES, _IT) for that language's
// cut, else YOUTUBE_ID (the English cut). Vite only inlines import.meta.env
// keys written out in full, so each one is named here.
const env = import.meta.env;
const clean = (v: unknown) => (typeof v === "string" ? v.trim() : "");
const fallback = clean(env.PUBLIC_YOUTUBE_ID);
const perLang: Record<string, string> = {
  de: clean(env.PUBLIC_YOUTUBE_ID_DE),
  fr: clean(env.PUBLIC_YOUTUBE_ID_FR),
  es: clean(env.PUBLIC_YOUTUBE_ID_ES),
  it: clean(env.PUBLIC_YOUTUBE_ID_IT),
};

export function youtubeId(lang: string): string {
  return perLang[lang] || fallback;
}
export const HAS_ANY_VIDEO = Boolean(fallback || Object.values(perLang).some(Boolean));
