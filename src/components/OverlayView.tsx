import type { CSSProperties, ReactNode } from "react";
import type { OverlayData, OverlayMon } from "@/lib/overlayData";
import type { OverlayView as View } from "@/lib/overlay";
import { translations, type Lang } from "@/lib/i18n/dictionary";
import { PokemonSprite } from "@/components/PokemonSprite";
import { BadgeIcon } from "@/components/BadgeIcon";

// The stream overlay's widgets. Each sits on its own green card (the Lockstep
// shell), so it reads on any game footage; the page around them is see-through.
// The same widgets serve every player count: one column (or row) per player.
const TEAM_SLOTS = 6;

export function OverlayView({ lang, data, view }: { lang: Lang; data: OverlayData; view: View }) {
  const t = translations[lang].overlay;
  // The players this source shows (?p=1,2), as indexes into data.players
  const shown = (view.players.length > 0 ? view.players.map((p) => p - 1) : data.players.map((_, i) => i)).filter(
    (i) => i >= 0 && i < data.players.length,
  );
  const vertical = view.layout === "column";
  const style: CSSProperties = { zoom: view.scale };

  const widgets: Record<(typeof view.widgets)[number], ReactNode> = {
    team: <TeamWidget key="team" data={data} shown={shown} vertical={vertical} />,
    graveyard: <GraveyardWidget key="graveyard" lang={lang} data={data} shown={shown} vertical={vertical} />,
    badges: <BadgesWidget key="badges" lang={lang} data={data} vertical={vertical} />,
    counters: <CountersWidget key="counters" lang={lang} data={data} shown={shown} vertical={vertical} />,
    attempt:
      data.attempt !== null || data.best !== null ? (
        <Card key="attempt">
          <div className={`flex gap-4 text-center ${vertical ? "flex-col" : ""}`}>
            {data.attempt !== null && <Stat label={t.attempt} value={data.attempt} />}
            {data.best !== null && <Stat label={t.best} value={data.best} />}
          </div>
        </Card>
      ) : null,
  };

  return (
    <main
      style={style}
      className={`shell inline-flex items-start gap-3 p-2 text-ink ${vertical ? "flex-col" : "flex-row flex-wrap"}`}
    >
      {view.widgets.map((w) => widgets[w])}
    </main>
  );
}

function Card({ children }: { children: ReactNode }) {
  return <section className="rounded-xl border border-line bg-shell px-3 py-2 shadow-lg">{children}</section>;
}

function Stat({ label, value }: { label: string; value: ReactNode }) {
  return (
    <div className="min-w-14">
      <div className="font-mono text-[0.7rem] uppercase tracking-wider text-ink-muted">{label}</div>
      <div className="text-3xl font-bold tabular-nums leading-tight">{value}</div>
    </div>
  );
}

function MonCell({ mon }: { mon: OverlayMon | null }) {
  if (!mon) {
    return (
      <div className="flex w-16 flex-col items-center gap-0.5" aria-hidden>
        <div className="h-12 w-12 rounded-full border-2 border-dashed border-line" />
        <div className="h-4" />
      </div>
    );
  }
  return (
    <div className="flex w-16 flex-col items-center gap-0.5">
      <PokemonSprite pokemonId={mon.pokemonId} bodyId={mon.bodyId} name={mon.name} size="md" />
      <div className="w-full truncate text-center text-xs font-semibold">{mon.name}</div>
    </div>
  );
}

// One line (or column) per player, the slots aligned so SoulLink partners sit side by side
function TeamWidget({ data, shown, vertical }: { data: OverlayData; shown: number[]; vertical: boolean }) {
  const slots = Array.from({ length: Math.max(TEAM_SLOTS, data.team.length) }, (_, i) => data.team[i] ?? null);
  return (
    <Card>
      <div className={`flex gap-3 ${vertical ? "flex-row" : "flex-col"}`}>
        {shown.map((i) => (
          <div key={data.players[i].player} className={`flex gap-2 ${vertical ? "flex-col" : "flex-row items-center"}`}>
            {shown.length > 1 && (
              <div className={`truncate text-sm font-bold ${vertical ? "text-center" : "w-20"}`}>{data.players[i].label}</div>
            )}
            <div className={`flex gap-1 ${vertical ? "flex-col" : "flex-row"}`}>
              {slots.map((slot, s) => (
                <MonCell key={s} mon={slot?.mons[i] ?? null} />
              ))}
            </div>
          </div>
        ))}
      </div>
    </Card>
  );
}

