import type { Metadata } from "next";
import { getLang } from "@/lib/i18n/getLang";
import { translations } from "@/lib/i18n/dictionary";
import { RunHome } from "@/components/RunHome";
import { IS_PUBLIC_INSTANCE } from "@/lib/instance";
import { APP_TITLE, pageRobots } from "@/lib/indexing";

// The start page: every run of this install (a public instance: the ones this
// browser visited) as a card, played-last first; on a fresh install the
// welcome. Reads the database, so it is dynamic - it used to be a static
// redirect to /tracker, which now opens the run played last.
export const dynamic = "force-dynamic";

export async function generateMetadata({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}): Promise<Metadata> {
  const hasQuery = Object.keys(await searchParams).length > 0;
  const robots = pageRobots("home", { isPublic: IS_PUBLIC_INSTANCE, hasQuery });
  // A public instance's start page is what a search result shows: the app's
  // full name rather than the start page's own "Collection".
  if (IS_PUBLIC_INSTANCE) return { title: { absolute: APP_TITLE }, robots };
  return { title: translations[await getLang()].home.title, robots };
}

export default function Home() {
  return <RunHome />;
}
