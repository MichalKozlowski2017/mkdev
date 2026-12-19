/** Shared building blocks of the app statistics pages (Glut, Bystrzakowo): cards, tiles, bars, tables. */

export type Num = number | string | null;

export const num = (v: Num | undefined): number => (v === null || v === undefined ? 0 : Number(v));
export const fmt = (v: Num | undefined, digits = 0): string =>
  v === null || v === undefined ? "–" : Number(v).toLocaleString("en-US", { maximumFractionDigits: digits });
export const pct = (part: Num | undefined, whole: Num | undefined): string => (num(whole) > 0 ? `${Math.round((100 * num(part)) / num(whole))}%` : "–");
export const humanize = (id: string) => id.replace(/[_-]+/g, " ").replace(/^\w/, (c) => c.toUpperCase());
export const minutes = (s: Num | undefined) => (s === null || s === undefined ? "–" : `${Math.floor(num(s) / 60)}:${String(Math.round(num(s) % 60)).padStart(2, "0")}`);


export const card =
  "border-t border-zinc-900 pt-6";

export function Section({ id, title, note, children }: { id: string; title: string; note?: string; children: React.ReactNode }) {
  return (
    <section id={id} className={`${card} min-w-0 space-y-5`}>
      <div className="space-y-1">
        <h2 className="text-xl font-semibold tracking-tight text-zinc-900">{title}</h2>
        {note ? <p className="text-sm text-zinc-500">{note}</p> : null}
      </div>
      {children}
    </section>
  );
}

export function Tile({ label, value, sub }: { label: string; value: string; sub?: string }) {
  return (
    <div className="rounded border border-zinc-200 p-4">
      <p className="text-xs text-zinc-600">{label}</p>
      <p className="mt-1 text-2xl font-semibold tabular-nums text-zinc-900">{value}</p>
      {sub ? <p className="mt-0.5 text-xs text-zinc-500">{sub}</p> : null}
    </div>
  );
}

/** Poziomy pasek z etykietą i wartością (wykresy słupkowe bez bibliotek). */
export function Bar({ label, value, max, text, tone = "violet" }: { label: string; value: number; max: number; text: string; tone?: "violet" | "cyan" | "rose" | "amber" }) {
  const colors = { violet: "bg-zinc-800", cyan: "bg-zinc-500", rose: "bg-zinc-800", amber: "bg-zinc-500" };
  const w = max > 0 ? Math.max(1.5, (100 * value) / max) : 0;
  return (
    <div className="grid grid-cols-[minmax(0,9rem)_1fr_auto] items-center gap-3 text-sm">
      <span className="truncate text-zinc-600">{label}</span>
      <div className="h-3 overflow-hidden rounded-full bg-zinc-100">
        <div className={`h-full rounded-full ${colors[tone]}`} style={{ width: `${w}%` }} />
      </div>
      <span className="w-16 text-right tabular-nums text-zinc-700">{text}</span>
    </div>
  );
}

/** `narrow`: small two- or three-column tables in a side-by-side grid (no minimum width, no scrolling). */
export function Table({ head, rows, narrow = false }: { head: string[]; rows: (string | number)[][]; narrow?: boolean }) {
  return (
    <div className="overflow-x-auto">
      <table className={`w-full text-left text-sm ${narrow ? "" : "min-w-[28rem]"}`}>
        <thead>
          <tr className="border-b border-zinc-200 text-xs text-zinc-500">
            {head.map((h, i) => (
              <th key={h} className={`py-2 pr-4 font-medium ${i > 0 ? "text-right" : ""}`}>{h}</th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map((r, i) => (
            <tr key={i} className="border-b border-zinc-100 last:border-0">
              {r.map((c, j) => (
                <td key={j} className={`py-2 pr-4 tabular-nums text-zinc-700 ${j > 0 ? "text-right" : ""}`}>{c}</td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

