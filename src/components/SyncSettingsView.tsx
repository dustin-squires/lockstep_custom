"use client";

import { useId, useState, useSyncExternalStore, useTransition, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import type { Player } from "@/generated/prisma/enums";
import { removeSyncSource, setScriptSource, setSyncSource, testSyncSource } from "@/lib/syncActions";
import { formatActionError } from "@/lib/actionErrors";
import { translations, type Lang } from "@/lib/i18n/dictionary";
import { useClampedIntInput } from "@/lib/useClampedIntInput";
import { gameLabel } from "@/lib/sync/profiles";
import { useToast } from "@/components/ui/ToastProvider";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { FieldLabel, Input } from "@/components/ui/Input";
import { PageHeader } from "@/components/ui/Page";

type Source = {
  kind: string;
  pairCode: string | null;
  host: string;
  port: number;
  enabled: boolean;
  gameCode: string | null;
  lastSeenAt: number | null;
  lastError: string | null;
};

const DEFAULT_PORT = 55355;

// The auto-tracking's settings page (/sync): one card per player with the
// address of the device running RetroArch, a test, and the connection's state.
export function SyncSettingsView({
  lang,
  runKey,
  off,
  bridgePort,
  players,
}: {
  lang: Lang;
  runKey: string;
  off: boolean;
  bridgePort: number;
  players: { player: Player; label: string; source: Source | null }[];
}) {
  const t = translations[lang].sync;
  return (
    <div className="max-w-3xl space-y-6">
      <PageHeader title={t.title} description={t.description} />
      <p className="text-sm text-ink-muted">{t.games}</p>
      {off ? (
        <Card>
          <p className="text-sm text-ink">{translations[lang].actions.syncOff}</p>
        </Card>
      ) : (
        players.map((p) => (
          <PlayerSource key={p.player} lang={lang} runKey={runKey} bridgePort={bridgePort} {...p} showName={players.length > 1} />
        ))
      )}
      <Card>
        <h2 className="mb-2 text-sm font-semibold text-ink">{t.howTitle}</h2>
        <ol className="list-decimal space-y-1 pl-5 text-sm text-ink">
          <li>{t.how1}</li>
          <li>{t.how2}</li>
          <li>{t.how3}</li>
        </ol>
        <p className="mt-3 text-xs text-ink-muted">{t.howSafety}</p>
      </Card>
    </div>
  );
}

function errorText(t: (typeof translations)["de"]["sync"], error: string): string {
  const key = error.split(":")[0];
  const known: Record<string, string> = {
    unreachable: t.err_unreachable,
    noGame: t.err_noGame,
    unknownGame: t.err_unknownGame,
    wrongGame: t.err_wrongGame,
    teamNotFound: t.err_teamNotFound,
    scriptOffline: t.err_scriptOffline,
  };
  return known[key] ?? error;
}

const noSubscription = () => () => {};

function PlayerSource({
  lang,
  runKey,
  bridgePort,
  player,
  label,
  source,
  showName,
}: {
  lang: Lang;
  runKey: string;
  bridgePort: number;
  player: Player;
  label: string;
  source: Source | null;
  showName: boolean;
}) {
  const t = translations[lang].sync;
  const [mode, setMode] = useState<"retroarch" | "script">(source?.kind === "script" ? "script" : "retroarch");
  // BizHawk only takes an IPv4 address, so "localhost" is offered as 127.0.0.1
  const hostname = useSyncExternalStore(
    noSubscription,
    () => (window.location.hostname === "localhost" ? "127.0.0.1" : window.location.hostname),
    () => "",
  );
  const ids = useId();
  const router = useRouter();
  const toast = useToast();
  const [pending, startTransition] = useTransition();
  const [busy, setBusy] = useState<"save" | "test" | "remove" | null>(null);
  const [host, setHost] = useState(source?.host ?? "");
  const [port, setPort] = useState(source?.port ?? DEFAULT_PORT);
  const [enabled, setEnabled] = useState(source?.enabled ?? true);
  const [testResult, setTestResult] = useState<string | null>(null);
  const portInput = useClampedIntInput(port, 1, 65535, DEFAULT_PORT, setPort);

  function run(kind: "save" | "test" | "remove", work: () => Promise<void>) {
    setBusy(kind);
    startTransition(async () => {
      await work();
      setBusy(null);
    });
  }

  function handleSave(e: FormEvent) {
    e.preventDefault();
    run("save", async () => {
      const result = await setSyncSource(runKey, player, host, port, enabled);
      if (result.success) router.refresh();
      else toast.error(formatActionError(result.error, lang));
    });
  }

  function handleTest() {
    run("test", async () => {
      const result = await testSyncSource(runKey, host, port);
      if (!result.success) {
        toast.error(formatActionError(result.error, lang));
        return;
      }
      if (!result.reachable) setTestResult(t.testUnreachable);
      else if (!/PLAYING|PAUSED/i.test(result.status ?? "")) setTestResult(t.testNoGame);
      else if (result.known) setTestResult(t.testOk(gameLabel(result.gameCode ?? "", lang)));
      else setTestResult(t.testUnknown(result.gameCode ?? "?"));
    });
  }

  function handleRemove() {
    run("remove", async () => {
      const result = await removeSyncSource(runKey, player);
      if (result.success) {
        setHost("");
        router.refresh();
      } else toast.error(formatActionError(result.error, lang));
    });
  }

  const when = source?.lastSeenAt ? new Date(source.lastSeenAt).toLocaleTimeString(lang) : null;
  const status = !source
    ? t.statusNone
    : source.lastError
      ? errorText(t, source.lastError)
      : source.gameCode && when
        ? t.statusOk(gameLabel(source.gameCode, lang), when)
        : t.statusNone;

  return (
    <Card>
      {showName && <h2 className="mb-3 text-sm font-semibold text-ink">{label}</h2>}
      <div className="mb-3 flex flex-wrap gap-2" role="group" aria-label={t.connection}>
        {(
          [
            ["retroarch", t.kindRetroarch],
            ["script", t.kindScript],
          ] as const
        ).map(([value, text]) => (
          <Button key={value} size="sm" variant={mode === value ? "primary" : "secondary"} aria-pressed={mode === value} onClick={() => setMode(value)}>
            {text}
          </Button>
        ))}
      </div>
      {mode === "script" ? (
        <ScriptSource
          lang={lang}
          runKey={runKey}
          player={player}
          bridgePort={bridgePort}
          hostname={hostname}
          source={source?.kind === "script" ? source : null}
          status={source?.kind === "script" ? status : null}
        />
      ) : (
      <form onSubmit={handleSave} className="space-y-3">
        <div className="flex flex-wrap items-end gap-3">
          <div className="min-w-0 flex-1 basis-56">
            <FieldLabel htmlFor={`${ids}-host`}>{t.host}</FieldLabel>
            <Input id={`${ids}-host`} type="text" value={host} placeholder="192.168.1.30" onChange={(e) => setHost(e.target.value)} />
          </div>
          <div className="w-28">
            <FieldLabel htmlFor={`${ids}-port`}>{t.port}</FieldLabel>
            <Input id={`${ids}-port`} type="text" inputMode="numeric" {...portInput} />
          </div>
          <label className="flex h-11 cursor-pointer items-center gap-2 text-sm text-ink">
            <input type="checkbox" className="accent-success" checked={enabled} onChange={(e) => setEnabled(e.target.checked)} />
            {t.enabled}
          </label>
        </div>
        <div className="flex flex-wrap gap-2">
          <Button type="submit" variant="primary" loading={busy === "save"} disabled={pending || host.trim() === ""}>
            {t.save}
          </Button>
          <Button onClick={handleTest} loading={busy === "test"} disabled={pending || host.trim() === ""}>
            {t.test}
          </Button>
          {source && (
            <Button variant="ghost" onClick={handleRemove} loading={busy === "remove"} disabled={pending}>
              {t.remove}
            </Button>
          )}
        </div>
        {testResult && (
          <p role="status" className="text-sm text-ink">
            {testResult}
          </p>
        )}
        {source?.kind !== "script" && <p className={`text-xs ${source?.lastError ? "text-danger" : "text-ink-muted"}`}>{status}</p>}
      </form>
      )}
    </Card>
  );
}

// A Lua script in mGBA, BizHawk or DeSmuME: the pairing code and the three
// lines to put at the top of the downloaded script
function ScriptSource({
  lang,
  runKey,
  player,
  bridgePort,
  hostname,
  source,
  status,
}: {
  lang: Lang;
  runKey: string;
  player: Player;
  bridgePort: number;
  hostname: string;
  source: Source | null;
  status: string | null;
}) {
  const t = translations[lang].sync;
  const router = useRouter();
  const toast = useToast();
  const [pending, startTransition] = useTransition();
  const [busy, setBusy] = useState<"setup" | "renew" | "remove" | null>(null);

  function act(kind: "setup" | "renew" | "remove") {
    setBusy(kind);
    startTransition(async () => {
      const result =
        kind === "remove" ? await removeSyncSource(runKey, player) : await setScriptSource(runKey, player, true, kind === "renew");
      setBusy(null);
      if (result.success) router.refresh();
      else toast.error(formatActionError(result.error, lang));
    });
  }

  const config = source?.pairCode
    ? [`local LOCKSTEP_HOST = "${hostname || "192.168.1.20"}"`, `local LOCKSTEP_PORT = ${bridgePort}`, `local PAIR_CODE = "${source.pairCode}"`].join("\n")
    : null;
  return (
    <div className="space-y-3">
      {config ? (
        <>
          <p className="text-sm text-ink">{t.scriptConfig}</p>
          <pre className="overflow-x-auto rounded-md border border-line bg-sunken p-3 font-mono text-xs text-ink">{config}</pre>
          {(hostname === "localhost" || hostname === "127.0.0.1") && <p className="text-xs text-ink-muted">{t.scriptLocalhost}</p>}
          <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-sm">
            <span className="text-ink-muted">{t.scriptDownload}</span>
            {[
              ["mGBA", "lockstep-mgba.lua"],
              ["BizHawk", "lockstep-bizhawk.lua"],
              ["DeSmuME", "lockstep-desmume.lua"],
            ].map(([name, file]) => (
              <a key={file} href={`/emulators/${file}`} download className="font-semibold text-ink underline underline-offset-2">
                {name}
              </a>
            ))}
          </div>
          <p className="text-xs text-ink-muted">
            {t.scriptHint(bridgePort)} {t.desmumeNote}
          </p>
          <div className="flex flex-wrap gap-2">
            <Button size="sm" onClick={() => act("renew")} loading={busy === "renew"} disabled={pending}>
              {t.scriptRenew}
            </Button>
            <Button size="sm" variant="ghost" onClick={() => act("remove")} loading={busy === "remove"} disabled={pending}>
              {t.remove}
            </Button>
          </div>
          {status && <p className={`text-xs ${source?.lastError ? "text-danger" : "text-ink-muted"}`}>{status}</p>}
        </>
      ) : (
        <Button variant="primary" onClick={() => act("setup")} loading={busy === "setup"} disabled={pending}>
          {t.scriptSetup}
        </Button>
      )}
    </div>
  );
}
