import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { IS_PUBLIC_INSTANCE } from "@/lib/instance";
import { pageRobots } from "@/lib/indexing";
import { getLang } from "@/lib/i18n/getLang";
import { translations } from "@/lib/i18n/dictionary";
import { localizeName } from "@/lib/i18n/localize";
import { getGameCover, getGameOrDefault } from "@/lib/data";
import { DEMO_GAMES } from "@/lib/demo";
import { Card } from "@/components/ui/Card";
import { PageHeader } from "@/components/ui/Page";
import { GameCover } from "@/components/GameCover";
import { DemoStartButton } from "@/components/DemoStartButton";

export const dynamic = "force-dynamic";

export async function generateMetadata(): Promise<Metadata> {
  return {
    title: translations[await getLang()].demo.title,
    robots: pageRobots("demo", { isPublic: IS_PUBLIC_INSTANCE, hasQuery: false }),
  };
}

// The public instance's demo: three example runs (an official game, a ROM
// hack, a fan game), each a button that makes the visitor a copy of their own
// (src/lib/demo.ts). Buttons rather than plain links on purpose: link previews
// and crawlers follow links, and each would create a run.
export default async function DemoPage() {
  if (!IS_PUBLIC_INSTANCE) notFound();
  const lang = await getLang();
  const t = translations[lang].demo;
  const kind = { official: t.kindOfficial, romhack: t.kindHack, fangame: t.kindFan } as const;
  return (
    <div className="max-w-4xl">
      <PageHeader title={t.title} description={t.intro} />
      <div className="grid gap-4 sm:grid-cols-3">
        {DEMO_GAMES.map((id) => {
          const game = getGameOrDefault(id);
          const name = localizeName(game.names, lang);
          return (
            <Card key={id} className="flex flex-col gap-3">
              <GameCover src={getGameCover(id)} name={name} size="fill" />
              <div className="flex-1">
                <p className="text-xs text-ink-muted">{kind[game.kind ?? "official"]}</p>
                <h2 className="text-base font-semibold text-ink">{name}</h2>
                {id === "infinite-fusion-classic" && <p className="text-xs text-ink-muted">{t.withFusions}</p>}
              </div>
              <DemoStartButton game={id} label={t.start} />
            </Card>
          );
        })}
      </div>
      <p className="mt-4 text-xs text-ink-muted">{t.lifetime}</p>
    </div>
  );
}
