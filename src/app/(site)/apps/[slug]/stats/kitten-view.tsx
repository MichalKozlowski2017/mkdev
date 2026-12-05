import Link from "next/link";
import { Bar, card, fmt, humanize, num, pct, Section, Table, Tile, type Num } from "./stats-ui";

/**
 * Statistics page of Miaumi (the 3D virtual kitten game, "kitten" in the code). The data comes from its own service
 * (kitten-stats.vercel.app/api/summary) without any identifiers: players are counted from a once-a-day mark of each phone.
 * Never the kitten's name or anything else a player typed.
 */

export interface KittenSummary {
  kind: "kitten";
  generatedAt: string;
  windowDays: number;
  since: string | null;
  totals: {
    launches: Num;
    installs: Num;
    named: Num;
    visits: Num;
    hours: Num;
    visit_min: Num;
    returns: Num;
    uses: Num;
    rounds: Num;
    feeds: Num;
    buttons_spent: Num;
    wishes: Num;
    cured: Num;
    errors: Num;
  };
  /** How the kitten was found after time away, by hours away as a range ("4-7"). */
  returns: { gone: string | null; n: Num; fine: Num; at_vet: Num; ill: Num; messes: Num }[];
  moods: Record<string, number>;
  uses: { id: string; n: Num; away: Num; mood: Num; busy: Num }[];
  games: { game: string; rounds: Num; avg_score: Num; best: Num; finished: Num; records: Num }[];
  feeds: { food: string; n: Num; full: Num }[];
  buys: { id: string; slot: string | null; n: Num; buttons: Num }[];
  cures: { id: string; result: string; n: Num }[];
  wishes: Record<string, number>;
  funnel: Record<string, number>;
  settings: { setting: string; turned_on: Num; turned_off: Num }[];
  daily: { day: string; new: Num; launches: Num; returns: Num; active: Num }[];
  visits: { days: string | null; visits: Num; avg_min: Num; avg_rounds: Num }[];
  builds: { build: string | null; launches: Num; returns: Num; errors: Num }[];
  platforms: { platform: string | null; device: string | null; launches: Num }[];
  active: { today: Num; week: Num; month: Num };
  weeks: { week: string; active: Num; new: Num }[];
  months: { month: string; active: Num; new: Num }[];
  retention: { k: number; cohort: Num; returned: Num }[];
}

const TOOLS: Record<string, string> = {
  scoop: "Litter scoop",
  wash: "Bath",
  brush: "Brush",
  clipper: "Claw clipper",
  heal: "Vet kit",
  feed: "Food",
  treat: "Treat",
  tricks: "Tricks",
  fish: "Fishing",
  wand: "Feather wand",
  laser: "Laser",
  ball: "Ball",
  easel: "Painting",
  basket: "Toy basket",
  mouse: "Blanket mouse",
  hide: "Hide and seek",
  cups: "Shell game",
  lamp: "Lamp",
  garden: "Garden",
  bubbles: "Bubbles",
  hurdles: "Hurdle race",
  wheel: "Wheel",
};

const GAMES: Record<string, string> = { fish: "Fishing", cups: "Shell game", hurdles: "Hurdle race" };
const FOODS: Record<string, string> = { dry: "Dry food", wet: "Wet food", fish: "Fish", treat: "Treat" };

const MOODS: Record<string, string> = {
  happy: "Happy",
  content: "Content",
  sleepy: "Sleepy",
  hungry: "Hungry",
  dirty: "Dirty",
  bored: "Bored",
  lonely: "Lonely",
  offended: "Offended",
  sick: "Sick",
  away: "At the vet",
};
const MOOD_TONE: Record<string, "cyan" | "violet" | "rose" | "amber"> = { happy: "cyan", content: "cyan", sleepy: "violet", sick: "rose", away: "rose", offended: "rose" };

const PACKS: Record<string, string> = { winter: "Winter evening", japan: "Japanese garden", supporter: "Kitten supporter" };

const SETTINGS: Record<string, string> = { music: "music", sounds: "sounds", calls: "reminders", stats: "statistics" };
const PLATFORM: Record<string, string> = { ios: "iOS", android: "Android" };

