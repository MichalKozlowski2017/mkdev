import Link from "next/link";
import { Bar, card, fmt, humanize, minutes, num, pct, Section, Table, Tile, type Num } from "./stats-ui";

/**
 * Statistics page of Yumopi (the squishy puzzle game). The data comes from its own service
 * (yumopi-stats.vercel.app/api/summary) without any identifiers: players are counted from a once-a-day mark of each phone.
 * Error texts are never shown here, only their number.
 */

interface LevelRow {
  /** null: a puzzle of the shop, outside the worlds. */
  world: string | null;
  /** The place on the path of its world, from 1. */
  n: Num;
  level: string;
  started: Num;
  finished: Num;
  /** Left with the back button. */
  quit: Num;
  median_sec: Num;
}

export interface YumopiSummary {
  kind: "yumopi";
  generatedAt: string;
  windowDays: number;
  since: string | null;
  totals: { launches: Num; installs: Num; visits: Num; hours: Num; visit_min: Num; started: Num; finished: Num; petting: Num; errors: Num };
  levels: LevelRow[];
  care: Record<string, number>;
  funnel: Record<string, number>;
  settings: { setting: string; turned_on: Num; turned_off: Num }[];
  daily: { day: string; new: Num; launches: Num; levels: Num; active: Num }[];
  visits: { days: string | null; visits: Num; avg_min: Num; avg_rounds: Num }[];
  builds: { build: string | null; launches: Num; rounds: Num; errors: Num }[];
  platforms: { platform: string | null; device: string | null; launches: Num }[];
  active: { today: Num; week: Num; month: Num };
  weeks: { week: string; active: Num; new: Num }[];
  months: { month: string; active: Num; new: Num }[];
  retention: { k: number; cohort: Num; returned: Num }[];
}

const WORLDS: Record<string, string> = {
  unicorn: "Unicorn",
  secret: "Lantern moth",
  squirrel: "Squirrel",
  frog: "Frog",
  takumo: "Takumo",
  nekinoko: "Nekinoko",
  hamumuri: "Hamumuri",
  gomochi: "Gomochi",
};

const SHOP_PUZZLES: Record<string, string> = {
  basket: "Basket of soft balls",
  search: "Messy drawer",
  wipe: "Dusty machine",
  laundry: "Laundry",
  window: "Shop window",
  stall: "Market stall",
  china: "China shelf",
  attic: "Back room",
};

const CARE: Record<string, string> = { pet: "Stroking", food: "Feeding", massage: "Massage", power: "Superpower" };
const PLATFORM: Record<string, string> = { ios: "iOS", android: "Android" };

/** The last 30 days, including days without any launch (empty columns). */
function last30(s: YumopiSummary): YumopiSummary["daily"] {
  const byDay = new Map(s.daily.map((d) => [d.day.slice(0, 10), d]));
  const end = new Date(`${s.generatedAt.slice(0, 10)}T12:00:00Z`);
  return Array.from({ length: 30 }, (_, i) => {
    const d = new Date(end);
    d.setUTCDate(end.getUTCDate() - 29 + i);
    const day = d.toISOString().slice(0, 10);
    return byDay.get(day) ?? { day, new: 0, launches: 0, levels: 0, active: 0 };
  });
}

