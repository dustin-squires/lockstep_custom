"use client";

import { useState, useTransition, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { saveBattleSet } from "@/lib/actions";
import { formatActionError } from "@/lib/actionErrors";
import type { Lang } from "@/lib/i18n/dictionary";
import { translations } from "@/lib/i18n/dictionary";
import type { BattleSetOptions } from "@/lib/gameData";
import {
  MAX_EV,
  MAX_EV_TOTAL,
  MAX_MOVES,
  STAT_KEYS,
  hasEvs,
  hasItems,
  hasNatures,
  maxIv,
  type BattleSet,
  type StatKey,
  type StatSpread,
} from "@/lib/battleSet";
import { useClampedIntInput } from "@/lib/useClampedIntInput";
import { MoveCombobox } from "@/components/MoveCombobox";
import { useToast } from "@/components/ui/ToastProvider";
import { Button } from "@/components/ui/Button";
import { FieldLabel, Input, Select } from "@/components/ui/Input";
import { Modal } from "@/components/ui/Modal";

const ZERO: StatSpread = { hp: 0, atk: 0, def: 0, spa: 0, spd: 0, spe: 0 };
const full = (n: number): StatSpread => ({ hp: n, atk: n, def: n, spa: n, spd: n, spe: n });

// The Team tab's battle-set editor (damage-calc export, src/lib/battleSet.ts).
// Mounted only while open, so its fields start from the stored set. Fields a
// generation does not have are left out (no natures or abilities before Gen 3,
// no items in Gen 1, DVs 0-15 and no EVs in Gen 1/2).
export function BattleSetDialog({
  onClose,
  runKey,
  lang,
  encounterId,
  pokemonName,
  set,
  defaultLevel,
  options,
}: {
  onClose: () => void;
  runKey: string;
  lang: Lang;
  encounterId: number;
  pokemonName: string;
  set: BattleSet | null;
  // The level a new set starts at (the run's next level cap)
  defaultLevel: number;
  options: BattleSetOptions;
}) {
  const router = useRouter();
  const toast = useToast();
  const t = translations[lang].links.battle;
  const tDialog = translations[lang].dialog;
  const tStats = translations[lang].pokedex.columns;
  const statLabel: Record<StatKey, string> = {
    hp: tStats.kp,
    atk: tStats.ang,
    def: tStats.vert,
    spa: tStats.spA,
    spd: tStats.spV,
    spe: tStats.init,
  };
  const gen = options.generation;
  const ivMax = maxIv(gen);

  const [level, setLevel] = useState(set?.level ?? defaultLevel);
  const [nature, setNature] = useState(set?.nature ?? "");
  const [ability, setAbility] = useState<string | null>(set?.ability ?? null);
  const [item, setItem] = useState<string | null>(set?.item ?? null);
  const [moves, setMoves] = useState<(string | null)[]>(() =>
    Array.from({ length: MAX_MOVES }, (_, i) => set?.moves[i] ?? null),
  );
  const [ivs, setIvs] = useState<StatSpread>(set?.ivs ?? full(ivMax));
  const [evs, setEvs] = useState<StatSpread>(set?.evs ?? ZERO);
  const [pending, startTransition] = useTransition();

  const evTotal = STAT_KEYS.reduce((sum, k) => sum + evs[k], 0);
  const evsOver = hasEvs(gen) && evTotal > MAX_EV_TOTAL;
  const levelInput = useClampedIntInput(level, 1, 100, defaultLevel, setLevel);

  function submit(next: BattleSet | null, done: string) {
    startTransition(async () => {
      const result = await saveBattleSet(runKey, encounterId, next);
      if (result.success) {
        toast.success(done);
        router.refresh();
        onClose();
      } else {
        toast.error(formatActionError(result.error, lang));
      }
    });
  }

  function handleSubmit(event: FormEvent) {
    event.preventDefault();
    if (pending || evsOver) return;
    submit(
      {
        level,
        nature: hasNatures(gen) && nature ? nature : null,
        ability: hasNatures(gen) ? ability : null,
        item: hasItems(gen) ? item : null,
        moves: [...new Set(moves.filter((m): m is string => m !== null))],
        ivs,
        evs: hasEvs(gen) ? evs : null,
        source: "manual",
        seen: null,
      },
      t.saved,
    );
  }

  // A picker with a button that empties it again: the combobox itself only picks.
  const picker = (
    id: string,
    label: string,
    list: BattleSetOptions["moves"],
    value: string | null,
    onChange: (slug: string | null) => void,
  ) => (
    <div>
      <FieldLabel htmlFor={id}>{label}</FieldLabel>
      <div className="flex items-start gap-1.5">
        <div className="min-w-0 flex-1">
          <MoveCombobox id={id} lang={lang} moves={list} selectedSlug={value} onSelect={onChange} />
        </div>
        {value !== null && (
          <Button
            size="sm"
            iconOnly
            aria-label={t.clearField(label)}
            disabled={pending}
            onClick={() => onChange(null)}
            icon={
              <svg viewBox="0 0 20 20" aria-hidden="true" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth={2}>
                <path d="M5 5l10 10M15 5L5 15" strokeLinecap="round" />
              </svg>
            }
          />
        )}
      </div>
    </div>
  );

  return (
    <Modal
      open
      onClose={onClose}
      title={t.title(pokemonName)}
      closeLabel={tDialog.cancel}
      size="lg"
      dismissOnBackdrop={false}
      onSubmit={handleSubmit}
      footer={
        <>
          {set && (
            <Button size="sm" variant="danger" disabled={pending} onClick={() => submit(null, t.cleared)} className="mr-auto">
              {t.clear}
            </Button>
          )}
          <Button size="sm" onClick={onClose} disabled={pending}>
            {tDialog.cancel}
          </Button>
          <Button type="submit" size="sm" variant="primary" loading={pending} disabled={evsOver}>
            {t.save}
          </Button>
        </>
      }
    >
      <div className="space-y-4">
        {set && <p className="text-sm text-ink-muted">{set.source === "game" || set.seen ? t.fromGame : t.manual}</p>}

        <div className="grid gap-3 sm:grid-cols-2">
          <div>
            <FieldLabel htmlFor="battle-level">{t.level}</FieldLabel>
            <Input id="battle-level" type="text" inputMode="numeric" disabled={pending} {...levelInput} />
          </div>
          {hasNatures(gen) && (
            <div>
              <FieldLabel htmlFor="battle-nature">{t.nature}</FieldLabel>
              <Select id="battle-nature" value={nature} disabled={pending} onChange={(e) => setNature(e.target.value)}>
                <option value="">{t.none}</option>
                {options.natures.map((n) => (
                  <option key={n.slug} value={n.slug}>
                    {n.name}
                  </option>
                ))}
              </Select>
            </div>
          )}
        </div>

        {(hasNatures(gen) || hasItems(gen)) && (
          <div className="grid gap-3 sm:grid-cols-2">
            {hasNatures(gen) && picker("battle-ability", t.ability, options.abilities, ability, setAbility)}
            {hasItems(gen) && picker("battle-item", t.item, options.items, item, setItem)}
          </div>
        )}

        <fieldset>
          <legend className="mb-2 text-sm font-medium text-ink">{t.moves}</legend>
          <div className="grid gap-3 sm:grid-cols-2">
            {moves.map((m, i) => (
              <div key={i}>
                {picker(`battle-move-${i}`, t.move(i + 1), options.moves, m, (slug) =>
                  setMoves((prev) => prev.map((old, k) => (k === i ? slug : old))),
                )}
              </div>
            ))}
          </div>
        </fieldset>

        <StatRow
          legend={gen <= 2 ? t.dvs : t.ivs}
          labels={statLabel}
          values={ivs}
          max={ivMax}
          disabled={pending}
          idPrefix="battle-iv"
          onChange={setIvs}
          // Gen 1/2 derive the HP DV from the others
          skip={gen <= 2 ? "hp" : null}
        />
        {hasEvs(gen) && (
          <div>
            <StatRow
              legend={t.evs}
              labels={statLabel}
              values={evs}
              max={MAX_EV}
              disabled={pending}
              idPrefix="battle-ev"
              onChange={setEvs}
              skip={null}
            />
            <p className={`mt-1 text-xs ${evsOver ? "font-medium text-danger" : "text-ink-muted"}`} aria-live="polite">
              {evsOver ? t.evTooMany : t.evTotal(evTotal, MAX_EV_TOTAL)}
            </p>
          </div>
        )}
      </div>
    </Modal>
  );
}

function StatRow({
  legend,
  labels,
  values,
  max,
  disabled,
  idPrefix,
  onChange,
  skip,
}: {
  legend: string;
  labels: Record<StatKey, string>;
  values: StatSpread;
  max: number;
  disabled: boolean;
  idPrefix: string;
  onChange: (next: StatSpread) => void;
  skip: StatKey | null;
}) {
  return (
    <fieldset>
      <legend className="mb-2 text-sm font-medium text-ink">{legend}</legend>
      <div className="grid grid-cols-3 gap-2 sm:grid-cols-6">
        {STAT_KEYS.filter((k) => k !== skip).map((k) => (
          <StatField
            key={k}
            id={`${idPrefix}-${k}`}
            label={labels[k]}
            value={values[k]}
            max={max}
            disabled={disabled}
            onCommit={(n) => onChange({ ...values, [k]: n })}
          />
        ))}
      </div>
    </fieldset>
  );
}

function StatField({
  id,
  label,
  value,
  max,
  disabled,
  onCommit,
}: {
  id: string;
  label: string;
  value: number;
  max: number;
  disabled: boolean;
  onCommit: (n: number) => void;
}) {
  const input = useClampedIntInput(value, 0, max, 0, onCommit);
  return (
    <div>
      <FieldLabel htmlFor={id}>{label}</FieldLabel>
      <Input id={id} type="text" inputMode="numeric" size="sm" disabled={disabled} {...input} />
    </div>
  );
}
