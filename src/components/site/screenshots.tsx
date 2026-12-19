import Image from "next/image";

/** Galeria zrzutów: telefon w pionie, gra na tablet w poziomie albo okno aplikacji. */
export function Screenshots({
  title,
  images,
  shape,
}: {
  title: string;
  images: string[];
  shape: "portrait" | "landscape" | "desktop";
}) {
  if (images.length === 0) return null;
  const portrait = shape === "portrait";
  const frame = portrait ? "aspect-[9/19.5]" : shape === "landscape" ? "aspect-video" : "aspect-[16/10]";

  return (
    <section className="space-y-5">
      <h2 className="text-[22px] font-semibold tracking-tight">Screenshots</h2>
      <div
        className={`grid gap-4 ${portrait ? "grid-cols-2 sm:grid-cols-3 lg:grid-cols-4" : images.length > 1 ? "sm:grid-cols-2" : ""}`}
      >
        {images.map((src, index) => (
          <a
            key={src}
            href={src}
            target="_blank"
            rel="noopener noreferrer"
            className={`relative block overflow-hidden rounded border border-zinc-200 bg-zinc-50 transition-colors hover:border-zinc-500 ${frame}`}
          >
            <Image
              src={src}
              alt={`${title} screenshot ${index + 1}`}
              fill
              sizes={
                portrait
                  ? "(min-width: 1024px) 280px, (min-width: 640px) 33vw, 50vw"
                  : images.length > 1
                    ? "(min-width: 640px) 560px, 100vw"
                    : "(min-width: 1160px) 1112px, 100vw"
              }
              className="object-contain"
            />
          </a>
        ))}
      </div>
    </section>
  );
}
