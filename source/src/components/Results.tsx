"use client";
import { useState } from "react";
import { ENGINE_NAMES } from "../engine/engines";
import { toClassicPayload, toPayload } from "../engine/payload";
import type { Analysis, ScanAnalysis, Setup, SetupResult } from "../engine/types";
import { cn } from "../utils/cn";
import { Button, GovernanceTag, RegistryStatusTag, StateIcon, StatusTag } from "./ui";

export interface Meta {
  symbol: string;
  macro: string;
  execution: string;
  decimals: number;
  at: Date | null;
}

const side = (s: { direction: "BUY" | "SELL" }) => (s.direction === "BUY" ? "Buy" : "Sell");

export function verdict(a: Analysis): { title: string; body: string } {
  const q = a.setups.filter((s) => s.status === "QUALIFIED");
  if (q.length && q.some((s) => s.direction !== q[0].direction))
    return { title: "Conflict: stay out", body: "Buy and sell setups both qualify at once. The chart is not giving one direction." };
  if (q.length)
    return {
      title: `${side(q[0])} setup qualified`,
      body: `${ENGINE_NAMES[q[0].engine]} meets every condition. It is a rule match, not a promise of profit.`,
    };
  const u = a.setups.find((s) => s.status === "UNCERTAIN");
  if (u) return { title: "Check the reading first", body: "The rules line up, but the photo was not read cleanly enough to trust the result." };
  const w = a.setups.find((s) => s.status === "WAITING");
  if (w) {
    const missing = w.checks.filter((c) => c.state !== "pass");
    return {
      title: "No trade yet",
      body: `Closest is a ${side(w).toLowerCase()} from ${ENGINE_NAMES[w.engine]}. Still missing: ${missing.map((c) => c.label[0].toLowerCase() + c.label.slice(1)).join("; ")}.`,
    };
  }
  if (a.setups.some((s) => s.status === "FORMING"))
    return { title: "No trade yet", body: "Levels are marked, but price is still far from them." };
  return {
    title: "No valid setup",
    body: a.setups.length
      ? "Every candidate broke at least one rule. Open one below to see which."
      : "None of the five engines found its structure on this chart.",
  };
}

interface ResultsProps {
  analysis: Analysis;
  meta: Meta;
  selected: number | null;
  onSelect: (i: number | null) => void;
  registry?: ScanAnalysis | null;
  selectedRegistry?: number | null;
  onSelectRegistry?: (i: number | null) => void;
}

export function Results({
  analysis: a,
  meta,
  selected,
  onSelect,
  registry = null,
  selectedRegistry = null,
  onSelectRegistry,
}: ResultsProps) {
  const v = verdict(a);
  const f = (p: number) => p.toFixed(meta.decimals);
  const active = a.setups.map((s, i) => ({ s, i })).filter((q) => q.s.status !== "INVALIDATED");
  const rejected = a.setups.map((s, i) => ({ s, i })).filter((q) => q.s.status === "INVALIDATED");
  const pos = Math.min(1, Math.max(0, a.range.position));

  return (
    <div className="space-y-6">
      <section aria-live="polite">
        <h2 className="text-3xl leading-tight font-bold">{v.title}</h2>
        <p className="mt-2 text-soft">{v.body}</p>
      </section>

      <section className="grid grid-cols-[auto_1fr] gap-4 rounded-xl border border-line bg-surface p-4">
        <div className="relative h-28 w-9" aria-hidden="true">
          <div className="h-1/2 rounded-t-md bg-sell/20" />
          <div className="h-1/2 rounded-b-md bg-buy/20" />
          <div className="absolute -right-1 -left-1 h-[3px] rounded bg-ink" style={{ top: `calc(${pos * 100}% - 1.5px)` }} />
        </div>
        <dl className="num grid grid-cols-[auto_1fr] content-between gap-x-4 text-[15px]">
          <dt className="text-soft">Range</dt>
          <dd className="text-right font-medium">
            {f(a.range.low)} to {f(a.range.high)}
          </dd>
          <dt className="text-soft">Price</dt>
          <dd className="text-right font-medium">
            {f(a.price)}, {a.range.zone === "PREMIUM" ? "premium" : "discount"}
          </dd>
          <dt className="text-soft">Swept</dt>
          <dd className="text-right font-medium">
            {[a.sweeps.sell && `${a.sweeps.sell} above`, a.sweeps.buy && `${a.sweeps.buy} below`].filter(Boolean).join(", ") || "Nothing recent"}
          </dd>
          <dt className="text-soft">Last shift</dt>
          <dd className="text-right font-medium">
            {a.lastShift ? `${a.lastShift.direction === "BUY" ? "Up through" : "Down through"} ${f(a.lastShift.price)}` : "None"}
          </dd>
        </dl>
      </section>

      {active.length > 0 && (
        <section>
          <h3 className="mb-3 text-xl font-bold">Setups</h3>
          <ul className="space-y-3">
            {active.map(({ s, i }) => (
              <Item
                key={i}
                s={s}
                a={a}
                meta={meta}
                open={selected === i}
                toggle={() => {
                  onSelect(selected === i ? null : i);
                  if (onSelectRegistry && selected !== i) onSelectRegistry(null);
                }}
              />
            ))}
          </ul>
        </section>
      )}
      {rejected.length > 0 && (
        <details className="group">
          <summary className="flex min-h-11 cursor-pointer items-center text-[15px] font-semibold underline decoration-line underline-offset-4 hover:decoration-ink">
            {rejected.length} rejected and why
          </summary>
          <ul className="mt-2 space-y-3">
            {rejected.map(({ s, i }) => (
              <Item
                key={i}
                s={s}
                a={a}
                meta={meta}
                open={selected === i}
                toggle={() => {
                  onSelect(selected === i ? null : i);
                  if (onSelectRegistry && selected !== i) onSelectRegistry(null);
                }}
              />
            ))}
          </ul>
        </details>
      )}

      {registry && (
        <RegistrySection
          registry={registry}
          meta={meta}
          selected={selectedRegistry}
          onSelect={(i) => {
            if (onSelectRegistry) onSelectRegistry(selectedRegistry === i ? null : i);
            if (selectedRegistry !== i) onSelect(-1);
          }}
        />
      )}
    </div>
  );
}

