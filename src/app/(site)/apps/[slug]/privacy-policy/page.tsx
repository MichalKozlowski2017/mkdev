import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { getAppBySlug, getContentSource, getPageBySlug, listApps } from "@/lib/content";
import { backLinkClass } from "@/components/site/styles";
import { PageBlocks } from "@/components/blocks/page-blocks";

type Props = { params: Promise<{ slug: string }> };

export async function generateStaticParams() {
  if (getContentSource() !== "files") return [];
  const apps = await listApps();
  return apps
    .filter((app) => Boolean(app.privacyPolicySlug))
    .map((app) => ({ slug: app.slug }));
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const app = await getAppBySlug(slug);
  if (!app?.privacyPolicySlug) return { title: "Not found" };
  const policyPage = await getPageBySlug(app.privacyPolicySlug);
  return {
    title: policyPage?.title ?? `Privacy Policy — ${app.title}`,
    description: policyPage?.description ?? `${app.title} app privacy policy.`,
  };
}

export default async function AppPrivacyPolicyPage({ params }: Props) {
  const { slug } = await params;
  const app = await getAppBySlug(slug);
  if (!app?.privacyPolicySlug) notFound();

  const policyPage = await getPageBySlug(app.privacyPolicySlug);
  if (!policyPage) notFound();

  return (
    <article className="space-y-6">
      <Link href={`/apps/${slug}`} className={backLinkClass}>
        <span aria-hidden>←</span> {app.title}
      </Link>
      <PageBlocks blocks={policyPage.blocks} />
    </article>
  );
}
