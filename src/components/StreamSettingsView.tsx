"use client";

import { useId, useState, useSyncExternalStore, useTransition, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { createOverlayKey, saveOverlayNumbers } from "@/lib/actions";
import { formatActionError } from "@/lib/actionErrors";
import { IS_PUBLIC_INSTANCE } from "@/lib/instance";
import { LANGS, translations, type Lang } from "@/lib/i18n/dictionary";
import { OVERLAY_WIDGETS, overlayQuery, type OverlayLayout, type OverlayWidget } from "@/lib/overlay";
import { useClampedIntInput } from "@/lib/useClampedIntInput";
import { useDialog } from "@/components/DialogProvider";
import { useToast } from "@/components/ui/ToastProvider";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { FieldLabel, Input, Select } from "@/components/ui/Input";
import { PageHeader } from "@/components/ui/Page";

const LANG_NAMES: Record<Lang, string> = { de: "Deutsch", en: "English", fr: "Français", es: "Español", it: "Italiano" };
const MAX_NUMBER = 9999;

const noSubscription = () => () => {};

// The stream overlay's settings page (/stream): the read-only link, a builder
// for the address each OBS browser source loads (with a live preview of
// exactly that address) and the overlay's own numbers.
export function StreamSettingsView({
  lang,
  runKey,
  overlayKey,
  playerLabels,
  attempt,
  best,
}: {
  lang: Lang;
  runKey: string;
  overlayKey: string | null;
  playerLabels: string[];
  attempt: number | null;
  best: number | null;
}) {
  const t = translations[lang].stream;
  const ids = useId();
  const router = useRouter();
  const toast = useToast();
  const { confirm } = useDialog();
  const [pending, startTransition] = useTransition();
  const [busy, setBusy] = useState<"link" | "numbers" | null>(null);
  // The server's origin is only known in the browser
  const origin = useSyncExternalStore(noSubscription, () => window.location.origin, () => "");

  const [widgets, setWidgets] = useState<OverlayWidget[]>([...OVERLAY_WIDGETS]);
  const [layout, setLayout] = useState<OverlayLayout>("row");
  const [players, setPlayers] = useState<number[]>([]);
  const [scale, setScale] = useState(100);
  const [overlayLang, setOverlayLang] = useState<Lang>(lang);
  const [images, setImages] = useState(false);
  const scaleInput = useClampedIntInput(scale, 50, 300, 100, setScale);

  const [attemptText, setAttemptText] = useState(attempt === null ? "" : String(attempt));
  const [bestText, setBestText] = useState(best === null ? "" : String(best));

  const query = overlayQuery({ widgets, layout, players, scale: scale / 100 });
  const extra = new URLSearchParams();
  extra.set("lang", overlayLang);
  if (IS_PUBLIC_INSTANCE && images) extra.set("img", "1");
  const fullQuery = `${query}${query ? "&" : "?"}${extra.toString()}`;
  const overlayUrl = overlayKey ? `${origin}/overlay/${overlayKey}${fullQuery}` : null;

  function toggle<T>(list: T[], value: T, order: readonly T[]): T[] {
    return list.includes(value) ? list.filter((v) => v !== value) : order.filter((v) => v === value || list.includes(v));
  }

  async function handleCreate() {
    if (overlayKey && !(await confirm({ message: t.regenerateConfirm, danger: true, confirmLabel: t.regenerate }))) return;
    setBusy("link");
    startTransition(async () => {
      const result = await createOverlayKey(runKey);
      setBusy(null);
      if (result.success) router.refresh();
      else toast.error(formatActionError(result.error, lang));
    });
  }

  async function handleCopy() {
    if (!overlayUrl) return;
    try {
      await navigator.clipboard.writeText(overlayUrl);
      toast.success(t.copied);
    } catch {
      // No clipboard (an insecure origin): the field shows the link to copy by hand.
    }
  }

  const parseNumber = (text: string): number | null | undefined => {
    const trimmed = text.trim();
    if (trimmed === "") return null;
    const n = Number(trimmed);
    return Number.isInteger(n) && n >= 0 && n <= MAX_NUMBER ? n : undefined;
  };

  function handleNumbers(e: FormEvent) {
    e.preventDefault();
    const a = parseNumber(attemptText);
    const b = parseNumber(bestText);
    if (a === undefined || b === undefined) return;
    setBusy("numbers");
    startTransition(async () => {
      const result = await saveOverlayNumbers(runKey, a, b);
      setBusy(null);
      if (result.success) router.refresh();
      else toast.error(formatActionError(result.error, lang));
    });
  }

  const widgetLabel: Record<OverlayWidget, string> = {
    team: t.w_team,
    graveyard: t.w_graveyard,
    badges: t.w_badges,
    counters: t.w_counters,
    attempt: t.w_attempt,
  };
  const playerNumbers = playerLabels.map((_, i) => i + 1);

  return (
    <div className="max-w-4xl space-y-6">
      <PageHeader title={t.title} description={t.description} />

      <Card className="space-y-3">
        <p className="text-sm text-ink-muted">{t.linkExplain}</p>
        {overlayUrl ? (
          <>
            <div>
              <FieldLabel htmlFor={`${ids}-url`}>{t.linkLabel}</FieldLabel>
              <div className="flex flex-wrap gap-2">
                <Input id={`${ids}-url`} readOnly value={overlayUrl} className="min-w-0 flex-1 basis-72 font-mono text-xs" onFocus={(e) => e.target.select()} />
                <Button variant="primary" onClick={handleCopy}>
                  {t.copy}
                </Button>
              </div>
            </div>
            <Button variant="ghost" loading={busy === "link"} disabled={pending} onClick={handleCreate}>
              {t.regenerate}
            </Button>
          </>
        ) : (
          <Button variant="primary" loading={busy === "link"} disabled={pending} onClick={handleCreate}>
            {t.createLink}
          </Button>
        )}
      </Card>

      {overlayKey && (
        <Card className="space-y-4">
          <fieldset>
            <legend className="mb-2 text-sm font-semibold text-ink">{t.widgets}</legend>
            <div className="flex flex-wrap gap-x-5 gap-y-2">
              {OVERLAY_WIDGETS.map((w) => (
                <label key={w} className="flex cursor-pointer items-center gap-2 text-sm text-ink">
                  <input
                    type="checkbox"
                    className="accent-success"
                    checked={widgets.includes(w)}
                    disabled={widgets.length === 1 && widgets.includes(w)}
                    onChange={() => setWidgets(toggle(widgets, w, OVERLAY_WIDGETS))}
                  />
                  {widgetLabel[w]}
                </label>
              ))}
            </div>
          </fieldset>

          {playerLabels.length > 1 && (
            <fieldset>
              <legend className="mb-2 text-sm font-semibold text-ink">{t.players}</legend>
              <div className="flex flex-wrap gap-x-5 gap-y-2">
                {playerNumbers.map((n) => (
                  <label key={n} className="flex cursor-pointer items-center gap-2 text-sm text-ink">
                    <input
                      type="checkbox"
                      className="accent-success"
                      checked={players.length === 0 || players.includes(n)}
                      onChange={() => {
                        const current = players.length === 0 ? playerNumbers : players;
                        const next = toggle(current, n, playerNumbers);
                        if (next.length === 0) return;
                        setPlayers(next.length === playerNumbers.length ? [] : next);
                      }}
                    />
                    {playerLabels[n - 1]}
                  </label>
                ))}
              </div>
            </fieldset>
          )}

          <div className="grid gap-3 sm:grid-cols-3">
            <div>
              <FieldLabel htmlFor={`${ids}-layout`}>{t.layout}</FieldLabel>
              <Select id={`${ids}-layout`} value={layout} onChange={(e) => setLayout(e.target.value as OverlayLayout)}>
                <option value="row">{t.row}</option>
                <option value="column">{t.column}</option>
              </Select>
            </div>
            <div>
              <FieldLabel htmlFor={`${ids}-scale`}>{t.scale}</FieldLabel>
              <Input id={`${ids}-scale`} type="text" inputMode="numeric" {...scaleInput} />
            </div>
            <div>
              <FieldLabel htmlFor={`${ids}-lang`}>{t.language}</FieldLabel>
              <Select id={`${ids}-lang`} value={overlayLang} onChange={(e) => setOverlayLang(e.target.value as Lang)}>
                {LANGS.map((l) => (
                  <option key={l} value={l}>
                    {LANG_NAMES[l]}
                  </option>
                ))}
              </Select>
            </div>
          </div>

          {IS_PUBLIC_INSTANCE && (
            <label className="flex cursor-pointer items-start gap-2 text-sm text-ink">
              <input type="checkbox" className="mt-0.5 accent-success" checked={images} onChange={(e) => setImages(e.target.checked)} />
              <span>
                {t.images}
                <span className="block text-xs text-ink-muted">{t.imagesHint}</span>
              </span>
            </label>
          )}

          <div>
            <h2 className="mb-2 text-sm font-semibold text-ink">{t.preview}</h2>
            {/* A checkerboard behind the frame: the overlay itself is see-through. */}
            <div className="overflow-hidden rounded-md border border-line bg-[repeating-conic-gradient(var(--line)_0%_25%,var(--panel)_0%_50%)] bg-[length:32px_32px]">
              {overlayUrl && (
                <iframe key={overlayUrl} src={overlayUrl} title={t.preview} className="block h-[440px] w-full border-0 [color-scheme:normal]" />
              )}
            </div>
          </div>
        </Card>
      )}

      <Card>
        <form onSubmit={handleNumbers} className="space-y-3">
          <h2 className="text-sm font-semibold text-ink">{t.numbers}</h2>
          <div className="flex flex-wrap items-end gap-3">
            <div className="w-32">
              <FieldLabel htmlFor={`${ids}-attempt`}>{t.attempt}</FieldLabel>
              <Input
                id={`${ids}-attempt`}
                type="text"
                inputMode="numeric"
                value={attemptText}
                aria-invalid={parseNumber(attemptText) === undefined}
                onChange={(e) => setAttemptText(e.target.value)}
              />
            </div>
            <div className="w-32">
              <FieldLabel htmlFor={`${ids}-best`}>{t.best}</FieldLabel>
              <Input
                id={`${ids}-best`}
                type="text"
                inputMode="numeric"
                value={bestText}
                aria-invalid={parseNumber(bestText) === undefined}
                onChange={(e) => setBestText(e.target.value)}
              />
            </div>
            <Button
              type="submit"
              loading={busy === "numbers"}
              disabled={pending || parseNumber(attemptText) === undefined || parseNumber(bestText) === undefined}
            >
              {t.save}
            </Button>
          </div>
          <p className="text-xs text-ink-muted">{t.numbersHint}</p>
        </form>
      </Card>

      <Card>
        <h2 className="mb-2 text-sm font-semibold text-ink">{t.obsTitle}</h2>
        <ol className="list-decimal space-y-1 pl-5 text-sm text-ink">
          <li>{t.obs1}</li>
          <li>{t.obs2}</li>
          <li>{t.obs3}</li>
        </ol>
        {!IS_PUBLIC_INSTANCE && <p className="mt-3 text-xs text-ink-muted">{t.obsLan}</p>}
      </Card>
    </div>
  );
}
