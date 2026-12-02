import Link from "next/link";
import { Bar, card, fmt, minutes, num, pct, Section, Table, Tile, type Num } from "./stats-ui";

/**
 * Statistics page of Na Literę (a Polish word game). The data comes from its own service
 * (letters-stats.vercel.app/api/summary) without any identifiers: players are counted from a once-a-day mark of each phone.
 * Words are only the ones the game accepted; nothing a player typed is ever sent.
 */

export interface LettersSummary {
  kind: "letters";
  generatedAt: string;
  windowDays: number;
  since: string | null;
  totals: { launches: Num; installs: Num; rounds: Num; visits: Num; hours: Num; visit_min: Num; visit_rounds: Num; shares: Num; errors: Num };
  modes: {
    mode: string;
    rounds: Num;
    avg_score: Num;
    avg_words: Num;
    avg_sec: Num;
    quit: Num;
    killed: Num;
    resumed: Num;
    unknown_per_round: Num;
    backspaces_per_round: Num;
  }[];
  grades: { grade: number; days: Num }[];
  school: { level: number; duels: Num; wins: Num; ties: Num; losses: Num; promoted: Num; killed: Num; avg_score: Num; full: Num }[];
  letters: { letter: string; rounds: Num; classic_score: Num; classic_empty: Num }[];
  topWords: { cat: string; word: string; n: Num }[];
  rareWords: { cat: string; word: string; n: Num }[];
  categories: { cat: string; words: Num; typos: Num; avg_rarity: Num }[];
  tasks: { task: string; met: Num }[];
  funnel: Record<string, number>;
  ads: Record<string, number>;
  shares: Record<string, number>;
  settings: { setting: string; turned_on: Num; turned_off: Num }[];
  daily: { day: string; new: Num; launches: Num; rounds: Num; active?: Num }[];
  /** By days since install as a range ("0", "2-3", "180+"). */
  visits: { days: string | null; visits: Num; avg_min: Num; avg_rounds: Num }[];
  builds: { build: string | null; launches: Num; rounds: Num; errors: Num }[];
  platforms: { platform: string | null; device: string | null; launches: Num }[];
  /** Active players (each phone reports itself once a day, week and month); missing before the service had them. */
  active?: { today: Num; week: Num; month: Num };
  weeks?: { week: string; active: Num; new: Num }[];
  months?: { month: string; active: Num; new: Num }[];
  /** Players active k days after their install, of those installed at least k days ago. */
  retention?: { k: number; cohort: Num; returned: Num }[];
}

const MODES: Record<string, string> = {
  daily: "Letter of the day: card 1",
  ladder2: "Letter of the day: card 2",
  ladder3: "Letter of the day: card 3",
  school: "School duel",
  training: "Training",
  list: "Free list",
  tutorial: "First round (tutorial)",
};
const MODE_ORDER = ["daily", "ladder2", "ladder3", "school", "training", "list", "tutorial"];

const CATEGORIES: Record<string, string> = {
  country: "Country",
  city: "City",
  name: "First name",
  animal: "Animal",
  plant: "Plant",
  fruitveg: "Fruit or vegetable",
  carbrand: "Car brand",
  job: "Job",
  sport: "Sport",
  dish: "Dish",
};

/** The Polish school scale, as the game grades the letter of the day. */
const GRADES: Record<number, string> = { 1: "1 · fail", 2: "2 · pass", 3: "3 · fair", 4: "4 · good", 5: "5 · very good", 6: "6 · excellent" };

const TASKS: Record<string, string> = {
  daily: "Play the letter of the day",
  gold: "A gold stamp",
  shiny3: "Three silver or gold stamps in a round",
  longword: "A word of 10+ letters",
  polish: "A word with a Polish letter",
  training: "A training round",
  list10: "10+ words on a list",
  schoolFull: "A full sheet in the School",
  school12: "12+ words in a School duel",
  column4: "Four words in one School column",
  fullRound: "All four columns in a round",
  short4: "A word of at most 4 letters",
  twoParts: "A two-part name",
  double: "A word with a doubled letter",
  gold2: "Two gold stamps in a round",
  schoolGold: "A gold stamp in the School",
};

