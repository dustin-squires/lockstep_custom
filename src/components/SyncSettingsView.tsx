"use client";

import { useId, useState, useTransition, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import type { Player } from "@/generated/prisma/enums";
import { removeSyncSource, setSyncSource, testSyncSource } from "@/lib/syncActions";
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
  players,
}: {
  lang: Lang;
  runKey: string;
  off: boolean;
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
        players.map((p) => <PlayerSource key={p.player} lang={lang} runKey={runKey} {...p} showName={players.length > 1} />)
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

function PlayerSource({
  lang,
  runKey,
  player,
  label,
  source,
  showName,
}: {
  lang: Lang;
  runKey: string;
  player: Player;
  label: string;
  source: Source | null;
  showName: boolean;
}) {
  const t = translations[lang].sync;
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
      <form onSubmit={handleSave} className="space-y-3">
        {showName && <h2 className="text-sm font-semibold text-ink">{label}</h2>}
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
        <p className={`text-xs ${source?.lastError ? "text-danger" : "text-ink-muted"}`}>{status}</p>
      </form>
    </Card>
  );
}
