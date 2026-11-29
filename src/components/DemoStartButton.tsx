"use client";

import { useTransition } from "react";
import { startDemo } from "@/lib/actions";
import { formatActionError } from "@/lib/actionErrors";
import { translations } from "@/lib/i18n/dictionary";
import { useLanguage } from "@/lib/i18n/LanguageProvider";
import { useToast } from "@/components/ui/ToastProvider";
import { Button } from "@/components/ui/Button";

// Starts the demo: the action makes the copy and redirects to it, so only a
// refusal (throttle, missing file) comes back here.
export function DemoStartButton() {
  const { lang } = useLanguage();
  const toast = useToast();
  const [pending, startTransition] = useTransition();
  return (
    <Button
      variant="primary"
      loading={pending}
      onClick={() =>
        startTransition(async () => {
          const result = await startDemo();
          if (!result.success) toast.error(formatActionError(result.error, lang));
        })
      }
    >
      {translations[lang].demo.start}
    </Button>
  );
}
