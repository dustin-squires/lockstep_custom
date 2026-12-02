// The operator's contact details for the imprint and the privacy policy.
// They never live in this public repository: the website workflow passes the
// repository variables IMPRINT_NAME, IMPRINT_ADDRESS (lines separated by "|")
// and IMPRINT_EMAIL in at build time. Unset: no legal pages are built, and the
// footer falls back to PUBLIC_IMPRINT_URL / PUBLIC_PRIVACY_URL if those are set.
const env = import.meta.env;
const name = (env.PUBLIC_IMPRINT_NAME as string | undefined)?.trim() ?? "";
const address = ((env.PUBLIC_IMPRINT_ADDRESS as string | undefined) ?? "")
  .split("|")
  .map((line) => line.trim())
  .filter(Boolean);
const email = (env.PUBLIC_IMPRINT_EMAIL as string | undefined)?.trim() ?? "";

export const LEGAL = name && address.length && email ? { name, address, email } : null;
export { HAS_ANY_VIDEO as HAS_VIDEO } from "./video";
// The GoatCounter page-view counter (astro.config.mjs), for its section
export const HAS_COUNTER = Boolean((env.PUBLIC_GOATCOUNTER_CODE as string | undefined)?.trim());
// The online demo's host (PUBLIC_DEMO_URL), for its section in the privacy policy
const demoUrl = (env.PUBLIC_DEMO_URL as string | undefined)?.trim() ?? "";
export const DEMO_HOST = (() => {
  try {
    return demoUrl ? new URL(demoUrl).host : "";
  } catch {
    return "";
  }
})();
