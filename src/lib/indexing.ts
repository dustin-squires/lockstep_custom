// What search engines may index, client-safe and pure (tested in
// indexing.test.ts).
//
// Runs are private by their access key, so no page of a run may ever end up in
// a search index, even when somebody posts a run link publicly. A self-hosted
// Lockstep is one group's server: nothing on it is for search engines. A public
// instance shows only its start page (without a run) and the demo page.
//
// The root layout sets NO_INDEX for every page; the two indexable pages
// override it through pageRobots. robots.txt (src/app/robots.ts) says the same
// to crawlers before they fetch anything.

/** The app's full title: the default tab title, and a public start page's. */
export const APP_TITLE = "Lockstep – SoulLink & Nuzlocke tracker";

export const NO_INDEX = { index: false, follow: false } as const;
export const INDEX = { index: true, follow: true } as const;

export type IndexablePage = "home" | "demo";

/** Robots metadata for the start page or the demo page. */
export function pageRobots(
  page: IndexablePage,
  { isPublic, hasQuery }: { isPublic: boolean; hasQuery: boolean },
) {
  if (!isPublic) return NO_INDEX;
  // "/?run=<key>" and friends are a run's address, never the start page.
  if (page === "home" && hasQuery) return NO_INDEX;
  return INDEX;
}

/** The rules of robots.txt. "/$" is the start page alone (Google and Bing). */
export function robotsRules(isPublic: boolean) {
  return isPublic
    ? { userAgent: "*", allow: ["/$", "/demo$"], disallow: ["/"] }
    : { userAgent: "*", disallow: ["/"] };
}