const SCREENS: Record<string, string> = {
  daily: "Letter of the day",
  ranked: "School",
  training: "Training",
  list: "Free list",
  stats: "My statistics",
  journal: "Grade book",
  settings: "Settings",
};

const SETTINGS: Record<string, string> = {
  sound: "sound",
  haptics: "vibration",
  keyHaptics: "key vibration",
  reportWords: "reporting unknown words",
  stats: "statistics",
};

const PLATFORM: Record<string, string> = { ios: "iOS", android: "Android" };

/** School classes as the game names them: grades 1–8, the final exam, three university years, the professor. */
function className(level: number): string {
  if (level <= 8) return `Grade ${level}`;
  if (level === 9) return "Final exam";
  if (level < 13) return `University, year ${level - 9}`;
  return "Professor";
}

/** The last 30 days, including days without any launch (empty columns). */
function last30(s: LettersSummary): LettersSummary["daily"] {
  const byDay = new Map(s.daily.map((d) => [d.day.slice(0, 10), d]));
  const end = new Date(`${s.generatedAt.slice(0, 10)}T12:00:00Z`);
  return Array.from({ length: 30 }, (_, i) => {
    const d = new Date(end);
    d.setUTCDate(end.getUTCDate() - 29 + i);
    const day = d.toISOString().slice(0, 10);
    return byDay.get(day) ?? { day, new: 0, launches: 0, rounds: 0, active: 0 };
  });
}

