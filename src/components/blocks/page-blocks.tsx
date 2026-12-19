import { MDXRemote } from "next-mdx-remote/rsc";
import type { ContentBlock } from "@/lib/content";
import { mdxComponents } from "@/components/mdx/mdx-components";

function HeroBlock({
  headline,
  subheadline,
}: {
  headline: string;
  subheadline?: string;
}) {
  return (
    <header className="space-y-5">
      <h1 className="text-pretty text-4xl font-medium leading-[1.08] tracking-[-0.03em] sm:text-5xl">
        {headline}
      </h1>
      {subheadline ? (
        <p className="max-w-[60ch] text-lg leading-relaxed text-zinc-600">{subheadline}</p>
      ) : null}
    </header>
  );
}

export function PageBlocks({ blocks }: { blocks: ContentBlock[] }) {
  return (
    <div className="space-y-10 pb-20">
      {blocks.map((block, i) => {
        if (block.type === "hero") {
          return (
            <HeroBlock
              key={`hero-${i}`}
              headline={block.headline}
              subheadline={block.subheadline}
            />
          );
        }
        return (
          <div key={`prose-${i}`} className="prose-layout">
            <MDXRemote source={block.body} components={mdxComponents} />
          </div>
        );
      })}
    </div>
  );
}
