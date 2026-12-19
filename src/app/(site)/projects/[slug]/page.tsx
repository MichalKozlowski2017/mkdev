import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { MDXRemote } from "next-mdx-remote/rsc";
import {
  getAppBySlug,
  getContentSource,
  getProjectBySlug,
  listProjectSlugs,
} from "@/lib/content";
import { mdxComponents } from "@/components/mdx/mdx-components";
import { ProjectLinks, ProjectMeta } from "@/components/projects/project-ui";
import { Screenshots } from "@/components/site/screenshots";
import { backLinkClass, linkClass } from "@/components/site/styles";

type Props = { params: Promise<{ slug: string }> };

export async function generateStaticParams() {
  if (getContentSource() !== "files") return [];
  const slugs = await listProjectSlugs();
  return slugs.map((slug) => ({ slug }));
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const project = await getProjectBySlug(slug);
  if (!project) return { title: "Not found" };
  return {
    title: project.title,
    description: project.tagline,
  };
}

export default async function ProjectDetailPage({ params }: Props) {
  const { slug } = await params;
  const project = await getProjectBySlug(slug);
  if (!project) notFound();

  const app = await getAppBySlug(slug);
  const shape =
    project.platform === "mobile" ? (project.galleryOrientation ?? "portrait") : "desktop";

  return (
    <article className="space-y-14 pb-20">
      <header className="space-y-6">
        <Link href="/" className={backLinkClass}>
          <span aria-hidden>←</span> All projects
        </Link>
        <h1 className="text-4xl font-medium leading-[1.08] tracking-[-0.03em] sm:text-5xl">
          {project.title}
        </h1>
        {project.tagline ? (
          <p className="max-w-[60ch] text-lg leading-relaxed text-zinc-600">{project.tagline}</p>
        ) : null}
        <ProjectLinks liveUrl={project.liveUrl} repoUrl={project.repoUrl} />
        {app ? (
          <Link href={`/apps/${app.slug}`} className={`${linkClass} inline-block py-2`}>
            {app.title} in the stores
          </Link>
        ) : null}
        <ProjectMeta project={project} />
      </header>

      <Screenshots title={project.title} images={project.galleryImages} shape={shape} />

      {project.bodyMdx ? (
        <div className="prose-layout">
          <MDXRemote source={project.bodyMdx} components={mdxComponents} />
        </div>
      ) : null}
    </article>
  );
}
