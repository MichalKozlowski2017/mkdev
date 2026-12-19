import type { Project, ProjectPlatform, ProjectStatus } from "@/lib/content";
import { buttonClass, secondaryButtonClass } from "@/components/site/styles";

const PLATFORM_LABEL: Record<ProjectPlatform, string> = {
  web: "Web",
  mobile: "Mobile",
  desktop: "Desktop",
  tool: "Tool",
};

const STATUS_LABEL: Record<ProjectStatus, string> = {
  live: "Live",
  "in-progress": "In progress",
  archived: "Archived",
};

export function ProjectMeta({ project }: { project: Project }) {
  const rows = [
    ["Platform", PLATFORM_LABEL[project.platform]],
    ["Status", project.status ? STATUS_LABEL[project.status] : undefined],
    ["Year", project.year],
    ["Built with", project.tech.join(", ")],
  ].filter((row): row is [string, string] => Boolean(row[1]));

  return (
    <dl className="max-w-3xl border-t border-zinc-900">
      {rows.map(([label, value]) => (
        <div key={label} className="grid grid-cols-[7rem_minmax(0,1fr)] gap-4 border-b border-zinc-200 py-3">
          <dt className="text-zinc-600">{label}</dt>
          <dd>{value}</dd>
        </div>
      ))}
    </dl>
  );
}

export function ProjectLinks({ liveUrl, repoUrl }: Pick<Project, "liveUrl" | "repoUrl">) {
  if (!liveUrl && !repoUrl) return null;

  return (
    <div className="flex flex-wrap gap-3">
      {liveUrl ? (
        <a href={liveUrl} target="_blank" rel="noopener noreferrer" className={buttonClass}>
          Visit website
        </a>
      ) : null}
      {repoUrl ? (
        <a href={repoUrl} target="_blank" rel="noopener noreferrer" className={secondaryButtonClass}>
          Source code
        </a>
      ) : null}
    </div>
  );
}
