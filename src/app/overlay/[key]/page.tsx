import type { Metadata } from "next";
import { findRunByOverlayKey } from "@/lib/runAccess";
import { getOverlayData } from "@/lib/overlayData";
import { parseOverlayView } from "@/lib/overlay";
import { getGameOrDefault } from "@/lib/data";
import { getFusionSpriteConfigForGame } from "@/lib/gameData";
import { getLang } from "@/lib/i18n/getLang";
import { isLang, translations } from "@/lib/i18n/dictionary";
import { OverlayView } from "@/components/OverlayView";
import { OverlayLive } from "@/components/OverlayLive";
import { SpriteSetProvider } from "@/components/SpriteSetProvider";
import { SpriteConsentOverride } from "@/components/SpriteConsentProvider";

export const dynamic = "force-dynamic";

export const metadata: Metadata = { title: "Lockstep Overlay", robots: { index: false, follow: false } };

// The stream overlay: an OBS browser source. The root layout draws it bare
// (src/proxy.ts, src/lib/surface.ts); the key in the address is its only
// access and only ever shows the run. ?lang= picks the language, since OBS
// carries no cookie; ?img=1 is the image consent given on the settings page.
export default async function OverlayPage({
  params,
  searchParams,
}: {
  params: Promise<{ key: string }>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const { key } = await params;
  const query = await searchParams;
  const langParam = typeof query.lang === "string" ? query.lang : undefined;
  const lang = isLang(langParam) ? langParam : await getLang();
  const run = await findRunByOverlayKey(key);
  if (!run) {
    return (
      <p className="shell m-2 inline-block rounded-xl bg-shell px-3 py-2 text-sm text-ink">
        {translations[lang].overlay.missing}
      </p>
    );
  }
  const game = getGameOrDefault(run.gameId);
  const data = await getOverlayData(run, lang);
  return (
    <SpriteSetProvider spriteSet={game.spriteSet} fusion={getFusionSpriteConfigForGame(game)}>
      <SpriteConsentOverride allowed={query.img === "1"}>
        <OverlayView lang={lang} data={data} view={parseOverlayView(query)} />
      </SpriteConsentOverride>
      <OverlayLive overlayKey={key} />
    </SpriteSetProvider>
  );
}
