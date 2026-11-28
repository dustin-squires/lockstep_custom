"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { updateRunSettings } from "@/lib/actions";
import { formatActionError } from "@/lib/actionErrors";
import { translations, type Lang } from "@/lib/i18n/dictionary";
import { RandomizedChoice } from "@/components/RandomizedChoice";
import { Button } from "@/components/ui/Button";
import { Modal } from "@/components/ui/Modal";
import { useToast } from "@/components/ui/ToastProvider";

// Asks a run that never answered "do you play with a randomizer?" (every run
// from before the question), once its game has encounter tables or opponent
// teams to show - RunProviders renders it only then. "Later" closes it for
// this visit; the next page load asks again until there is an answer, which
// the Rules tab can change at any time.
export function RandomizedPrompt({ runKey, lang }: { runKey: string; lang: Lang }) {
  const t = translations[lang].randomized;
  const router = useRouter();
  const toast = useToast();
  const [open, setOpen] = useState(true);
  const [pending, startTransition] = useTransition();

  function answer(randomized: boolean) {
    startTransition(async () => {
      const result = await updateRunSettings(runKey, { randomized });
      if (result.success) {
        setOpen(false);
        router.refresh();
      } else {
        toast.error(formatActionError(result.error, lang));
      }
    });
  }

  return (
    <Modal
      open={open}
      onClose={() => setOpen(false)}
      title={t.promptTitle}
      footer={
        <Button variant="ghost" onClick={() => setOpen(false)} disabled={pending}>
          {t.later}
        </Button>
      }
    >
      <p className="mb-4 text-sm text-ink-muted">{t.promptBody}</p>
      <RandomizedChoice lang={lang} value={null} onChange={answer} disabled={pending} />
    </Modal>
  );
}
