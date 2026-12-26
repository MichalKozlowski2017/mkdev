import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { getAppBySlug, getContentSource, listApps } from "@/lib/content";
import { BystrzakowoStats, type KidsSummary } from "./bystrzakowo-view";
import { KittenStats, type KittenSummary } from "./kitten-view";
import { LettersStats, type LettersSummary } from "./letters-view";
import { Bar, card, fmt, humanize, minutes, num, pct, Section, Table, Tile, type Num } from "./stats-ui";
import { YumopiStats, type YumopiSummary } from "./yumopi-view";

type Props = { params: Promise<{ slug: string }> };

/** Strona odświeża dane co 15 minut (ISR), tyle samo trzyma cache API statystyk. */
export const revalidate = 900;

export async function generateStaticParams() {
  if (getContentSource() !== "files") return [];
  const apps = await listApps();
  return apps.filter((app) => Boolean(app.statsUrl)).map((app) => ({ slug: app.slug }));
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const app = await getAppBySlug(slug);
  if (!app?.statsUrl) return { title: "Not found" };
  return {
    title: `${app.title}: behind the scenes`,
    description: `Live, anonymous gameplay statistics of ${app.title}.`,
  };
}

/* ---------- dane ---------- */

interface Summary {
  generatedAt: string;
  windowDays: number;
  labels?: { worlds?: string[]; causes?: Record<string, string>; items?: Record<string, string>; achievements?: Record<string, string> };
  totals: { installs: Num; runs: Num; daily_runs: Num; daily_players: Num; hours: Num; best: Num };
  daily: { day: string; new: number; active: number; runs: number }[];
  retention: {
    d1: { rate: number | null; cohort: number | null };
    d3: { rate: number | null; cohort: number | null };
    d7: { rate: number | null; cohort: number | null };
    byBuild: { build: string | null; installs: number; d1: number | null; cohort: number }[];
  };
  heights: { runs: Num; p10: Num; p25: Num; p50: Num; p75: Num; p90: Num; median_time: Num; candies_per_run: Num; median_fps: Num };
  histogram: { from: number; runs: number }[];
  deaths: { world: number; cause: string; runs: number }[];
  funnel: Record<string, Num>;
  tutorial: { step: string; installs: number }[];
  economy: { candies_per_hour: Num; purchases: Num; buyers: Num; top: { item: string; count: number }[] };
  achievements: { id: string; installs: number }[];
  platforms: { platform: string; installs: number; medianFps: number | null }[];
  builds: { build: string | null; installs: number; runs: number; medianM: number | null; medianTime: number | null }[];
  sessions: { sessions: Num; runs_per_session: Num; minutes_per_session: Num };
}

/** Each app's statistics service has its own format; `kind` tells them apart (Glut's has none). */
async function load(url: string): Promise<Summary | KidsSummary | LettersSummary | KittenSummary | YumopiSummary | null> {
  try {
    const res = await fetch(url, { next: { revalidate: 900 } });
    if (!res.ok) return null;
    return (await res.json()) as Summary | KidsSummary | LettersSummary | KittenSummary | YumopiSummary;
  } catch {
    return null;
  }
}

/** Histogram bez długiego ogona: przedziały po ostatnim z co najmniej 1% biegów łączymy w jeden „N+ m”. */
function histogramRows(s: Summary): { label: string; runs: number }[] {
  const total = Math.max(1, num(s.heights.runs));
  const rows = [...s.histogram].sort((a, b) => a.from - b.from);
  let last = rows.length - 1;
  while (last > 0 && rows[last]!.runs / total < 0.01) last--;
  const head = rows.slice(0, last + 1).map((h) => ({ label: `${h.from}–${h.from + 24} m`, runs: h.runs }));
  const tail = rows.slice(last + 1);
  if (tail.length) head.push({ label: `${tail[0]!.from}+ m`, runs: tail.reduce((a, h) => a + h.runs, 0) });
  return head;
}

/** Kolumny dzienne (nowi i aktywni gracze). */
function DailyChart({ days }: { days: Summary["daily"] }) {
  const max = Math.max(1, ...days.map((d) => d.active));
  return (
    <div className="space-y-2">
      <div className="flex h-40 items-end gap-[3px]">
        {days.map((d) => (
          <div key={d.day} className="group relative flex h-full flex-1 flex-col justify-end" title={`${d.day.slice(0, 10)}: ${d.active} active, ${d.new} new, ${d.runs} runs`}>
            <div className="rounded-t bg-zinc-300" style={{ height: `${(100 * (d.active - d.new)) / max}%` }} />
            <div className="bg-zinc-800" style={{ height: `${(100 * d.new) / max}%` }} />
          </div>
        ))}
      </div>
      <div className="flex justify-between text-xs text-zinc-500">
        <span>{days[0]?.day.slice(0, 10)}</span>
        <span className="flex items-center gap-3">
          <span className="inline-flex items-center gap-1"><span className="h-2 w-2 rounded-sm bg-zinc-800" /> new</span>
          <span className="inline-flex items-center gap-1"><span className="h-2 w-2 rounded-sm bg-zinc-300" /> returning</span>
        </span>
        <span>{days.at(-1)?.day.slice(0, 10)}</span>
      </div>
    </div>
  );
}