/** The last 30 days, including days without any launch (empty columns). */
function last30(s: KittenSummary): KittenSummary["daily"] {
  const byDay = new Map(s.daily.map((d) => [d.day.slice(0, 10), d]));
  const end = new Date(`${s.generatedAt.slice(0, 10)}T12:00:00Z`);
  return Array.from({ length: 30 }, (_, i) => {
    const d = new Date(end);
    d.setUTCDate(end.getUTCDate() - 29 + i);
    const day = d.toISOString().slice(0, 10);
    return byDay.get(day) ?? { day, new: 0, launches: 0, returns: 0, active: 0 };
  });
}

/** Daily columns: active players, new installs on top of returning ones. */
function DailyChart({ days }: { days: KittenSummary["daily"] }) {
  const total = (d: KittenSummary["daily"][number]) => Math.max(num(d.active), num(d.new));
  const max = Math.max(1, ...days.map(total));
  return (
    <div className="space-y-2">
      <div className="flex h-40 items-end gap-[3px]">
        {days.map((d) => (
          <div key={d.day} className="flex h-full flex-1 flex-col justify-end" title={`${d.day}: ${fmt(d.active)} active players, ${fmt(d.new)} new installs, ${fmt(d.returns)} visits`}>
            <div className="rounded-t bg-violet-500/30" style={{ height: `${(100 * (total(d) - num(d.new))) / max}%` }} />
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

/** "0" → "Install day", "1" → "Day 1", "2-3" → "Days 2–3", "180+" → "Day 180 on". */
function visitDays(days: string | null): string {
  if (!days) return "?";
  if (days === "0") return "Install day";
  if (days.endsWith("+")) return `Day ${days.slice(0, -1)} on`;
  return days.includes("-") ? `Days ${days.replace("-", "–")}` : `Day ${days}`;
}

/** "0" → "Under an hour", "4-7" → "4–7 hours", "97+" → "4 days or more". */
function hoursAway(gone: string | null): string {
  if (!gone) return "?";
  if (gone === "0") return "Under an hour";
  if (gone === "97+") return "4 days or more";
  if (gone.endsWith("+")) return `${gone.slice(0, -1)}+ hours`;
  return gone.includes("-") ? `${gone.replace("-", "–")} hours` : gone === "1" ? "1 hour" : `${gone} hours`;
}

const cohort = (s: KittenSummary, k: number) => s.retention.find((r) => r.k === k)?.cohort;
const returnsOn = (s: KittenSummary, k: number) => (num(cohort(s, k)) > 0 ? pct(s.retention.find((r) => r.k === k)?.returned, cohort(s, k)) : "–");

export function KittenStats({ app, s }: { app: { slug: string; title: string }; s: KittenSummary | null }) {
  const moods = Object.entries(s?.moods ?? {}).sort((a, b) => b[1] - a[1]);
  const moodTotal = moods.reduce((a, [, n]) => a + n, 0);
  const moodMax = Math.max(1, ...moods.map(([, n]) => n));
  const uses = s?.uses ?? [];
  const useMax = Math.max(1, ...uses.map((u) => num(u.n)));
  const wishes = Object.entries(s?.wishes ?? {}).sort((a, b) => b[1] - a[1]);
  const wishMax = Math.max(1, ...wishes.map(([, n]) => n));
  const f = s?.funnel ?? {};
  const packIds = ["winter", "japan", "supporter"];
  const packs: [string, number][] = [
    ["Shop opened", f.shop ?? 0],
    ...packIds.map((id) => [`Pack opened: ${PACKS[id]}`, f[`pack:${id}`] ?? 0] as [string, number]),
    ["Grown-up question answered", f["gate:true"] ?? 0],
    ["Grown-up question failed", f["gate:false"] ?? 0],
    ["Buying locked for a while", f["gate:locked"] ?? 0],
    ...packIds.map((id) => [`Bought: ${PACKS[id]}`, f[`buy:${id}:bought`] ?? 0] as [string, number]),
    ["Waiting for a parent (pending)", packIds.reduce((a, id) => a + (f[`buy:${id}:pending`] ?? 0), 0)],
    ["Cancelled or failed", packIds.reduce((a, id) => a + (f[`buy:${id}:failed`] ?? 0), 0)],
    ["Purchases restored", f["restore:true"] ?? 0],
    ["Arrived later (approved, or bought on another phone)", f.confirmed ?? 0],
  ];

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
          Live, anonymous numbers: how often people look in on their kitten, how they find it after time away, what they do together and what
          they buy. No identifiers are collected: each phone reports itself as active once a day, so we can count players without knowing who
          they are. Last {s?.windowDays ?? 90} days, refreshed every 15 minutes.
        </p>
        {s ? <p className="text-xs text-zinc-500 dark:text-zinc-500">Updated {new Date(s.generatedAt).toUTCString()}</p> : null}
      </header>

      {!s || num(s.totals.launches) === 0 ? (
        <section className={card}>
          <p className="text-zinc-600 dark:text-zinc-400">No data yet. Statistics will appear here once people start playing.</p>
        </section>
      ) : (
        <>
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
            <Tile label="Active today" value={fmt(s.active.today)} sub="players" />
            <Tile label="This week" value={fmt(s.active.week)} sub="active players" />
            <Tile label="This month" value={fmt(s.active.month)} sub="active players" />
            <Tile label="New kittens" value={fmt(s.totals.installs)} sub={`${pct(s.totals.named, s.totals.installs)} got a name`} />
            <Tile label="Back on day 1" value={returnsOn(s, 1)} sub={`of ${fmt(cohort(s, 1))} installs`} />
            <Tile label="Back on day 7" value={returnsOn(s, 7)} sub={`of ${fmt(cohort(s, 7))} installs`} />
          </div>

          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
            <Tile label="Visits" value={fmt(s.totals.visits)} sub={`${fmt(s.totals.hours, 1)} h with the kitten`} />
            <Tile label="Visit" value={`${fmt(s.totals.visit_min, 1)} min`} sub="on average" />
            <Tile label="Things done" value={fmt(s.totals.uses)} sub="care and play" />
            <Tile label="Games" value={fmt(s.totals.rounds)} sub="with a score" />
            <Tile label="Buttons spent" value={fmt(s.totals.buttons_spent)} sub="in the shop" />
            <Tile label="Wishes" value={fmt(s.totals.wishes)} sub="came true" />
          </div>

          <Section id="days" title="Players per day" note="Last 30 days. Active players, new installs on top of returning ones.">
            <DailyChart days={last30(s)} />
          </Section>

          <Section
            id="found"
            title="How the kitten is found"
            note="Each time the game comes back to the screen: how long it was away, and how the kitten was doing then (fine: happy or content; messes: new ones it made while alone)."
          >
            <Table
              head={["Away for", "Visits", "Fine", "At the vet", "Ill", "Messes"]}
              rows={s.returns.map((r) => [hoursAway(r.gone), fmt(r.n), pct(r.fine, r.n), pct(r.at_vet, r.n), pct(r.ill, r.n), fmt(r.messes, 2)])}
            />
            {moods.length ? (
              <div className="space-y-1.5 pt-2">
                {moods.map(([mood, n]) => (
                  <Bar key={mood} label={MOODS[mood] ?? humanize(mood)} value={n} max={moodMax} text={pct(n, moodTotal)} tone={MOOD_TONE[mood] ?? "amber"} />
                ))}
              </div>
            ) : null}
          </Section>

          <Section
            id="together"
            title="Care and play"
            note="Tools from the bar in each room. Refused: the kitten was at the vet, not in the mood, or busy with something else."
          >
            <div className="space-y-1.5">
              {uses.map((u) => (
                <Bar key={u.id} label={TOOLS[u.id] ?? humanize(u.id)} value={num(u.n)} max={useMax} text={fmt(u.n)} tone="cyan" />
              ))}
            </div>
            <Table
              head={["Tool", "Used", "At the vet", "Not in the mood", "Busy"]}
              rows={uses.filter((u) => num(u.away) + num(u.mood) + num(u.busy) > 0).map((u) => [TOOLS[u.id] ?? humanize(u.id), fmt(u.n), fmt(u.away), fmt(u.mood), fmt(u.busy)])}
            />
          </Section>

          <div className="grid gap-8 lg:grid-cols-2">
            <Section id="games" title="Games" note="Games with a score. Finished: played to the end rather than left halfway.">
              <Table
                narrow
                head={["Game", "Played", "Score", "Best", "Finished", "Records"]}
                rows={s.games.map((g) => [GAMES[g.game] ?? humanize(g.game), fmt(g.rounds), fmt(g.avg_score, 1), fmt(g.best), pct(g.finished, g.rounds), fmt(g.records)])}
              />
            </Section>
            <Section id="food" title="Food" note="Bowls served. Full: the kitten had eaten enough and left it.">
              <Table narrow head={["Food", "Served", "Full"]} rows={s.feeds.map((x) => [FOODS[x.food] ?? humanize(x.food), fmt(x.n), pct(x.full, x.n)])} />
            </Section>
          </div>

          <div className="grid gap-8 lg:grid-cols-2">
            <Section id="wishes" title="Wishes come true" note="What the kitten dreamed of when the player made it happen.">
              {wishes.length ? (
                <div className="space-y-1.5">
                  {wishes.map(([id, n]) => (
                    <Bar key={id} label={TOOLS[id] ?? humanize(id)} value={n} max={wishMax} text={fmt(n)} tone="amber" />
                  ))}
                </div>
              ) : (
                <p className="text-sm text-zinc-500 dark:text-zinc-400">None yet.</p>
              )}
            </Section>
            <Section id="vet" title="At the vet" note={`Remedies given, and how it went. Kittens cured: ${fmt(s.totals.cured)}.`}>
              <Table narrow head={["Remedy", "Result", "Times"]} rows={s.cures.map((c) => [humanize(c.id), humanize(c.result), fmt(c.n)])} />
            </Section>
          </div>

          <Section id="shop" title="The button shop" note="What players buy with the buttons the kitten earns (never with money).">
            <Table head={["Item", "Where", "Bought", "Buttons"]} rows={s.buys.map((b) => [humanize(b.id), b.slot ? humanize(b.slot) : "supplies", fmt(b.n), fmt(b.buttons)])} />
          </Section>

          <div className="grid gap-8 lg:grid-cols-2">
            <Section id="packs" title="Theme packs" note="The one-time paid packs: a grown-up question comes before every purchase.">
              <Table narrow head={["Step", "Count"]} rows={packs.map(([label, n]) => [label, fmt(n)])} />
            </Section>
            <Section id="settings" title="Settings" note="Switches turned on and off. Statistics switched off send nothing more, not even that change, so only switching them back on is counted.">
              <Table narrow head={["Setting", "On", "Off"]} rows={s.settings.map((x) => [SETTINGS[x.setting] ?? x.setting, fmt(x.turned_on), x.setting === "stats" ? "–" : fmt(x.turned_off)])} />
            </Section>
          </div>

          <Section
            id="returns"
            title="Coming back"
            note="Of the players who got their kitten at least N days ago, how many looked in exactly on day N (counted without an id: the phone reports the days since its install)."
          >
            <Table head={["Day", "Installs", "Came back", "Share"]} rows={s.retention.map((r) => [`Day ${r.k}`, fmt(r.cohort), fmt(r.returned), pct(r.returned, r.cohort)])} />
            <div className="grid gap-8 pt-2 lg:grid-cols-2">
              <Table narrow head={["Week from", "Active", "New"]} rows={s.weeks.map((w) => [w.week, fmt(w.active), fmt(w.new)])} />
              <Table narrow head={["Month", "Active", "New"]} rows={s.months.map((m) => [m.month, fmt(m.active), fmt(m.new)])} />
            </div>
          </Section>

          <Section id="visits" title="Visits" note="Visits (the app on screen until it goes to the background) by days since the kitten came home, in ranges.">
            <Table head={["Day", "Visits", "Average minutes", "Games per visit"]} rows={s.visits.map((v) => [visitDays(v.days), fmt(v.visits), fmt(v.avg_min, 1), fmt(v.avg_rounds, 2)])} />
          </Section>

          <div className="grid gap-8 lg:grid-cols-2">
            <Section id="platforms" title="Devices">
              <Table narrow head={["Device", "Launches"]} rows={s.platforms.map((p) => [`${PLATFORM[p.platform ?? ""] ?? p.platform ?? "?"} ${p.device ?? ""}`.trim(), fmt(p.launches)])} />
            </Section>
            <Section id="versions" title="Versions">
              <Table narrow head={["Version", "Launches", "Visits", "Errors"]} rows={s.builds.map((b) => [b.build ?? "?", fmt(b.launches), fmt(b.returns), fmt(b.errors)])} />
            </Section>
          </div>
        </>
      )}

      <p className="text-xs text-zinc-500 dark:text-zinc-500">
        Anonymous: no device, install or advertising identifiers, and never the kitten&apos;s name. Players can switch statistics off in the
        settings. See the{" "}
        <Link href={`/apps/${app.slug}/privacy-policy`} className="underline underline-offset-4">
          privacy policy
        </Link>
        .
      </p>
    </article>
  );
}
