"use client";

import { useSyncExternalStore } from "react";
import { IS_PUBLIC_INSTANCE } from "@/lib/instance";
import { useLanguage } from "@/lib/i18n/LanguageProvider";
import { translations } from "@/lib/i18n/dictionary";
import { usePersistentState } from "@/lib/usePersistentState";
import { Modal } from "@/components/ui/Modal";
import { Button } from "@/components/ui/Button";

// Once per device on a public instance: what visitors should know before they
// put a run here - it is an experiment on free hosting that can be offline,
// paused or reset, runs are best backed up, and real runs belong on an own
// install. Remembered in localStorage (nuzlocke:publicNoticeSeen).
const SEEN_KEY = "nuzlocke:publicNoticeSeen";
const noop = () => () => {};

export function PublicNotice() {
  const { lang } = useLanguage();
  const [seen, setSeen] = usePersistentState<boolean>(SEEN_KEY, false);
  // The server and the hydration pass cannot know the device's answer: show
  // nothing until the client has read it, so no dialog flashes for returners
  const hydrated = useSyncExternalStore(noop, () => true, () => false);
  if (!IS_PUBLIC_INSTANCE || !hydrated || seen) return null;
  const t = translations[lang].publicNotice;
  const install = `https://smiei.github.io/lockstep${lang === "en" ? "" : `/${lang}`}/start/install/`;
  const close = () => setSeen(true);

  return (
    <Modal
      open
      onClose={close}
      title={t.title}
      size="md"
      footer={
        <Button variant="primary" onClick={close}>
          {t.ok}
        </Button>
      }
    >
      <div className="space-y-3 text-sm text-ink">
        <p>{t.intro}</p>
        <ul className="list-disc space-y-1.5 pl-5 text-ink-muted">
          <li>{t.offline}</li>
          <li>{t.backup}</li>
          <li>{t.link}</li>
        </ul>
        <p>
          {t.install}{" "}
          <a href={install} target="_blank" rel="noopener noreferrer" className="font-semibold underline underline-offset-2">
            {t.installLink}
          </a>
        </p>
      </div>
    </Modal>
  );
}
