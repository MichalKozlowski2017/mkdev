import type { Metadata } from "next";
import { listApps, listProjects } from "@/lib/content";
import { ProjectsList } from "@/components/projects/projects-list";

export const metadata: Metadata = {
  title: { absolute: "mkdev" },
  description: "Mobile games, apps and websites by mkdev.",
};

export default async function HomePage() {
  const [projects, apps] = await Promise.all([listProjects(), listApps()]);

  return (
    <>
      <h1 className="text-balance pb-12 pt-6 text-4xl font-medium leading-[1.08] tracking-[-0.03em] sm:pb-16 sm:pt-12 sm:text-[56px]">
        Games, apps and websites
      </h1>
      <ProjectsList projects={projects} apps={apps} />
    </>
  );
}
