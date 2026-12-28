"use client";
import { useMemo, useState } from "react";
import { DEFAULT_TOLERANCE_ATR, PDF_CATALOGUE, PDF_PATTERNS, PDF_SOURCE, type PdfMatch, type PdfScan, type PdfStatus } from "../engine/pdf/scan";
import { cn } from "../utils/cn";
import { Button } from "./ui";

interface Props {
  scan: PdfScan | null;
  decimals: number;
  selectedId: string | null;
  onSelect: (id: string | null) => void;
  toleranceAtr: number | null;
  onTolerance?: (v: number | null) => void;
  /** read-only view (saved scans) */
  readOnly?: boolean;
}

const STATUS_TEXT: Record<PdfStatus, { title: string; cls: string }> = {
  MATCHED: { title: "Matched", cls: "bg-buy/15 text-buy" },
  FORMING: { title: "Forming", cls: "bg-blush text-pink" },
  UNKNOWN: { title: "Unknown", cls: "bg-line text-soft" },
};

const TOLERANCES: { v: number | null; label: string }[] = [
  { v: null, label: "Unset (results stay Unknown)" },
  { v: 0.05, label: "0.05 ATR" },
  { v: DEFAULT_TOLERANCE_ATR, label: "0.10 ATR (assumed)" },
  { v: 0.2, label: "0.20 ATR" },
  { v: 0.35, label: "0.35 ATR" },
];

/**
 * The drawings from the MSNR guide that the scanner recognises on the current chart. Selecting one draws it on
 * the chart above with the guide's own labels. Nothing here is a trade: it is the geometry of the drawing,
 * condition by condition, plus everything the guide left unresolved.
 */
export function PdfDrawings({ scan, decimals, selectedId, onSelect, toleranceAtr, onTolerance, readOnly = false }: Props) {
  const [filter, setFilter] = useState<PdfStatus | "ALL">("ALL");
  const [showCatalogue, setShowCatalogue] = useState(false);
  const matches = scan?.matches ?? [];
  const counts = useMemo(() => {
    const c: Record<PdfStatus, number> = { MATCHED: 0, FORMING: 0, UNKNOWN: 0 };
    for (const m of matches) c[m.status]++;
    return c;
  }, [matches]);
  const shown = filter === "ALL" ? matches : matches.filter((m) => m.status === filter);

  return (
    <section className="mt-8" aria-label="Drawings from the PDF recognised on this chart">
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <h2 className="text-2xl font-bold">Drawings from the PDF</h2>
        <span className="text-sm text-soft">
          {PDF_PATTERNS.length} drawings evaluated · {counts.MATCHED} matched · {counts.FORMING} forming · {counts.UNKNOWN} unknown
        </span>
      </div>
      <p className="mt-1 text-[15px] text-soft">
        Each entry is one drawing from the guide, evaluated on its own with its own points, lines and labels. The strongest matched drawing is painted on the chart automatically; tap any other to draw it instead (tap again to hide). Everything redraws as candles arrive. Structures only, never a trade call.
      </p>

      <div className="mt-3 flex flex-wrap items-center gap-2">
        {(["ALL", "MATCHED", "FORMING", "UNKNOWN"] as const).map((f) => (
          <button
            key={f}
            type="button"
            onClick={() => setFilter(f)}
            aria-pressed={filter === f}
            className={cn("min-h-9 rounded-lg border px-3 text-sm font-semibold", filter === f ? "border-ink bg-ink text-paper" : "border-line bg-surface text-soft")}
          >
            {f === "ALL" ? "All" : STATUS_TEXT[f].title}
          </button>
        ))}
        {!readOnly && onTolerance && (
          <label className="ml-auto flex items-center gap-2 text-sm text-soft">
            ≈ / on-line tolerance
            <select
              value={toleranceAtr === null ? "null" : String(toleranceAtr)}
              onChange={(e) => onTolerance(e.target.value === "null" ? null : Number(e.target.value))}
              className="h-9 rounded-lg border border-line bg-surface px-2 text-[15px] text-ink"
            >
              {TOLERANCES.map((t) => (
                <option key={String(t.v)} value={t.v === null ? "null" : String(t.v)}>
                  {t.label}
                </option>
              ))}
            </select>
          </label>
        )}
      </div>
      <p className="mt-1 text-sm text-soft">
        The guide gives no tolerance for “equal” or “on the line”, so the one used here is an assumption you can change; with it unset those drawings stay Unknown, as the extract requires.
        {scan ? ` ATR on this chart: ${scan.atr.toFixed(decimals)}.` : ""}
      </p>

      {!scan && <p className="mt-4 text-[15px] text-soft">No chart loaded yet.</p>}
      {scan && !shown.length && <p className="mt-4 text-[15px] text-soft">No drawing of this kind is on the last candles.</p>}

      <ul className="mt-4 divide-y divide-line border-y border-line">
        {shown.map((m) => (
          <Row key={m.id} m={m} decimals={decimals} open={selectedId === m.id} onToggle={() => onSelect(selectedId === m.id ? null : m.id)} />
        ))}
      </ul>

      <div className="mt-5">
        <Button onClick={() => setShowCatalogue(!showCatalogue)}>{showCatalogue ? "Hide" : "Show"} what is not recognised yet, and why</Button>
        {showCatalogue && (
          <div className="mt-3 rounded-xl border border-line bg-surface p-4 text-[15px]">
            <p className="text-soft">
              Source: {PDF_SOURCE}. Drawings below are listed in the extract but are not evaluated: the rule is unresolved, conflicting, unreadable, needs a second timeframe or a clock, or the drawing is a repeat. They are kept here so nothing is silently dropped.
            </p>
            <ul className="mt-3 space-y-2">
              {PDF_CATALOGUE.map((c) => (
                <li key={c.id} className="grid gap-x-4 sm:grid-cols-[14rem_1fr]">
                  <span className="font-mono text-sm text-soft">
                    {c.id} · p. {c.page}
                  </span>
                  <span>
                    <strong className="font-semibold">{c.name}.</strong> {c.reason}
                  </span>
                </li>
              ))}
            </ul>
          </div>
        )}
      </div>
    </section>
  );
}

