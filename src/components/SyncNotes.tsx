"use client";

import { useId, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { acceptBadgeProposal, acceptCatchProposal, acceptDeathProposal, dismissProposal } from "@/lib/syncActions";
import { formatActionError } from "@/lib/actionErrors";
import { translations, type Lang } from "@/lib/i18n/dictionary";
import { useToast } from "@/components/ui/ToastProvider";
import { Button } from "@/components/ui/Button";
import { Input, Select } from "@/components/ui/Input";

export type SyncNote = {
  id: number;
  kind: "CATCH" | "DEATH" | "BADGE";
  player: string; // the player's name
  name: string; // the Pokémon (nickname or species), or the fight of a badge
  routes: { id: number; name: string }[]; // catch only: where it may belong
};

// What the auto-tracking saw but did not enter on its own: a catch it could
// not place (or every catch, with catches set to "propose"), a Pokémon at 0 HP,
// a won badge (badges "propose"). Shown above every run page until confirmed
// or dismissed (docs/auto-tracking.md).
export function SyncNotes({ lang, runKey, notes }: { lang: Lang; runKey: string; notes: SyncNote[] }) {
  const t = translations[lang].sync;
  if (notes.length === 0) return null;
  return (
    <section aria-label={t.notesTitle} className="mb-4 space-y-2">
      {notes.map((note) => (
        <Note key={note.id} lang={lang} runKey={runKey} note={note} />
      ))}
    </section>
  );
}

function Note({ lang, runKey, note }: { lang: Lang; runKey: string; note: SyncNote }) {
  const t = translations[lang].sync;
  const id = useId();
  const router = useRouter();
  const toast = useToast();
  const [pending, startTransition] = useTransition();
  const [busy, setBusy] = useState<"accept" | "dismiss" | null>(null);
  const [route, setRoute] = useState<number | null>(note.routes.length === 1 ? note.routes[0].id : null);
  // Death only: the cause, as on the Team tab
  const [cause, setCause] = useState("");

  function act(kind: "accept" | "dismiss") {
    setBusy(kind);
    startTransition(async () => {
      const result =
        kind === "dismiss"
          ? await dismissProposal(runKey, note.id)
          : note.kind === "CATCH"
            ? await acceptCatchProposal(runKey, note.id, route!)
            : note.kind === "BADGE"
              ? await acceptBadgeProposal(runKey, note.id)
              : await acceptDeathProposal(runKey, note.id, cause);
      setBusy(null);
      if (result.success) router.refresh();
      else toast.error(formatActionError(result.error, lang));
    });
  }

  return (
    <div
      role="status"
      className={`flex flex-wrap items-center gap-x-3 gap-y-2 rounded-md border bg-panel px-3 py-2 text-sm text-ink ${
        note.kind === "DEATH" ? "border-danger" : "border-line"
      }`}
    >
      <span className="min-w-0 flex-1 basis-60">
        {note.kind === "CATCH"
          ? t.noteCatch(note.player, note.name)
          : note.kind === "BADGE"
            ? t.noteBadge(note.player, note.name)
            : t.noteDeath(note.player, note.name)}
      </span>
      {note.kind === "CATCH" && (
        <>
          <label htmlFor={`${id}-route`} className="sr-only">
            {t.pickRoute}
          </label>
          <Select
            id={`${id}-route`}
            size="sm"
            className="w-auto min-w-44"
            value={route ?? ""}
            onChange={(e) => setRoute(e.target.value ? Number(e.target.value) : null)}
          >
            <option value="">{t.pickRoute}</option>
            {note.routes.map((r) => (
              <option key={r.id} value={r.id}>
                {r.name}
              </option>
            ))}
          </Select>
        </>
      )}
      {note.kind === "DEATH" && (
        <Input
          size="sm"
          type="text"
          className="w-auto min-w-48 flex-1 basis-48"
          value={cause}
          onChange={(e) => setCause(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter" && !pending) act("accept");
          }}
          maxLength={80}
          placeholder={translations[lang].links.deathCausePlaceholder}
          aria-label={translations[lang].links.deathCausePlaceholder}
          disabled={pending}
        />
      )}
      <Button
        size="sm"
        variant={note.kind === "DEATH" ? "danger" : "primary"}
        loading={busy === "accept"}
        disabled={pending || (note.kind === "CATCH" && route === null)}
        onClick={() => act("accept")}
      >
        {note.kind === "CATCH" ? t.enter : note.kind === "BADGE" ? t.tickOff : t.markDead}
      </Button>
      <Button size="sm" variant="ghost" loading={busy === "dismiss"} disabled={pending} onClick={() => act("dismiss")}>
        {t.dismiss}
      </Button>
    </div>
  );
}
