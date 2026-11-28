"use client";

import { Button } from "@/components/ui/Button";
import { translations, type Lang } from "@/lib/i18n/dictionary";

// "Do you play with a randomizer?" as a two-way choice, like the run's mode:
// both answers stay visible and the picked one is filled. null = not answered.
// Used by the New Run page, the Rules tab and the one-time question
// (RandomizedPrompt) - the answer lives in RunSettings.randomized.
export function RandomizedChoice({
  lang,
  value,
  onChange,
  disabled = false,
  labelledBy,
}: {
  lang: Lang;
  value: boolean | null;
  onChange: (randomized: boolean) => void;
  disabled?: boolean;
  // The id of the visible question, else the group is named by it.
  labelledBy?: string;
}) {
  const t = translations[lang].randomized;
  return (
    <div
      className="grid grid-cols-2 gap-2"
      role="group"
      {...(labelledBy ? { "aria-labelledby": labelledBy } : { "aria-label": t.question })}
    >
      {(
        [
          [false, t.no],
          [true, t.yes],
        ] as const
      ).map(([answer, label]) => (
        <Button
          key={label}
          variant={value === answer ? "primary" : "secondary"}
          aria-pressed={value === answer}
          disabled={disabled}
          onClick={() => onChange(answer)}
          className="px-2"
        >
          {label}
        </Button>
      ))}
    </div>
  );
}
