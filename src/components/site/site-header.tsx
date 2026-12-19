import Link from "next/link";
import { siteContentClassName } from "@/lib/site-layout";

const navItemClass = "py-2.5 underline-offset-4 hover:underline";

type SiteHeaderProps = {
  /** `CONTENT_SOURCE` — show Admin link only for Supabase mode. */
  source: string;
};

export function SiteHeader({ source }: SiteHeaderProps) {
  return (
    <header
      className={`${siteContentClassName} flex flex-wrap items-center justify-between gap-x-8 py-5`}
    >
      <Link href="/" className="py-2 text-xl font-semibold tracking-tight">
        mkdev
      </Link>
      <nav className="flex flex-wrap gap-x-7" aria-label="Main navigation">
        <Link href="/#games" className={navItemClass}>
          Games
        </Link>
        <Link href="/#apps" className={navItemClass}>
          Apps
        </Link>
        <Link href="/#websites" className={navItemClass}>
          Websites
        </Link>
        <Link href="/about" className={navItemClass}>
          About
        </Link>
        {source === "supabase" ? (
          <Link href="/admin" className={navItemClass}>
            Admin
          </Link>
        ) : null}
      </nav>
    </header>
  );
}
