import Image from "next/image";
import Link from "next/link";
import type { MobileApp, Project, ProjectCategory } from "@/lib/content";
import { linkClass } from "@/components/site/styles";

const SECTIONS: { id: string; title: string; category: ProjectCategory }[] = [
  { id: "games", title: "Games", category: "game" },
  { id: "apps", title: "Apps", category: "app" },
  { id: "websites", title: "Websites", category: "website" },
];

function externalLinks(project: Project, app?: MobileApp) {
  const links: { label: string; href: string }[] = [];
  if (app?.googlePlayUrl) links.push({ label: "Google Play", href: app.googlePlayUrl });
  if (app?.appStoreUrl) links.push({ label: "App Store", href: app.appStoreUrl });
  if (links.length === 0 && project.liveUrl) {
    links.push({
      label: new URL(project.liveUrl).hostname.replace(/^www\./, ""),
      href: project.liveUrl,
    });
  }
  if (links.length === 0 && project.repoUrl) links.push({ label: "GitHub", href: project.repoUrl });
  return links;
}

function ProjectRow({ project, app }: { project: Project; app?: MobileApp }) {
  // Apps from the stores have their own page (screenshots, privacy policy, statistics).
  const href = app ? `/apps/${app.slug}` : `/projects/${project.slug}`;

  return (
    <li className="group relative grid grid-cols-[6.5rem_minmax(0,1fr)] items-start gap-x-4 gap-y-1 border-t border-zinc-200 py-5 first:border-t-0 first:pt-0 sm:grid-cols-[10.5rem_minmax(0,1fr)_auto] sm:items-center sm:gap-x-7">
      {project.coverSrc ? (
        <Image
          src={project.coverSrc}
          alt=""
          width={320}
          height={200}
          className="aspect-[16/10] w-full rounded border border-zinc-200 object-cover"
        />
      ) : (
        <span className="aspect-[16/10] w-full rounded border border-zinc-200 bg-zinc-100" />
      )}
      <div className="min-w-0">
        <h3 className="text-xl font-semibold tracking-tight">
          <Link
            href={href}
            className="underline-offset-4 after:absolute after:inset-0 group-hover:underline focus-visible:outline-2 focus-visible:outline-offset-4"
          >
            {project.title}
          </Link>
        </h3>
        <p className="mt-1 max-w-[52ch] text-zinc-600">{project.tagline}</p>
        {project.status === "in-progress" ? (
          <p className="mt-1 text-sm text-zinc-600">In progress</p>
        ) : null}
      </div>
      <div className="relative z-10 col-start-2 flex gap-x-5 sm:col-start-3 sm:flex-col sm:items-end">
        {externalLinks(project, app).map((link) => (
          <a
            key={link.href}
            href={link.href}
            target="_blank"
            rel="noopener noreferrer"
            className={`${linkClass} py-2 sm:py-1.5`}
          >
            {link.label}
          </a>
        ))}
      </div>
    </li>
  );
}

export function ProjectsList({ projects, apps }: { projects: Project[]; apps: MobileApp[] }) {
  return SECTIONS.map(({ id, title, category }) => {
    const items = projects.filter((p) => (p.category ?? "website") === category);
    if (items.length === 0) return null;
    return (
      <section
        key={id}
        id={id}
        className="grid scroll-mt-4 gap-x-10 gap-y-5 border-t border-zinc-900 pb-16 pt-6 lg:grid-cols-[13.75rem_minmax(0,1fr)]"
      >
        <h2 className="text-[22px] font-semibold leading-snug tracking-tight">{title}</h2>
        <ul>
          {items.map((project) => (
            <ProjectRow
              key={project.slug}
              project={project}
              app={apps.find((a) => a.slug === project.slug)}
            />
          ))}
        </ul>
      </section>
    );
  });
}
