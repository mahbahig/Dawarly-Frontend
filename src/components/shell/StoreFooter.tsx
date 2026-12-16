import Link from "next/link";
import { Logo } from "@/components/brand/Logo";
import type { Messages } from "@/lib/i18n/messages/ar";

const container = "mx-auto w-full max-w-(--container-wide) px-4 md:px-8";

/** The site footer: asphalt. Links work from any page (anchors point at the landing page). */
export function StoreFooter({ t }: { t: Messages }) {
  const h = t.landing.home;
  const link = "text-sm text-shell-muted hover:text-shell-fg";
  return (
    <footer className="shell-hero">
      <div className={`${container} grid grid-cols-1 gap-10 py-12 sm:grid-cols-2 lg:grid-cols-[2fr_1fr_1fr]`}>
        <div className="flex flex-col gap-4">
          <Link href="/" className="w-fit rounded-md">
            <Logo tone="dark" />
          </Link>
          <p className="max-w-sm text-sm text-shell-muted">{h.footerAbout}</p>
        </div>
        <nav aria-label={h.footerProduct} className="flex flex-col gap-2.5">
          <p className="font-display text-sm font-semibold">{h.footerProduct}</p>
          <Link href="/search" className={link}>
            {t.search.navLabel}
          </Link>
          <Link href="/#how" className={link}>
            {t.landing.buyers.title}
          </Link>
          <Link href="/#faq" className={link}>
            {t.landing.nav.faq}
          </Link>
          <Link href="/support" className={link}>
            {t.shell.nav.support}
          </Link>
        </nav>
        <nav aria-label={h.footerJoin} className="flex flex-col gap-2.5">
          <p className="font-display text-sm font-semibold">{h.footerJoin}</p>
          <Link href="/#shops" className={link}>
            {h.shopsCta}
          </Link>
          <Link href="/#riders" className={link}>
            {h.ridersCta}
          </Link>
          <Link href="/login" className={link}>
            {t.shell.user.signIn}
          </Link>
        </nav>
      </div>
      <div className="border-t border-shell-divider">
        <p className={`${container} flex flex-wrap gap-x-4 gap-y-1 py-5 text-sm text-shell-muted`}>
          <span>
            © 2026 {t.common.brand}
          </span>
          <span>{t.landing.footer.city}</span>
          <span>{t.landing.footer.rights}</span>
        </p>
      </div>
    </footer>
  );
}
