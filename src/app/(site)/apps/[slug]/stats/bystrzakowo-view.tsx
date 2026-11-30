import Link from "next/link";
import { Bar, card, fmt, pct, Section, Table, Tile, num, type Num } from "./stats-ui";

/**
 * Statistics page of Bystrzakowo (an app for children). The data comes from a separate service
 * (bystrzakowo-stats.vercel.app/api/summary) without any identifiers, so it counts launches and rounds, not children.
 */

type Activity = { id: string; name: string; free: boolean };

export interface KidsSummary {
  kind: "bystrzakowo";
  generatedAt: string;
  windowDays: number;
  since: string | null;
  labels: { realms: { id: string; name: string; activities: Activity[] }[] };
  totals: { launches: Num; installs: Num; rounds: Num; done: Num; quick: Num; visits: Num; hours: Num; visit_min: Num; visit_rounds: Num; errors: Num };
  activities: { a: string; opens: Num; rounds: Num; done: Num; quick: Num; avg_sec: Num; miss_per_task: Num; avg_level: Num; max_level: Num; asleep: Num }[];
  funnel: Record<string, number>;
  daily: { day: string; new: Num; launches: Num; rounds: Num }[];
  visits: { day: number; visits: Num; avg_min: Num; avg_rounds: Num }[];
  access: { access: "free" | "trial" | "full"; rounds: Num }[];
  builds: { build: string | null; launches: Num; rounds: Num; errors: Num }[];
  platforms: { platform: string | null; device: string | null; launches: Num }[];
  langs: { lang: string | null; launches: Num }[];
}

const PLATFORM: Record<string, string> = { ios: "iOS", android: "Android" };
const LANG: Record<string, string> = { pl: "Polish", en: "English", de: "German", es: "Spanish" };

/** The last 30 days, including days without any launch (empty columns). */
function last30(s: KidsSummary): KidsSummary["daily"] {
  const byDay = new Map(s.daily.map((d) => [d.day.slice(0, 10), d]));
  const end = new Date(`${s.generatedAt.slice(0, 10)}T12:00:00Z`);
  return Array.from({ length: 30 }, (_, i) => {
    const d = new Date(end);
    d.setUTCDate(end.getUTCDate() - 29 + i);
    const day = d.toISOString().slice(0, 10);
    return byDay.get(day) ?? { day, new: 0, launches: 0, rounds: 0 };
  });
}

function DailyChart({ days }: { days: KidsSummary["daily"] }) {
  const max = Math.max(1, ...days.map((d) => num(d.launches)));
  return (
    <div className="space-y-2">
      <div className="flex h-40 items-end gap-[3px]">
        {days.map((d) => (
          <div key={d.day} className="flex h-full flex-1 flex-col justify-end" title={`${d.day}: ${fmt(d.launches)} launches, ${fmt(d.new)} new installs, ${fmt(d.rounds)} rounds`}>
            <div className="rounded-t bg-violet-500/30" style={{ height: `${(100 * (num(d.launches) - num(d.new))) / max}%` }} />
            <div className="bg-violet-500/90" style={{ height: `${(100 * num(d.new)) / max}%` }} />
          </div>
        ))}
      </div>
      <div className="flex justify-between text-xs text-zinc-500 dark:text-zinc-400">
        <span>{days[0]?.day}</span>
        <span className="flex items-center gap-3">
          <span className="inline-flex items-center gap-1"><span className="h-2 w-2 rounded-sm bg-violet-500/90" /> new install</span>
          <span className="inline-flex items-center gap-1"><span className="h-2 w-2 rounded-sm bg-violet-500/30" /> returning</span>
        </span>
        <span>{days.at(-1)?.day}</span>
      </div>
    </div>
  );
}

const seconds = (v: Num | undefined) => (v === null || v === undefined ? "–" : `${fmt(v)} s`);