/* ---------- strona ---------- */

export default async function AppStatsPage({ params }: Props) {
  const { slug } = await params;
  const app = await getAppBySlug(slug);
  if (!app?.statsUrl) notFound();
  const loaded = await load(app.statsUrl);
  if (app.slug === "letters" || (loaded && "kind" in loaded && loaded.kind === "letters")) {
    return <LettersStats app={{ slug: app.slug, title: app.title }} s={loaded && "kind" in loaded && loaded.kind === "letters" ? loaded : null} />;
  }
  if (app.slug === "kitten" || (loaded && "kind" in loaded && loaded.kind === "kitten")) {
    return <KittenStats app={{ slug: app.slug, title: app.title }} s={loaded && "kind" in loaded && loaded.kind === "kitten" ? loaded : null} />;
  }
  if (app.slug === "yumopi" || (loaded && "kind" in loaded && loaded.kind === "yumopi")) {
    return <YumopiStats app={{ slug: app.slug, title: app.title }} s={loaded && "kind" in loaded && loaded.kind === "yumopi" ? loaded : null} />;
  }
  if (app.slug === "bystrzakowo" || (loaded && "kind" in loaded && loaded.kind === "bystrzakowo")) {
    return <BystrzakowoStats app={{ slug: app.slug, title: app.title }} s={loaded && "kind" in loaded && loaded.kind === "bystrzakowo" ? loaded : null} />;
  }
  const s = loaded as Summary | null;
  const players = num(s?.totals.installs);

  return (
    <article className="space-y-12 pb-20">
      <nav className="flex flex-wrap items-center gap-3 text-sm">
        <Link href={`/apps/${app.slug}`} className="inline-flex items-center gap-1 font-medium text-zinc-500 transition hover:text-zinc-900">
          <span aria-hidden>←</span> {app.title}
        </Link>
      </nav>

      <header className="space-y-3">
        <h1 className="text-pretty text-4xl font-medium tracking-[-0.03em] sm:text-5xl">
          <span>{app.title}: behind the scenes</span>
        </h1>
        <p className="max-w-3xl text-lg leading-relaxed text-zinc-600">
          Live numbers from anonymous gameplay statistics: how far they climb, where runs end, who comes back.
          Last {s?.windowDays ?? 90} days, refreshed every 15 minutes, no personal data.
        </p>
        {s ? <p className="text-xs text-zinc-500">Updated {new Date(s.generatedAt).toUTCString()}</p> : null}
      </header>

      {!s || players === 0 ? (
        <section className={card}>
          <p className="text-zinc-600">No data yet. Statistics will appear here once players start climbing.</p>
        </section>
      ) : (
        <>
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
            <Tile label="Players" value={fmt(s.totals.installs)} />
            <Tile label="Runs" value={fmt(s.totals.runs)} sub={`${fmt(s.totals.hours, 1)} h played`} />
            <Tile label="Best height" value={`${fmt(s.totals.best)} m`} />
            <Tile label="Day 1 return" value={s.retention.d1.rate === null ? "–" : `${s.retention.d1.rate}%`} sub={`of ${fmt(s.retention.d1.cohort)} players`} />
            <Tile label="Day 3 return" value={s.retention.d3.rate === null ? "–" : `${s.retention.d3.rate}%`} sub={`of ${fmt(s.retention.d3.cohort)} players`} />
            <Tile label="Day 7 return" value={s.retention.d7.rate === null ? "–" : `${s.retention.d7.rate}%`} sub={`of ${fmt(s.retention.d7.cohort)} players`} />
          </div>

          <Section id="players" title="Players per day" note="Last 30 days. New players on top of returning ones.">
            <DailyChart days={s.daily} />
          </Section>

          <Section id="heights" title="How high players climb" note={`Regular runs. Half of them end below ${fmt(s.heights.p50)} m; a typical run lasts ${minutes(s.heights.median_time)}.`}>
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-5">
              <Tile label="10% below" value={`${fmt(s.heights.p10)} m`} />
              <Tile label="25% below" value={`${fmt(s.heights.p25)} m`} />
              <Tile label="Median" value={`${fmt(s.heights.p50)} m`} />
              <Tile label="75% below" value={`${fmt(s.heights.p75)} m`} />
              <Tile label="90% below" value={`${fmt(s.heights.p90)} m`} />
            </div>
            <div className="space-y-1.5">
              {histogramRows(s).map((h) => (
                <Bar key={h.label} label={h.label} value={h.runs} max={Math.max(...s.histogram.map((x) => x.runs))} text={pct(h.runs, s.heights.runs)} />
              ))}
            </div>
          </Section>

          <Section id="funnel" title="How far players get" note="Share of all players whose best run reached a height (each world starts every 100 m).">
            <div className="space-y-1.5">
              {(
                [
                  ["Played a run", "played"],
                  ["30 m", "m30"],
                  ["50 m", "m50"],
                  ["100 m", "m100"],
                  ["200 m", "m200"],
                  ["300 m", "m300"],
                  ["500 m", "m500"],
                  ["700 m", "m700"],
                ] as const
              ).map(([label, key]) => (
                <Bar key={key} label={label} value={num(s.funnel[key])} max={num(s.funnel.installs)} text={pct(s.funnel[key], s.funnel.installs)} tone="cyan" />
              ))}
            </div>
            {s.tutorial.length > 0 ? (
              <div className="space-y-1.5 pt-2">
                <p className="text-sm font-medium text-zinc-700">First steps</p>
                {s.tutorial.map((t) => (
                  <Bar key={t.step} label={humanize(t.step.replace(/^tip_/, ""))} value={t.installs} max={players} text={pct(t.installs, players)} tone="cyan" />
                ))}
              </div>
            ) : null}
          </Section>

          <Section id="deaths" title="Where runs end" note="Per world: what ended the run.">
            <Table
              head={["World", ...Object.values(s.labels?.causes ?? { spikes: "Spikes", syrup: "Syrup", quit: "Quit" }), "Runs"]}
              rows={(s.labels?.worlds ?? []).map((name, w) => {
                const here = s.deaths.filter((d) => d.world === w);
                const total = here.reduce((a, d) => a + d.runs, 0);
                const causes = Object.keys(s.labels?.causes ?? { spikes: 1, syrup: 1, quit: 1 });
                return [name, ...causes.map((c) => pct(here.find((d) => d.cause === c)?.runs ?? 0, total)), fmt(total)];
              })}
            />
          </Section>

          <div className="grid gap-8 lg:grid-cols-2">
            <Section id="sessions" title="Sessions">
              <div className="grid grid-cols-2 gap-3">
                <Tile label="Runs per session" value={fmt(s.sessions.runs_per_session)} />
                <Tile label="Minutes per session" value={fmt(s.sessions.minutes_per_session, 1)} />
                <Tile label="Daily challenge" value={pct(s.totals.daily_runs, s.totals.runs)} sub={`of runs, ${fmt(s.totals.daily_players)} players`} />
                <Tile label="Median frame rate" value={`${fmt(s.heights.median_fps)} fps`} />
              </div>
            </Section>
            <Section id="economy" title="Candies and wardrobe">
              <div className="grid grid-cols-2 gap-3">
                <Tile label="Candies per run" value={fmt(s.heights.candies_per_run, 1)} />
                <Tile label="Candies per hour" value={fmt(s.economy.candies_per_hour)} />
              </div>
              <div className="space-y-1.5">
                {s.economy.top.slice(0, 8).map((p) => (
                  <Bar key={p.item} label={s.labels?.items?.[p.item] ?? humanize(p.item)} value={p.count} max={s.economy.top[0]?.count ?? 1} text={fmt(p.count)} tone="amber" />
                ))}
              </div>
            </Section>
          </div>

          <Section id="versions" title="Versions" note="Every build compared: how high players climb and how many come back the next day.">
            <Table
              head={["Build", "Players", "Runs", "Median height", "Median run", "Day 1 return"]}
              rows={s.builds.map((b) => {
                const r = s.retention.byBuild.find((x) => x.build === b.build);
                return [b.build ?? "?", fmt(b.installs), fmt(b.runs), `${fmt(b.medianM)} m`, minutes(b.medianTime), r?.d1 === null || r?.d1 === undefined ? "–" : `${r.d1}%`];
              })}
            />
          </Section>

          <div className="grid gap-8 lg:grid-cols-2">
            <Section id="platforms" title="Platforms">
              <Table head={["Platform", "Players", "Median fps"]} rows={s.platforms.map((p) => [p.platform === "ios" ? "iOS" : p.platform === "android" ? "Android" : p.platform, fmt(p.installs), fmt(p.medianFps)])} />
            </Section>
            <Section id="achievements" title="Achievements" note="Share of players who unlocked each one.">
              <div className="space-y-1.5">
                {s.achievements.slice(0, 12).map((a) => (
                  <Bar key={a.id} label={s.labels?.achievements?.[a.id] ?? humanize(a.id)} value={a.installs} max={players} text={pct(a.installs, players)} tone="rose" />
                ))}
              </div>
            </Section>
          </div>
        </>
      )}

      <p className="text-xs text-zinc-500">
        On Android, collected only from players who agreed in the game. On iOS, collected without any player or device identifier and can be turned off in Settings. See the{" "}
        <Link href={`/apps/${app.slug}/privacy-policy`} className="underline underline-offset-4">
          privacy policy
        </Link>
        .
      </p>
    </article>
  );
}