function Item({ s, a, meta, open, toggle }: { s: Setup; a: Analysis; meta: Meta; open: boolean; toggle: () => void }) {
  const [copied, setCopied] = useState<"" | "ok" | "no">("");
  const f = (p: number) => p.toFixed(meta.decimals);
  const met = s.checks.filter((c) => c.state === "pass").length;
  const json = () => JSON.stringify(toClassicPayload(a, s, meta), null, 2);
  const why =
    s.status === "INVALIDATED"
      ? s.checks.find((c) => c.state === "fail")?.detail ?? "Price is already past the stop."
      : `${met} of ${s.checks.length} conditions met`;
  return (
    <li className={cn("rounded-xl border bg-surface", open ? "border-ink" : "border-line")}>
      <button type="button" onClick={toggle} aria-expanded={open} className="flex w-full items-start justify-between gap-3 rounded-xl p-4 text-left">
        <span className="min-w-0">
          <span className="block leading-snug font-semibold">
            <span className={s.direction === "BUY" ? "text-buy" : "text-sell"}>{side(s)}</span> {ENGINE_NAMES[s.engine]}
          </span>
          <span className="mt-0.5 block text-sm text-soft">{why}</span>
        </span>
        <StatusTag status={s.status} />
      </button>
      {open && (
        <div className="space-y-4 border-t border-line p-4">
          <dl className="num grid grid-cols-3 gap-2">
            {([["Entry", s.entry, "bg-blush text-pink"], ["Stop", s.stop, "bg-sell/10 text-sell"], ["Target", s.target, "bg-buy/10 text-buy"]] as const).map(
              ([t, p, c]) => (
                <div key={t} className={cn("rounded-lg px-3 py-2", c)}>
                  <dt className="text-sm">{t}</dt>
                  <dd className="text-[17px] font-bold">{f(p)}</dd>
                </div>
              ),
            )}
          </dl>
          <p className="text-[15px] text-soft">
            {s.status === "QUALIFIED" ? "" : "Not active yet. These are the levels if every condition is met. "}
            Reward is <span className="num font-semibold text-ink">{Math.max(0, s.rr).toFixed(1)}</span> times the risk. Target is the {s.targetLabel}.
          </p>
          <ul className="space-y-3">
            {s.checks.map((c) => (
              <li key={c.id} className="flex gap-2.5">
                <StateIcon state={c.state} />
                <div className="min-w-0 text-[15px]">
                  <p className="leading-snug font-medium">{c.label}</p>
                  <p className="text-sm text-soft">
                    {c.detail} <span className="whitespace-nowrap">Source: {c.tag === "PDF" ? "your PDF" : c.tag === "Diagram" ? "your diagrams" : c.tag.toLowerCase()}.</span>
                  </p>
                </div>
              </li>
            ))}
          </ul>
          <Button
            onClick={() => {
              const t = json();
              (navigator.clipboard?.writeText(t) ?? Promise.reject()).then(
                () => setCopied("ok"),
                () => setCopied("no"),
              );
            }}
          >
            {copied === "ok" ? "Copied" : "Copy as JSON"}
          </Button>
          {copied === "no" && <textarea readOnly value={json()} onFocus={(e) => e.target.select()} aria-label="Signal JSON" className="h-40 w-full rounded-lg border border-line bg-paper p-3 font-mono text-xs" />}
        </div>
      )}
    </li>
  );
}

