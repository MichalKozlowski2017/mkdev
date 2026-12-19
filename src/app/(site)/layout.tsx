import Link from "next/link";
import { getContentSource } from "@/lib/content";
import { siteContentClassName } from "@/lib/site-layout";
import { SiteHeader } from "@/components/site/site-header";
import { linkClass } from "@/components/site/styles";

const CONTACT_EMAIL = "mkdev.appslab@gmail.com";

export default function SiteLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="flex min-h-full min-w-0 flex-1 flex-col">
      <SiteHeader source={getContentSource()} />
      <main className={`${siteContentClassName} flex-1 pt-6`}>{children}</main>
      <footer className={siteContentClassName}>
        <div className="flex flex-wrap justify-between gap-x-8 gap-y-1 border-t border-zinc-900 pb-12 pt-6">
          <a href={`mailto:${CONTACT_EMAIL}`} className={`${linkClass} py-2`}>
            {CONTACT_EMAIL}
          </a>
          <Link href="/privacy" className={`${linkClass} py-2`}>
            Privacy policy
          </Link>
        </div>
      </footer>
    </div>
  );
}
