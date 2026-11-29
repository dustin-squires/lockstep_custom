import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { IS_PUBLIC_INSTANCE } from "@/lib/instance";
import { getLang } from "@/lib/i18n/getLang";
import { translations } from "@/lib/i18n/dictionary";
import { Card } from "@/components/ui/Card";
import { PageHeader } from "@/components/ui/Page";
import { DemoStartButton } from "@/components/DemoStartButton";

export const dynamic = "force-dynamic";

export async function generateMetadata(): Promise<Metadata> {
  return { title: translations[await getLang()].demo.title };
}

// The public instance's demo: one button that makes the visitor a copy of the
// example run (src/lib/demo.ts). A button rather than a plain link on
// purpose: link previews and crawlers follow links, and each would create a run.
export default async function DemoPage() {
  if (!IS_PUBLIC_INSTANCE) notFound();
  const t = translations[await getLang()].demo;
  return (
    <div className="max-w-2xl">
      <PageHeader title={t.title} />
      <Card className="space-y-4">
        <p className="text-sm text-ink">{t.intro}</p>
        <p className="text-xs text-ink-muted">{t.lifetime}</p>
        <DemoStartButton />
      </Card>
    </div>
  );
}