function Row({ m, decimals, open, onToggle }: { m: PdfMatch; decimals: number; open: boolean; onToggle: () => void }) {
  const st = STATUS_TEXT[m.status];
  const required = m.checks.filter((c) => c.required);
  const observed = m.checks.filter((c) => !c.required);
  return (
    <li>
      <button type="button" onClick={onToggle} aria-expanded={open} className="flex w-full items-start justify-between gap-3 py-3 text-left">
        <Sketch m={m} />
        <span className="min-w-0 flex-1">
          <span className="flex flex-wrap items-center gap-2">
            <span className={cn("rounded px-1.5 py-0.5 text-xs font-bold uppercase tracking-wide", st.cls)}>{st.title}</span>
            <span className={cn("text-xs font-semibold uppercase", m.direction === "bullish" ? "text-buy" : m.direction === "bearish" ? "text-sell" : "text-soft")}>{m.direction}</span>
            <span className="font-semibold">{m.name}</span>
            <span className="font-mono text-xs text-soft">
              {m.id} · p. {m.page} · {m.variant.replace(/_/g, " ")}
            </span>
          </span>
          <span className="mt-0.5 block text-sm text-soft">
            {m.points.filter((p) => p.label).map((p) => `${p.label} ${p.price.toFixed(decimals)}`).join(" · ") || `${m.points.length} points on the chart`}
            {m.timeframe ? ` · drawn on ${m.timeframe}` : ""}
          </span>
        </span>
        <span className="shrink-0 text-sm font-semibold underline underline-offset-4">{open ? "Hide" : "Draw"}</span>
      </button>
      {open && (
        <div className="pb-4 text-[15px]">
          <p className="text-soft">{m.statusNote}</p>
          <h4 className="mt-3 text-sm font-bold uppercase tracking-wide text-soft">Drawn conditions (required)</h4>
          <ul className="mt-1 space-y-1">
            {required.map((c) => (
              <Check key={c.id} state={c.state} text={c.text} source={c.source} />
            ))}
          </ul>
          {observed.length > 0 && (
            <>
              <h4 className="mt-3 text-sm font-bold uppercase tracking-wide text-soft">Seen in this one drawing (reported, not required)</h4>
              <ul className="mt-1 space-y-1">
                {observed.map((c) => (
                  <Check key={c.id} state={c.state} text={c.text} source={c.source} />
                ))}
              </ul>
            </>
          )}
          <h4 className="mt-3 text-sm font-bold uppercase tracking-wide text-soft">Points</h4>
          <p className="num mt-1 text-sm text-soft">
            {m.points
              .map((p) => `${p.id}${p.label && p.label !== p.id ? ` (${p.label})` : ""} = ${p.price.toFixed(decimals)}${p.time ? ` at ${new Date(p.time * 1000).toLocaleString([], { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" })}` : ""}${p.live ? " (live)" : ""}`)
              .join(" · ")}
          </p>
          {m.unresolved.length > 0 && (
            <>
              <h4 className="mt-3 text-sm font-bold uppercase tracking-wide text-soft">Left unresolved by the guide</h4>
              <ul className="mt-1 list-disc space-y-1 pl-5 text-soft marker:text-pink">
                {m.unresolved.map((u) => (
                  <li key={u}>{u}</li>
                ))}
              </ul>
            </>
          )}
          <p className="mt-3 text-xs text-soft">
            Verification: {m.verification.replace(/_/g, " ")}
            {m.dup ? ` · repeat of ${m.dup}` : ""}
            {m.captionMismatch ? " · caption does not match the drawing" : ""}
          </p>
        </div>
      )}
    </li>
  );
}

function Check({ state, text, source }: { state: "pass" | "fail" | "pending"; text: string; source: string }) {
  return (
    <li className="flex items-baseline gap-2">
      <span className={cn("num w-5 shrink-0 text-center font-bold", state === "pass" ? "text-buy" : state === "fail" ? "text-sell" : "text-soft")} aria-label={state}>
        {state === "pass" ? "✓" : state === "fail" ? "✕" : "…"}
      </span>
      <span className="num">{text}</span>
      <span className="text-xs text-soft">({source})</span>
    </li>
  );
}

/**
 * The drawing as the scanner looks for it: its points in the guide's order, joined like the sketch, with the
 * level lines it carries. Heights come from the sketch (order only) or, failing that, from the matched prices.
 */
function Sketch({ m }: { m: PdfMatch }) {
  const def = PDF_PATTERNS.find((p) => p.id === m.id);
  if (!def) return null;
  const W = 124;
  const H = 64;
  const pts = def.points;
  const useEst = pts.every((p) => p.est !== null);
  const byId = new Map(m.points.map((p) => [p.id, p.price]));
  const prices = pts.map((p) => byId.get(p.id));
  const haveAll = prices.every((v) => typeof v === "number");
  if (!useEst && !haveAll) return null;
  let ys: number[];
  if (useEst) ys = pts.map((p) => p.est as number);
  else {
    const v = prices as number[];
    const lo = Math.min(...v);
    const hi = Math.max(...v);
    ys = v.map((x) => (hi === lo ? 50 : ((x - lo) / (hi - lo)) * 100));
  }
  const x = (i: number) => 12 + (i * (W - 24)) / Math.max(1, pts.length - 1);
  const y = (e: number) => 8 + ((100 - e) / 100) * (H - 20);
  const color = m.direction === "bullish" ? "var(--color-buy)" : m.direction === "bearish" ? "var(--color-sell)" : "var(--color-ink)";
  const idx = new Map(pts.map((p, i) => [p.id, i]));
  const levels = def.lines
    .filter((l) => l.type === "horizontal")
    .map((l) => idx.get(l.anchors[0].split(".")[0]))
    .filter((i): i is number => i !== undefined);
  const tls = def.lines.filter((l) => l.type === "trendline" && l.anchors.length >= 2).map((l) => [idx.get(l.anchors[0]), idx.get(l.anchors[1])]).filter((a): a is [number, number] => a[0] !== undefined && a[1] !== undefined);
  const path = pts.map((_, i) => `${x(i).toFixed(1)},${y(ys[i]).toFixed(1)}`).join(" ");
  return (
    <svg width={W} height={H} viewBox={`0 0 ${W} ${H}`} className="shrink-0 rounded border border-line bg-paper" aria-label={`Sketch of ${def.name}`} role="img">
      {levels.map((i) => (
        <line key={`l${i}`} x1={x(i)} y1={y(ys[i])} x2={W - 4} y2={y(ys[i])} stroke={color} strokeOpacity={0.55} strokeWidth={1.2} />
      ))}
      {tls.map(([a, b], k) => {
        const dx = x(b) - x(a) || 1;
        const slope = (y(ys[b]) - y(ys[a])) / dx;
        return <line key={`t${k}`} x1={x(a)} y1={y(ys[a])} x2={W - 4} y2={y(ys[a]) + slope * (W - 4 - x(a))} stroke={color} strokeOpacity={0.55} strokeWidth={1.2} strokeDasharray="3 2" />;
      })}
      {def.binder === "pivots" && <polyline points={path} fill="none" stroke={color} strokeWidth={1.6} strokeLinejoin="round" />}
      {pts.map((p, i) => (
        <g key={p.id}>
          <circle cx={x(i)} cy={y(ys[i])} r={2.6} fill="var(--color-surface)" stroke={color} strokeWidth={1.4} />
          <text x={x(i)} y={ys[i] >= 50 ? y(ys[i]) - 5 : y(ys[i]) + 11} textAnchor="middle" fontSize={8} fontWeight={700} fill="var(--color-ink)">
            {p.id}
          </text>
        </g>
      ))}
    </svg>
  );
}
