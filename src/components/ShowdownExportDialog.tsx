"use client";

import { useId, useRef, useState } from "react";
import type { Player } from "@/generated/prisma/enums";
import type { Lang } from "@/lib/i18n/dictionary";
import { translations } from "@/lib/i18n/dictionary";
import { usePlayerLabel } from "@/components/PlayerNamesProvider";
import { useToast } from "@/components/ui/ToastProvider";
import { Button } from "@/components/ui/Button";
import { FieldLabel, Select, Textarea } from "@/components/ui/Input";
import { Modal } from "@/components/ui/Modal";

export type ShowdownTeamText = { player: Player; text: string };

// The damage-calc export (src/lib/showdownExport.ts): each player's team as
// Showdown text, built on the server. Shown in a field as well as copied, so
// it still works where the browser offers no clipboard (a plain-http address
// on the home network), and a link opens the calc in the game's generation.
export function ShowdownExportDialog({
  onClose,
  lang,
  teams,
  calcUrl,
  hasFusions,
}: {
  onClose: () => void;
  lang: Lang;
  teams: ShowdownTeamText[];
  calcUrl: string;
  hasFusions: boolean;
}) {
  const toast = useToast();
  const playerLabel = usePlayerLabel();
  const t = translations[lang].links.battle;
  const tDialog = translations[lang].dialog;
  const [player, setPlayer] = useState<Player>(teams[0].player);
  const areaRef = useRef<HTMLTextAreaElement>(null);
  const areaId = useId();
  const playerId = useId();
  const text = (teams.find((team) => team.player === player) ?? teams[0]).text;

  // The clipboard API where the browser grants it, else the selected field
  // (a plain-http address, or a refused permission)
  function copyFromField(): boolean {
    const area = areaRef.current;
    if (!area) return false;
    area.focus();
    area.select();
    return document.execCommand("copy");
  }

  async function handleCopy() {
    let copied = false;
    if (window.isSecureContext && navigator.clipboard) {
      try {
        await navigator.clipboard.writeText(text);
        copied = true;
      } catch {
        copied = false;
      }
    }
    if (!copied) copied = copyFromField();
    if (copied) toast.success(t.exportCopied);
    else toast.error(t.exportCopyFailed);
  }

  return (
    <Modal
      open
      onClose={onClose}
      title={t.exportTitle}
      closeLabel={tDialog.cancel}
      size="lg"
      footer={
        <>
          <a
            href={calcUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="mr-auto self-center text-sm font-semibold text-ink underline underline-offset-2 hover:text-ink-muted"
          >
            {t.exportCalc}
          </a>
          <Button size="sm" onClick={onClose}>
            {tDialog.cancel}
          </Button>
          <Button size="sm" variant="primary" onClick={handleCopy}>
            {t.exportCopy}
          </Button>
        </>
      }
    >
      <div className="space-y-3">
        <p className="text-sm text-ink-muted">{t.exportIntro}</p>
        {hasFusions && <p className="text-sm text-ink-muted">{t.exportFusion}</p>}
        {teams.length > 1 && (
          <div>
            <FieldLabel htmlFor={playerId}>{t.exportPlayer}</FieldLabel>
            <Select
              id={playerId}
              value={player}
              onChange={(e) => setPlayer(teams.find((team) => team.player === e.target.value)?.player ?? teams[0].player)}
            >
              {teams.map((team) => (
                <option key={team.player} value={team.player}>
                  {playerLabel(team.player)}
                </option>
              ))}
            </Select>
          </div>
        )}
        <div>
          <FieldLabel htmlFor={areaId}>{t.exportText}</FieldLabel>
          <Textarea id={areaId} ref={areaRef} readOnly rows={14} value={text} className="font-mono text-xs" />
        </div>
      </div>
    </Modal>
  );
}