function RegistrySection({
  registry: r,
  meta,
  selected,
  onSelect,
}: {
  registry: ScanAnalysis;
  meta: Meta;
  selected: number | null;
  onSelect: (i: number) => void;
}) {
  const f = (p: number | null) => (p === null ? "Manual" : p.toFixed(meta.decimals));
  return (
    <section className="border-t border-line pt-5 space-y-3">
      <div>
        <h3 className="text-xl font-bold">Pages 1–154 Strategy Registry ({r.setups.length})</h3>
        <p className="text-xs text-soft">
          APA, Trendline 1-2-3, H4+2H Decision Level, London Killzone, CRT, Fibo Storyline & Master Confluence.
          {r.sessionInfo.londonKillzoneOpen ? " London Killzone OPEN." : ""}
        </p>
      </div>
      {r.setups.length === 0 ? (
        <p className="text-sm text-soft">No additional Pages 1–154 strategy structure active on this frame.</p>
      ) : (
        <ul className="space-y-3">
          {r.setups.map((s, idx) => (
            <RegistryItem key={s.setupId} s={s} r={r} meta={meta} open={selected === idx} toggle={() => onSelect(idx)} f={f} />
          ))}
        </ul>
      )}
    </section>
  );
}

function RegistryItem({
  s,
  r,
  meta,
  open,
  toggle,
  f,
}: {
  s: SetupResult;
  r: ScanAnalysis;
  meta: Meta;
  open: boolean;
  toggle: () => void;
  f: (p: number | null) => string;
}) {
  const [copied, setCopied] = useState(false);
  const json = () => JSON.stringify(toPayload(r, s, { decimals: meta.decimals }), null, 2);

  return (
    <li className={cn("rounded-xl border bg-surface", open ? "border-pink" : "border-line")}>
      <button type="button" onClick={toggle} aria-expanded={open} className="flex w-full items-start justify-between gap-3 rounded-xl p-4 text-left">
        <span className="min-w-0">
          <span className="block leading-snug font-semibold">
            <span className={s.direction === "BUY" ? "text-buy" : "text-sell"}>{side(s)}</span> {s.strategyName}
          </span>
          <span className="mt-0.5 block font-mono text-xs text-soft">
            {s.variant} · {s.primaryTimeframe}/{s.executionTimeframe}
          </span>
          <span className="mt-1 block text-sm text-soft">{s.statusReason}</span>
        </span>
        <RegistryStatusTag status={s.status} />
      </button>
      {open && (
        <div className="space-y-3 border-t border-line p-4 text-sm">
          <p>{s.explanation}</p>
          <dl className="num grid grid-cols-3 gap-2">
            <div className="rounded-lg bg-blush px-3 py-2 text-pink">
              <dt className="text-xs">Entry</dt>
              <dd className="font-bold">{f(s.planning.entry)}</dd>
            </div>
            <div className="rounded-lg bg-sell/10 px-3 py-2 text-sell">
              <dt className="text-xs">SL</dt>
              <dd className="font-bold">{f(s.planning.stopLoss)}</dd>
            </div>
            <div className="rounded-lg bg-buy/10 px-3 py-2 text-buy">
              <dt className="text-xs">TP</dt>
              <dd className="font-bold">{f(s.planning.takeProfits[0]?.price ?? null)}</dd>
            </div>
          </dl>
          <p className="text-xs text-soft">{s.planning.note}</p>
          <ul className="space-y-2">
            {s.checks.map((c) => (
              <li key={c.id} className="flex gap-2">
                <StateIcon state={c.state} />
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-1.5">
                    <span className="font-medium">{c.label}</span>
                    <GovernanceTag kind={c.governance} />
                  </div>
                  <p className="text-xs text-soft">{c.detail}</p>
                </div>
              </li>
            ))}
          </ul>
          <Button
            onClick={() => {
              navigator.clipboard?.writeText(json()).then(() => setCopied(true), () => {});
            }}
          >
            {copied ? "Copied Registry JSON" : "Copy Registry JSON"}
          </Button>
        </div>
      )}
    </li>
  );
}