export function BystrzakowoStats({ app, s }: { app: { slug: string; title: string }; s: KidsSummary | null }) {
  const all = s?.labels.realms.flatMap((r) => r.activities) ?? [];
  const nameOf = (id: string) => all.find((a) => a.id === id)?.name ?? id;
  const stat = (id: string) => s?.activities.find((a) => a.a === id);
  const totalRounds = num(s?.totals.rounds);
  const played = [...(s?.activities ?? [])].filter((a) => num(a.rounds) > 0).sort((a, b) => num(b.rounds) - num(a.rounds));
  const wanted = [...(s?.activities ?? [])].filter((a) => num(a.asleep) > 0).sort((a, b) => num(b.asleep) - num(a.asleep));
  const f = s?.funnel ?? {};
  const path: [string, number][] = [
    ["Welcome shown", f.welcome_shown ?? 0],
    ["Welcome finished", f.welcome_done ?? 0],
    ["Welcome skipped", f.welcome_skip ?? 0],
    ["Parent zone opened", f.parent_zone ?? 0],
    ["Full version offer seen", f.offer_seen ?? 0],
    ["Free trial started", f["trial_start:bought"] ?? 0],
    ["Buy button tapped", f.buy_tap ?? 0],
    ["Purchased", f["buy:bought"] ?? 0],
    ["Purchase restored", f["restore:bought"] ?? 0],
  ];
  const pathMax = Math.max(1, ...path.map(([, n]) => n));
  const access = { free: "Free games", trial: "During the free trial", full: "Full version" } as const;

  return (
    <article className="space-y-8">
      <nav className="flex flex-wrap items-center gap-3 text-sm">
        <Link href={`/apps/${app.slug}`} className="inline-flex items-center gap-1 font-medium text-zinc-500 transition hover:text-violet-600 dark:text-zinc-400 dark:hover:text-violet-400">
          <span aria-hidden>←</span> {app.title}
        </Link>
      </nav>

      <header className="space-y-3">
        <h1 className="text-pretty text-4xl font-semibold tracking-tight sm:text-5xl">
          <span className="bg-gradient-to-r from-zinc-900 to-zinc-600 bg-clip-text text-transparent dark:from-white dark:to-zinc-300">{app.title}: behind the scenes</span>
        </h1>
        <p className="max-w-3xl text-lg leading-relaxed text-zinc-600 dark:text-zinc-400">
          Live, anonymous numbers: which games children choose, how long they play and which ones are still too hard. No identifiers are collected, so we
          count launches and rounds, not children. Last {s?.windowDays ?? 90} days, refreshed every 15 minutes.
        </p>
        {s ? <p className="text-xs text-zinc-500 dark:text-zinc-500">Updated {new Date(s.generatedAt).toUTCString()}</p> : null}
      </header>

      {!s || num(s.totals.launches) === 0 ? (
        <section className={card}>
          <p className="text-zinc-600 dark:text-zinc-400">No data yet. Statistics will appear here once children start playing.</p>
        </section>
      ) : (
        <>
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
            <Tile label="New installs" value={fmt(s.totals.installs)} sub="first launches" />
            <Tile label="Launches" value={fmt(s.totals.launches)} />
            <Tile label="Rounds" value={fmt(s.totals.rounds)} sub={`${fmt(s.totals.hours, 1)} h played`} />
            <Tile label="Completed" value={pct(s.totals.done, s.totals.rounds)} sub="of rounds" />
            <Tile label="Visit" value={`${fmt(s.totals.visit_min, 1)} min`} sub="on average" />
            <Tile label="Rounds per visit" value={fmt(s.totals.visit_rounds, 1)} />
          </div>

          <Section id="days" title="Launches per day" note="Last 30 days. New installs on top of returning families.">
            <DailyChart days={last30(s)} />
          </Section>

          <div className="grid gap-8 lg:grid-cols-2">
            <Section id="popular" title="Most played" note="Share of all rounds.">
              <div className="space-y-1.5">
                {played.slice(0, 12).map((a) => (
                  <Bar key={a.a} label={nameOf(a.a)} value={num(a.rounds)} max={num(played[0]?.rounds)} text={pct(a.rounds, totalRounds)} />
                ))}
              </div>
            </Section>
            <Section id="wanted" title="Locked games children tried" note="Taps on games that are still asleep (before the trial or the purchase).">
              {wanted.length ? (
                <div className="space-y-1.5">
                  {wanted.slice(0, 12).map((a) => (
                    <Bar key={a.a} label={nameOf(a.a)} value={num(a.asleep)} max={num(wanted[0]?.asleep)} text={fmt(a.asleep)} tone="amber" />
                  ))}
                </div>
              ) : (
                <p className="text-sm text-zinc-500 dark:text-zinc-400">None yet.</p>
              )}
            </Section>
          </div>

          <Section
            id="games"
            title="Games"
            note="Per game: rounds, how many were finished, time, mistakes per task and the difficulty level reached (0 = easiest). A quick exit (leaving within 5 seconds without solving anything) is not counted as a round."
          >
            <div className="space-y-6">
              {s.labels.realms.map((realm) => (
                <div key={realm.id} className="space-y-2">
                  <p className="text-sm font-medium text-zinc-700 dark:text-zinc-300">{realm.name}</p>
                  <Table
                    head={["Game", "Rounds", "Completed", "Average time", "Mistakes per task", "Level", "Quick exits"]}
                    rows={realm.activities.map((a) => {
                      const x = stat(a.id);
                      const rounds = num(x?.rounds);
                      return [
                        a.free ? `${a.name} (free)` : a.name,
                        fmt(rounds),
                        rounds ? pct(x?.done, rounds) : "–",
                        rounds ? seconds(x?.avg_sec) : "–",
                        rounds ? fmt(x?.miss_per_task, 2) : "–",
                        rounds ? `${fmt(x?.avg_level, 1)} (max ${fmt(x?.max_level)})` : "–",
                        fmt(x?.quick ?? 0),
                      ];
                    })}
                  />
                </div>
              ))}
            </div>
          </Section>

          <div className="grid gap-8 lg:grid-cols-2">
            <Section id="parents" title="The parent's path" note="Welcome screen, parent zone and the full version.">
              <div className="space-y-1.5">
                {path.map(([label, n]) => (
                  <Bar key={label} label={label} value={n} max={pathMax} text={fmt(n)} tone="cyan" />
                ))}
              </div>
            </Section>
            <Section id="access" title="Where rounds are played" note="Free games only, during the 3-day trial, or in the full version.">
              <div className="space-y-1.5">
                {(["free", "trial", "full"] as const).map((k) => {
                  const n = num(s.access.find((a) => a.access === k)?.rounds);
                  return <Bar key={k} label={access[k]} value={n} max={Math.max(1, totalRounds)} text={pct(n, totalRounds)} tone="rose" />;
                })}
              </div>
            </Section>
          </div>

          <Section id="visits" title="Coming back" note="Visits (the app on screen until it goes to the background) by days since the first launch.">
            <Table
              head={["Day", "Visits", "Average minutes", "Average rounds"]}
              rows={s.visits.map((v) => [v.day === 0 ? "First day" : v.day >= 30 ? "30+" : `Day ${v.day}`, fmt(v.visits), fmt(v.avg_min, 1), fmt(v.avg_rounds, 1)])}
            />
          </Section>

          <div className="grid gap-8 lg:grid-cols-3">
            <Section id="platforms" title="Devices">
              <Table
                narrow
                head={["Device", "Launches"]}
                rows={s.platforms.map((p) => [`${PLATFORM[p.platform ?? ""] ?? p.platform ?? "?"} ${p.device ?? ""}`.trim(), fmt(p.launches)])}
              />
            </Section>
            <Section id="languages" title="Languages">
              <Table narrow head={["Language", "Launches"]} rows={s.langs.map((l) => [LANG[l.lang ?? ""] ?? l.lang ?? "?", fmt(l.launches)])} />
            </Section>
            <Section id="versions" title="Versions">
              <Table narrow head={["Version", "Launches", "Rounds", "Errors"]} rows={s.builds.map((b) => [b.build ?? "?", fmt(b.launches), fmt(b.rounds), fmt(b.errors)])} />
            </Section>
          </div>
        </>
      )}

      <p className="text-xs text-zinc-500 dark:text-zinc-500">
        Anonymous: no device or install identifiers and nothing about the child. Parents can switch statistics off in the parent zone. See the{" "}
        <Link href={`/apps/${app.slug}/privacy-policy`} className="underline underline-offset-4">
          privacy policy
        </Link>
        .
      </p>
    </article>
  );
}
