import Link from "next/link";
import { getLang } from "@/lib/i18n/getLang";
import { translations } from "@/lib/i18n/dictionary";
import { IS_PUBLIC_INSTANCE } from "@/lib/instance";
import { legalLink, type LegalKind } from "@/lib/legal";
import { SpriteConsentSetting } from "@/components/SpriteConsentSetting";

const KINDS: LegalKind[] = ["imprint", "privacy"];

// Only a public instance has one: the fan-project notice and the two legal
// links (src/lib/legal.ts). A private instance is one group's own server.
export async function PublicFooter() {
  if (!IS_PUBLIC_INSTANCE) return null;
  const lang = await getLang();
  const t = translations[lang].legal;
  // The website's install guide, in the visitor's language
  const install = `https://smiei.github.io/lockstep${lang === "en" ? "" : `/${lang}`}/start/install/`;
  const links = KINDS.flatMap((kind) => {
    const link = legalLink(kind);
    return link ? [{ kind, ...link }] : [];
  });
  return (
    <footer className="mx-auto w-full max-w-[96rem] px-4 pb-8 pt-4 text-center text-xs text-ink-subtle sm:px-6 lg:px-8">
      <p className="mx-auto mb-2 max-w-prose text-ink-muted">
        {t.experimental}{" "}
        <a href={install} target="_blank" rel="noopener noreferrer" className="font-semibold underline hover:text-ink">
          {t.install}
        </a>
      </p>
      <p className="mx-auto max-w-prose">{t.disclaimer}</p>
      <nav className="mt-2 flex flex-wrap justify-center gap-x-4 gap-y-1">
        <SpriteConsentSetting />
        {links.map(({ kind, href, external }) =>
          external ? (
            <a key={kind} href={href} target="_blank" rel="noopener noreferrer" className="underline hover:text-ink">
              {t[kind]}
            </a>
          ) : (
            <Link key={kind} href={href} className="underline hover:text-ink">
              {t[kind]}
            </Link>
          ),
        )}
      </nav>
    </footer>
  );
}