/** Daily columns: active players, new installs on top of returning ones. */
function DailyChart({ days }: { days: YumopiSummary["daily"] }) {
  const total = (d: YumopiSummary["daily"][number]) => Math.max(num(d.active), num(d.new));
  const max = Math.max(1, ...days.map(total));
  return (
    <div className="space-y-2">
      <div className="flex h-40 items-end gap-[3px]">
        {days.map((d) => (
          <div key={d.day} className="flex h-full flex-1 flex-col justify-end" title={`${d.day}: ${fmt(d.active)} active players, ${fmt(d.new)} new installs, ${fmt(d.levels)} puzzles finished`}>
            <div className="rounded-t bg-zinc-300" style={{ height: `${(100 * (total(d) - num(d.new))) / max}%` }} />
            <div className="bg-zinc-800" style={{ height: `${(100 * num(d.new)) / max}%` }} />
          </div>
        ))}
      </div>
      <div className="flex justify-between text-xs text-zinc-500">
        <span>{days[0]?.day}</span>
        <span className="flex items-center gap-3">
          <span className="inline-flex items-center gap-1"><span className="h-2 w-2 rounded-sm bg-zinc-800" /> new install</span>
          <span className="inline-flex items-center gap-1"><span className="h-2 w-2 rounded-sm bg-zinc-300" /> returning</span>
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

const cohort = (s: YumopiSummary, k: number) => s.retention.find((r) => r.k === k)?.cohort;
const returnsOn = (s: YumopiSummary, k: number) => (num(cohort(s, k)) > 0 ? pct(s.retention.find((r) => r.k === k)?.returned, cohort(s, k)) : "–");

const sum = (rows: LevelRow[], key: "started" | "finished" | "quit") => rows.reduce((a, r) => a + num(r[key]), 0);
const levelCells = (r: LevelRow) => [fmt(r.started), pct(r.finished, r.started), pct(r.quit, r.started), minutes(r.median_sec)];

/** Worlds in the order of `WORLDS`, then any the page does not know yet. */
function worldsOf(levels: LevelRow[]): { id: string; name: string; rows: LevelRow[] }[] {
  const ids = [...new Set([...Object.keys(WORLDS), ...levels.flatMap((l) => l.world ?? [])])];
  return ids
    .map((id) => ({ id, name: WORLDS[id] ?? humanize(id), rows: levels.filter((l) => l.world === id).sort((a, b) => num(a.n) - num(b.n)) }))
    .filter((w) => w.rows.length > 0);
}

export function YumopiStats({ app, s }: { app: { slug: string; title: string }; s: YumopiSummary | null }) {
  const worlds = worldsOf(s?.levels ?? []);
  const shop = (s?.levels ?? []).filter((l) => !l.world).sort((a, b) => num(b.started) - num(a.started));
  const care = Object.entries(s?.care ?? {}).sort((a, b) => b[1] - a[1]);
  const careMax = Math.max(1, ...care.map(([, n]) => n));
  const f = s?.funnel ?? {};
  const numbered = (step: string) =>
    Object.entries(f)
      .filter(([key]) => key.startsWith(`${step}:`))
      .map(([key, n]) => [key.slice(step.length + 1), n] as [string, number]);
  const rooms = numbered("room").sort((a, b) => b[1] - a[1]);
  const roomMax = Math.max(1, ...rooms.map(([, n]) => n));
  const capsules = numbered("capsule").sort((a, b) => Number(a[0]) - Number(b[0]));
  const capsuleMax = Math.max(1, ...capsules.map(([, n]) => n));
  const purchase: [string, number][] = [
    ["Offer opened from the map", f["offer:map"] ?? 0],
    ["Offer opened from the shelf", f["offer:shelf"] ?? 0],
    ["Offer shown by the game", f["offer:auto"] ?? 0],
    ["Buy tapped", f.buy ?? 0],
    ["Bought", f["buy-done"] ?? 0],
    ["Waiting for approval", f["buy-waiting"] ?? 0],
    ["Cancelled", f["buy-cancelled"] ?? 0],
    ["Purchase failed", f["buy-error"] ?? 0],
    ["Restore tapped", f.restore ?? 0],
    ["Restored", f["restore-done"] ?? 0],
    ["Nothing to restore", f["restore-none"] ?? 0],
    ["Restore waiting or failed", (f["restore-waiting"] ?? 0) + (f["restore-error"] ?? 0)],
    ["Opened later (approved, or bought on another phone)", f.opened ?? 0],
  ];
  const switchedOn = num(s?.settings.find((x) => x.setting === "stats")?.turned_on);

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
          Live, anonymous numbers: how often people visit their squishies, which puzzles they finish and how they look after their little
          friends. No identifiers are collected: each phone reports itself as active once a day, so we can count players without knowing who
          they are. Last {s?.windowDays ?? 90} days, refreshed every 15 minutes.
        </p>
        {s ? <p className="text-xs text-zinc-500">Updated {new Date(s.generatedAt).toUTCString()}</p> : null}
      </header>

      {!s || num(s.totals.launches) === 0 ? (
        <section className={card}>
          <p className="text-zinc-600">No data yet. Statistics will appear here once people start playing.</p>
        </section>
      ) : (
        <>
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
            <Tile label="Active today" value={fmt(s.active.today)} sub="players" />
            <Tile label="This week" value={fmt(s.active.week)} sub="active players" />
            <Tile label="This month" value={fmt(s.active.month)} sub="active players" />
            <Tile label="New players" value={fmt(s.totals.installs)} sub="first launches" />
            <Tile label="Back on day 1" value={returnsOn(s, 1)} sub={`of ${fmt(cohort(s, 1))} installs`} />
            <Tile label="Back on day 7" value={returnsOn(s, 7)} sub={`of ${fmt(cohort(s, 7))} installs`} />
          </div>

          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
            <Tile label="Visits" value={fmt(s.totals.visits)} sub={`${fmt(s.totals.hours, 1)} h in the game`} />
            <Tile label="Visit" value={s.totals.visit_min === null ? "–" : `${fmt(s.totals.visit_min, 1)} min`} sub="on average" />
            <Tile label="Puzzles started" value={fmt(s.totals.started)} sub="in worlds and the shop" />
            <Tile label="Puzzles finished" value={fmt(s.totals.finished)} sub={`${pct(s.totals.finished, s.totals.started)} of those started`} />
            <Tile label="Stroking" value={fmt(s.totals.petting)} sub="room visits with it" />
            <Tile label="New squishies" value={fmt(capsules.reduce((a, [, n]) => a + n, 0))} sub="out of their capsules" />
          </div>

          <Section id="days" title="Players per day" note="Last 30 days. Active players, new installs on top of returning ones.">
            <DailyChart days={last30(s)} />
          </Section>

          <Section
            id="worlds"
            title="Puzzles by world"
            note="Every squishy has a world with a path of puzzles. Left: closed with the back button. The rest were closed together with the game. Typical time: half of the players were faster. Open a world to see its puzzles in the order they are played."
          >
            {worlds.length ? (
              <>
                <Table
                  head={["World", "Started", "Finished", "Left", "Puzzles reached"]}
                  rows={worlds.map((w) => {
                    const started = sum(w.rows, "started");
                    return [w.name, fmt(started), pct(sum(w.rows, "finished"), started), pct(sum(w.rows, "quit"), started), new Set(w.rows.map((r) => num(r.n))).size];
                  })}
                />
                <div className="divide-y divide-zinc-200 border-y border-zinc-200">
                  {worlds.map((w) => (
                    <details key={w.id} className="py-3">
                      <summary className="cursor-pointer text-sm font-medium text-zinc-900">{w.name}: puzzle by puzzle</summary>
                      <div className="pt-3">
                        <Table
                          narrow
                          head={["Puzzle", "Started", "Finished", "Left", "Typical time"]}
                          rows={w.rows.map((r) => [`${w.name} ${r.n ?? ""}`.trim(), ...levelCells(r)])}
                        />
                      </div>
                    </details>
                  ))}
                </div>
              </>
            ) : (
              <p className="text-sm text-zinc-500">None yet.</p>
            )}
          </Section>

          <Section id="shop" title="Puzzles in the shop" note="Puzzles of the little shop itself, between the worlds.">
            {shop.length ? (
              <Table
                narrow
                head={["Puzzle", "Started", "Finished", "Left", "Typical time"]}
                rows={shop.map((r) => [SHOP_PUZZLES[r.level] ?? humanize(r.level), ...levelCells(r)])}
              />
            ) : (
              <p className="text-sm text-zinc-500">None yet.</p>
            )}
          </Section>

          <div className="grid gap-8 lg:grid-cols-2">
            <Section id="care" title="Looking after squishies" note="Each kind of care counts once per visit to a room.">
              {care.length ? (
                <div className="space-y-1.5">
                  {care.map(([id, n]) => (
                    <Bar key={id} label={CARE[id] ?? humanize(id)} value={n} max={careMax} text={fmt(n)} tone="cyan" />
                  ))}
                </div>
              ) : (
                <p className="text-sm text-zinc-500">None yet.</p>
              )}
            </Section>
            <Section id="rooms" title="Rooms" note="Whose room players open.">
              {rooms.length ? (
                <div className="space-y-1.5">
                  {rooms.map(([id, n]) => (
                    <Bar key={id} label={WORLDS[id] ?? humanize(id)} value={n} max={roomMax} text={fmt(n)} />
                  ))}
                </div>
              ) : (
                <p className="text-sm text-zinc-500">None yet.</p>
              )}
            </Section>
          </div>

          <div className="grid gap-8 lg:grid-cols-2">
            <Section id="capsules" title="Squishies found" note="How many players got their first squishy, their second, and so on.">
              {capsules.length ? (
                <div className="space-y-1.5">
                  {capsules.map(([n, count]) => (
                    <Bar key={n} label={`Squishy ${n}`} value={count} max={capsuleMax} text={fmt(count)} tone="amber" />
                  ))}
                </div>
              ) : (
                <p className="text-sm text-zinc-500">None yet.</p>
              )}
            </Section>
            <Section id="places" title="Places" note="How often they were opened.">
              <Table narrow head={["Place", "Opened"]} rows={[["Map", fmt(f.map ?? 0)], ["Shelf with squishies", fmt(f.shelf ?? 0)], ["Party", fmt(f.party ?? 0)]]} />
            </Section>
          </div>

          <Section id="purchase" title="The whole game" note="The one-time purchase that opens every world, from the offer to the answer of the store. Never a price or any transaction data.">
            <Table narrow head={["Step", "Count"]} rows={purchase.map(([label, n]) => [label, fmt(n)])} />
          </Section>

          <Section
            id="returns"
            title="Coming back"
            note="Of the players who first opened the game at least N days ago, how many played exactly on day N (counted without an id: on these days the phone reports the days since its first launch)."
          >
            <Table narrow head={["Day", "Installs", "Came back", "Share"]} rows={s.retention.map((r) => [`Day ${r.k}`, fmt(r.cohort), fmt(r.returned), pct(r.returned, r.cohort)])} />
            <div className="grid gap-8 pt-2 lg:grid-cols-2">
              <Table narrow head={["Week from", "Active", "New"]} rows={s.weeks.map((w) => [w.week, fmt(w.active), fmt(w.new)])} />
              <Table narrow head={["Month", "Active", "New"]} rows={s.months.map((m) => [m.month, fmt(m.active), fmt(m.new)])} />
            </div>
          </Section>

          <Section id="visits" title="Visits" note="Visits (the app on screen until it goes to the background) by days since the first launch, in ranges.">
            <Table narrow head={["Day", "Visits", "Average minutes", "Puzzles per visit"]} rows={s.visits.map((v) => [visitDays(v.days), fmt(v.visits), fmt(v.avg_min, 1), fmt(v.avg_rounds, 2)])} />
          </Section>

          <div className="grid gap-8 lg:grid-cols-2">
            <Section id="platforms" title="Devices">
              <Table narrow head={["Device", "Launches"]} rows={s.platforms.map((p) => [`${PLATFORM[p.platform ?? ""] ?? p.platform ?? "?"} ${p.device ?? ""}`.trim(), fmt(p.launches)])} />
            </Section>
            <Section id="versions" title="Versions">
              <Table narrow head={["Version", "Launches", "Puzzles", "Errors"]} rows={s.builds.map((b) => [b.build ?? "?", fmt(b.launches), fmt(b.rounds), fmt(b.errors)])} />
            </Section>
          </div>
        </>
      )}

      <p className="text-xs text-zinc-500">
        Anonymous: no player, device, install or advertising identifiers. Players can switch statistics off under the shelves with their
        squishies; nothing more is sent then{switchedOn > 0 ? ` (switched back on ${fmt(switchedOn)} times)` : ""}. See the{" "}
        <Link href={`/apps/${app.slug}/privacy-policy`} className="underline underline-offset-4">
          privacy policy
        </Link>
        .
      </p>
    </article>
  );
}
