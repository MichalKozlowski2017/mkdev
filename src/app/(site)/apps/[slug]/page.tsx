import type { Metadata } from "next";
import Link from "next/link";
import Image from "next/image";
import { notFound } from "next/navigation";
import { MDXRemote } from "next-mdx-remote/rsc";
import {
  getAppBySlug,
  getContentSource,
  getProjectBySlug,
  listAppSlugs,
} from "@/lib/content";
import { mdxComponents } from "@/components/mdx/mdx-components";
import { StoreLinks } from "@/components/apps/store-links";
import { Screenshots } from "@/components/site/screenshots";
import { backLinkClass, linkClass } from "@/components/site/styles";

type Props = { params: Promise<{ slug: string }> };

export async function generateStaticParams() {
  if (getContentSource() !== "files") return [];
  const slugs = await listAppSlugs();
  return slugs.map((slug) => ({ slug }));
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const app = await getAppBySlug(slug);
  if (!app) return { title: "Not found" };
  return {
    title: app.title,
    description: app.tagline,
  };
}

export default async function AppDetailPage({ params }: Props) {
  const { slug } = await params;
  const app = await getAppBySlug(slug);
  if (!app) notFound();

  const project = await getProjectBySlug(slug);

  return (
    <article className="space-y-14 pb-20">
      <header className="space-y-6">
        <Link href="/" className={backLinkClass}>
          <span aria-hidden>←</span> All projects
        </Link>
        <div className="flex items-center gap-5">
          {app.iconSrc ? (
            <Image
              src={app.iconSrc}
              alt=""
              width={72}
              height={72}
              className="rounded-2xl border border-zinc-200"
            />
          ) : null}
          <h1 className="text-4xl font-medium leading-[1.08] tracking-[-0.03em] sm:text-5xl">
            {app.title}
          </h1>
        </div>
        {app.tagline ? (
          <p className="max-w-[60ch] text-lg leading-relaxed text-zinc-600">{app.tagline}</p>
        ) : null}
        <StoreLinks googlePlayUrl={app.googlePlayUrl} appStoreUrl={app.appStoreUrl} />
        <div className="flex flex-wrap gap-x-6">
          {app.privacyPolicySlug ? (
            <Link href={`/apps/${app.slug}/privacy-policy`} className={`${linkClass} py-2`}>
              Privacy policy
            </Link>
          ) : null}
          {app.statsUrl ? (
            <Link href={`/apps/${app.slug}/stats`} className={`${linkClass} py-2`}>
              Live statistics
            </Link>
          ) : null}
          {project ? (
            <Link href={`/projects/${project.slug}`} className={`${linkClass} py-2`}>
              How it was made
            </Link>
          ) : null}
        </div>
      </header>

      <Screenshots
        title={app.title}
        images={app.galleryImages}
        shape={app.galleryOrientation ?? "portrait"}
      />

      {app.bodyMdx ? (
        <div className="prose-layout">
          <MDXRemote source={app.bodyMdx} components={mdxComponents} />
        </div>
      ) : null}
    </article>
  );
}