/** Daily columns: active players (or launches, for days before the game reported active players). */
function DailyChart({ days, players }: { days: LettersSummary["daily"]; players: boolean }) {
  const total = (d: LettersSummary["daily"][number]) => (players ? Math.max(num(d.active), num(d.new)) : num(d.launches));
  const max = Math.max(1, ...days.map(total));
  return (
    <div className="space-y-2">
      <div className="flex h-40 items-end gap-[3px]">
        {days.map((d) => (
          <div key={d.day} className="flex h-full flex-1 flex-col justify-end" title={`${d.day}: ${players ? `${fmt(d.active)} active players, ` : ""}${fmt(d.launches)} launches, ${fmt(d.new)} new installs, ${fmt(d.rounds)} rounds`}>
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

const cohort = (s: LettersSummary, k: number) => s.retention?.find((r) => r.k === k)?.cohort;
const returns = (s: LettersSummary, k: number) => (num(cohort(s, k)) > 0 ? pct(s.retention?.find((r) => r.k === k)?.returned, cohort(s, k)) : "–");

export function LettersStats({ app, s }: { app: { slug: string; title: string }; s: LettersSummary | null }) {
  const players = (s?.daily ?? []).some((d) => num(d.active) > 0);
  const rounds = num(s?.totals.rounds);
  const modes = [...(s?.modes ?? [])].sort((a, b) => MODE_ORDER.indexOf(a.mode) - MODE_ORDER.indexOf(b.mode));
  const graded = (s?.grades ?? []).reduce((a, g) => a + num(g.days), 0);
  const gradeMax = Math.max(1, ...(s?.grades ?? []).map((g) => num(g.days)));
  const f = s?.funnel ?? {};
  const screens = Object.entries(f)
    .filter(([k]) => k.startsWith("menu:"))
    .map(([k, n]) => [SCREENS[k.slice(5)] ?? k.slice(5), n] as const)
    .sort((a, b) => b[1] - a[1]);
  const screenMax = Math.max(1, ...screens.map(([, n]) => n));
  const offer: [string, number][] = [
    ["Offer seen (settings)", f.offer ?? 0],
    ["Buy button tapped", f.buy_tap ?? 0],
    ["Purchased", f["buy:bought"] ?? 0],
    ["Purchase cancelled", f["buy:cancelled"] ?? 0],
    ["Purchase failed", f["buy:failed"] ?? 0],
    ["Purchase restored", f["restore:true"] ?? 0],
  ];
  const offerMax = Math.max(1, ...offer.map(([, n]) => n));
  const extras: [string, number][] = [
    ["Rule cards read", Object.entries(f).filter(([k]) => k.startsWith("intro:")).reduce((a, [, n]) => a + n, 0)],
    ["Tasks of the day opened", f.tasks ?? 0],
    ["Certificate opened", f.certificate ?? 0],
    ["Letters of the day card opened", f.alphabet ?? 0],
    ["Results shared", num(s?.totals.shares)],
    ["Leaderboard opened", s?.shares.leaderboard ?? 0],
  ];
  const extrasMax = Math.max(1, ...extras.map(([, n]) => n));
  const tasks = s?.tasks ?? [];
  const taskMax = Math.max(1, ...tasks.map((t) => num(t.met)));
  const wordsBy = (cat: string) => (s?.topWords ?? []).filter((w) => w.cat === cat).slice(0, 5);
  const cats = (s?.categories ?? []).map((c) => c.cat);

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
          Live, anonymous numbers: which modes people play, how the letter of the day is graded, how far they get in the School and which words
          they know. No identifiers are collected: each phone reports itself as active once a day, so we can count players without knowing who
          they are. Last {s?.windowDays ?? 90} days, refreshed every
          15 minutes.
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
            <Tile label="Active today" value={fmt(s.active?.today)} sub="players" />
            <Tile label="This week" value={fmt(s.active?.week)} sub="active players" />
            <Tile label="This month" value={fmt(s.active?.month)} sub="active players" />
            <Tile label="New installs" value={fmt(s.totals.installs)} sub={`last ${s.windowDays} days`} />
            <Tile label="Back on day 1" value={returns(s, 1)} sub={`of ${fmt(cohort(s, 1))} installs`} />
            <Tile label="Back on day 7" value={returns(s, 7)} sub={`of ${fmt(cohort(s, 7))} installs`} />
          </div>

          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
            <Tile label="Launches" value={fmt(s.totals.launches)} />
            <Tile label="Rounds" value={fmt(s.totals.rounds)} sub={`${fmt(s.totals.hours, 1)} h in the app`} />
            <Tile label="Visit" value={`${fmt(s.totals.visit_min, 1)} min`} sub="on average" />
            <Tile label="Rounds per visit" value={fmt(s.totals.visit_rounds, 1)} />
            <Tile label="Shares" value={fmt(s.totals.shares)} sub="results and certificates" />
          </div>

          <Section
            id="days"
            title={players ? "Players per day" : "Launches per day"}
            note={players ? "Last 30 days. Active players, new installs on top of returning ones." : "Last 30 days. New installs on top of returning launches."}
          >
            <DailyChart days={last30(s)} players={players} />
          </Section>

          <Section
            id="modes"
            title="Modes"
            note="Per mode: rounds, points, accepted words and time. Finished early: ended with the Finish button. Closed mid-round: the app was closed during the round and the game settled it later."
          >
            <Table
              head={["Mode", "Rounds", "Share", "Points", "Words", "Time", "Finished early", "Closed mid-round", "Unknown words"]}
              rows={modes.map((m) => [
                MODES[m.mode] ?? m.mode,
                fmt(m.rounds),
                pct(m.rounds, rounds),
                fmt(m.avg_score),
                fmt(m.avg_words, 1),
                minutes(m.avg_sec),
                pct(m.quit, m.rounds),
                pct(m.killed, m.rounds),
                fmt(m.unknown_per_round, 1),
              ])}
            />
          </Section>

          <div className="grid gap-8 lg:grid-cols-2">
            <Section id="grades" title="Grades of the day" note="The letter of the day is graded on the Polish school scale after its three cards.">
              {graded ? (
                <div className="space-y-1.5">
                  {[1, 2, 3, 4, 5, 6].map((g) => {
                    const n = num(s.grades.find((x) => x.grade === g)?.days);
                    return <Bar key={g} label={GRADES[g]!} value={n} max={gradeMax} text={pct(n, graded)} tone={g >= 5 ? "cyan" : g <= 2 ? "rose" : "violet"} />;
                  })}
                </div>
              ) : (
                <p className="text-sm text-zinc-500 dark:text-zinc-400">No graded days yet.</p>
              )}
            </Section>
            <Section id="tasks" title="Tasks of the day" note="How often each task was met (three a day, the same for everyone).">
              {tasks.length ? (
                <div className="space-y-1.5">
                  {tasks.map((t) => (
                    <Bar key={t.task} label={TASKS[t.task] ?? t.task} value={num(t.met)} max={taskMax} text={fmt(t.met)} tone="amber" />
                  ))}
                </div>
              ) : (
                <p className="text-sm text-zinc-500 dark:text-zinc-400">None met yet.</p>
              )}
            </Section>
          </div>

          <Section id="school" title="School" note="Duels per class: wins against the opponent of that class, promotions (three wins move a player up) and full sheets.">
            <Table
              head={["Class", "Duels", "Won", "Tied", "Lost", "Promotions", "Points", "Full sheet", "Closed mid-duel"]}
              rows={s.school.map((c) => [
                className(c.level),
                fmt(c.duels),
                pct(c.wins, c.duels),
                pct(c.ties, c.duels),
                pct(c.losses, c.duels),
                fmt(c.promoted),
                fmt(c.avg_score),
                pct(c.full, c.duels),
                fmt(c.killed),
              ])}
            />
          </Section>

          <Section id="letters" title="Letters" note="Rounds per letter, and in the four-column modes (letter of the day, training) the average points and empty columns.">
            <Table
              head={["Letter", "Rounds", "Points (4 columns)", "Empty columns"]}
              rows={s.letters.map((l) => [l.letter, fmt(l.rounds), fmt(l.classic_score), fmt(l.classic_empty, 2)])}
            />
          </Section>

          <Section id="words" title="Words" note="Accepted words only. Rarity runs from 0 (everyone knows it) to 5 (hardly anyone does); a typo stamp is a word accepted one letter away from its spelling.">
            <Table
              head={["Column", "Words", "Typo stamps", "Average rarity"]}
              rows={s.categories.map((c) => [CATEGORIES[c.cat] ?? c.cat, fmt(c.words), pct(c.typos, c.words), fmt(c.avg_rarity, 2)])}
            />
            <div className="grid gap-4 pt-2 sm:grid-cols-2 lg:grid-cols-3">
              {cats.map((c) => (
                <div key={c} className="space-y-1">
                  <p className="text-sm font-medium text-zinc-700 dark:text-zinc-300">{CATEGORIES[c] ?? c}</p>
                  <ol className="space-y-0.5 text-sm text-zinc-600 dark:text-zinc-400">
                    {wordsBy(c).map((w) => (
                      <li key={w.word} className="flex justify-between gap-3">
                        <span className="truncate">{w.word}</span>
                        <span className="tabular-nums">{fmt(w.n)}</span>
                      </li>
                    ))}
                  </ol>
                </div>
              ))}
            </div>
            {s.rareWords.length ? (
              <div className="space-y-1 pt-2">
                <p className="text-sm font-medium text-zinc-700 dark:text-zinc-300">The rarest words (rarity 4–5)</p>
                <p className="text-sm text-zinc-600 dark:text-zinc-400">{s.rareWords.map((w) => w.word).join(", ")}</p>
              </div>
            ) : null}
          </Section>

          <div className="grid gap-8 lg:grid-cols-2">
            <Section id="screens" title="Menu" note="Which screen players open from the menu.">
              <div className="space-y-1.5">
                {screens.map(([label, n]) => (
                  <Bar key={label} label={label} value={n} max={screenMax} text={fmt(n)} tone="cyan" />
                ))}
              </div>
            </Section>
            <Section id="extras" title="Around the rounds" note="Rule cards, tasks, the grade book, sharing and leaderboards.">
              <div className="space-y-1.5">
                {extras.map(([label, n]) => (
                  <Bar key={label} label={label} value={n} max={extrasMax} text={fmt(n)} tone="rose" />
                ))}
              </div>
            </Section>
          </div>

          <div className="grid gap-8 lg:grid-cols-2">
            <Section id="purchase" title="Remove ads" note="The one-time purchase that switches ads off.">
              <div className="space-y-1.5">
                {offer.map(([label, n]) => (
                  <Bar key={label} label={label} value={n} max={offerMax} text={fmt(n)} tone="amber" />
                ))}
              </div>
            </Section>
            <Section id="ads" title="Ads and settings" note="Ads shown (never during a round) and switches turned off.">
              <Table
                narrow
                head={["", "Count"]}
                rows={[
                  ["Banner shown (launches)", fmt(s.ads.banner ?? 0)],
                  ["Full-screen ad shown", fmt(s.ads["interstitial:true"] ?? 0)],
                  ...s.settings.map((x) => [`Switched off: ${SETTINGS[x.setting] ?? x.setting}`, fmt(x.turned_off)] as [string, string]),
                ]}
              />
            </Section>
          </div>

          <Section
            id="returns"
            title="Coming back"
            note="Of the players who installed the game at least N days ago, how many opened it exactly on day N (counted without an id: the phone reports the days since its install)."
          >
            <Table
              head={["Day", "Installs", "Came back", "Share"]}
              rows={(s.retention ?? []).map((r) => [`Day ${r.k}`, fmt(r.cohort), fmt(r.returned), pct(r.returned, r.cohort)])}
            />
            <div className="grid gap-8 pt-2 lg:grid-cols-2">
              <Table narrow head={["Week from", "Active", "New"]} rows={(s.weeks ?? []).map((w) => [w.week, fmt(w.active), fmt(w.new)])} />
              <Table narrow head={["Month", "Active", "New"]} rows={(s.months ?? []).map((m) => [m.month, fmt(m.active), fmt(m.new)])} />
            </div>
          </Section>

          <Section id="visits" title="Visits" note="Visits (the app on screen until it goes to the background) by days since the first launch, in ranges.">
            <Table
              head={["Day", "Visits", "Average minutes", "Average rounds"]}
              rows={s.visits.map((v) => [visitDays(v.days), fmt(v.visits), fmt(v.avg_min, 1), fmt(v.avg_rounds, 1)])}
            />
          </Section>

          <div className="grid gap-8 lg:grid-cols-2">
            <Section id="platforms" title="Devices">
              <Table
                narrow
                head={["Device", "Launches"]}
                rows={s.platforms.map((p) => [`${PLATFORM[p.platform ?? ""] ?? p.platform ?? "?"} ${p.device ?? ""}`.trim(), fmt(p.launches)])}
              />
            </Section>
            <Section id="versions" title="Versions">
              <Table narrow head={["Version", "Launches", "Rounds", "Errors"]} rows={s.builds.map((b) => [b.build ?? "?", fmt(b.launches), fmt(b.rounds), fmt(b.errors)])} />
            </Section>
          </div>
        </>
      )}

      <p className="text-xs text-zinc-500 dark:text-zinc-500">
        Anonymous: no device, install or advertising identifiers, and only words the game accepted. Players can switch statistics off in the
        settings. See the{" "}
        <Link href={`/apps/${app.slug}/privacy-policy`} className="underline underline-offset-4">
          privacy policy
        </Link>
        .
      </p>
    </article>
  );
}