function Tombstone() {
  return (
    <svg aria-hidden viewBox="0 0 24 24" className="h-7 w-7 shrink-0">
      <path d="M6 21V10a6 6 0 0 1 12 0v11z" fill="currentColor" />
      <path d="M12 8v7M9.5 10.5h5" stroke="var(--shell)" strokeWidth="1.8" strokeLinecap="round" />
      <path d="M4 21h16" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
    </svg>
  );
}

// A tombstone with the count per player, then the newest deaths
function GraveyardWidget({
  lang,
  data,
  shown,
  vertical,
}: {
  lang: Lang;
  data: OverlayData;
  shown: number[];
  vertical: boolean;
}) {
  const t = translations[lang].overlay;
  const counts = data.soulLink
    ? shown.map((i) => ({ key: data.players[i].player, label: data.players[i].label, value: data.players[i].deaths }))
    : [{ key: "all", label: t.deaths, value: data.totalDeaths }];
  const recent = data.graveyard.slice(0, 6);
  return (
    <Card>
      <div className={`flex gap-3 ${vertical ? "flex-col" : "flex-row items-center"}`}>
        <div className={`flex gap-3 ${vertical ? "flex-col" : "flex-row"}`}>
          {counts.map((c) => (
            <div key={c.key} className="flex items-center gap-2" title={`${c.label}: ${c.value}`}>
              <Tombstone />
              <div>
                {counts.length > 1 && <div className="max-w-24 truncate text-xs text-ink-muted">{c.label}</div>}
                <div className="text-2xl font-bold tabular-nums leading-none">{c.value}</div>
              </div>
            </div>
          ))}
        </div>
        {recent.length > 0 && (
          <div className={`flex gap-1 grayscale ${vertical ? "flex-col" : "flex-row"}`}>
            {recent.map((g, gi) => (
              <div key={gi} className="flex gap-0.5">
                {shown.map((i) => {
                  const mon = g.mons[i];
                  return mon ? (
                    <PokemonSprite key={i} pokemonId={mon.pokemonId} bodyId={mon.bodyId} name={mon.name} size="sm" />
                  ) : null;
                })}
              </div>
            ))}
          </div>
        )}
      </div>
    </Card>
  );
}

function BadgesWidget({ lang, data, vertical }: { lang: Lang; data: OverlayData; vertical: boolean }) {
  const t = translations[lang].overlay;
  return (
    <Card>
      {data.badges.length > 0 && (
        <div className={`flex gap-2 ${vertical ? "flex-col items-center" : "flex-row flex-wrap"}`}>
          {data.badges.map((b) => (
            <BadgeIcon key={b.id} nameEn={b.nameEn} label={b.label} earned={b.earned} size={36} />
          ))}
        </div>
      )}
      <div className="mt-1.5 text-sm">
        {data.nextFight ? (
          <>
            <span className="text-ink-muted">{t.next}: </span>
            <span className="font-semibold">{data.nextFight.name}</span>
            {data.nextFight.level !== null && (
              <span className="ml-1.5 font-mono tabular-nums">
                {t.level} {data.nextFight.level}
              </span>
            )}
          </>
        ) : (
          <span className="font-semibold">{t.allWon}</span>
        )}
      </div>
    </Card>
  );
}

function CountersWidget({
  lang,
  data,
  shown,
  vertical,
}: {
  lang: Lang;
  data: OverlayData;
  shown: number[];
  vertical: boolean;
}) {
  const t = translations[lang].overlay;
  const caught = shown.reduce((sum, i) => sum + data.players[i].caught, 0);
  return (
    <Card>
      <div className={`flex gap-4 ${vertical ? "flex-col" : "flex-row"}`}>
        <Stat label={t.caught} value={caught} />
        <Stat label={t.deaths} value={data.totalDeaths} />
        <Stat
          label={t.routes}
          value={
            <>
              {data.routes.done}
              <span className="text-lg text-ink-muted">/{data.routes.total}</span>
            </>
          }
        />
      </div>
    </Card>
  );
}
