"use client";
import { FIBONACCI_SETS, STRATEGY_CATALOG, type StrategyId } from "../engine/registry";
import { GovernanceTag } from "./ui";

const ENGINES = [
  { n: "Classic V and Classic A", buy: "A red candle, then a green one that closes above it within two bars. The level is the close, not the wick.", entry: "Limit at the level where a trendline crosses it, or the refined retest after a lower-timeframe shift.", stop: "Half an ATR beyond the wick." },
  { n: "RBS and SBR", buy: "Old resistance, or a falling trendline, broken by a strong candle body.", entry: "The first retest of the broken level.", stop: "Half an ATR beyond the breakout swing." },
  { n: "Quasimodo", buy: "Left shoulder, a lower head, then a body close above the high between them.", entry: "Limit at the left shoulder.", stop: "Half an ATR beyond the head." },
  { n: "QMX", buy: "A Quasimodo level crossed by a trendline.", entry: "At the cross, only after an engulfing candle.", stop: "Half an ATR beyond the head." },
  { n: "Two trendlines at a level", buy: "Two lines with different slopes meet one horizontal level.", entry: "The meeting point.", stop: "One ATR beyond the recent wick." },
  { n: "Master model", buy: "Liquidity swept, right half of the range, kill zone open, a fresh Classic level and a lower-timeframe shift.", entry: "Middle of the fair value gap, half of the wick, or the order block.", stop: "Half an ATR beyond the wick." },
];

const FIXES = [
  { t: "RBS / SBR trendline retest ran away from the breakout", d: "The entry was the broken line extended to the current candle, so a steep line drifted several ATR past the breakout swing (a 50 647 sell with price at 49 262). The retest now only counts within 40 candles of the break, while the line is still inside the breakout leg and price has not closed back through it. Otherwise the setup is dropped instead of shown." },
  { t: "Stop was a fixed half ATR from the entry", d: "When the breakout swing sat on the wrong side of the drifting entry, the stop collapsed to entry ± 0.5 ATR (50 802 on a 50 647 entry) and the reward-to-risk ballooned to 12.8. The stop is now always half an ATR beyond the breakout swing; if no swing protects the entry, a failing “Stop is protected by structure” check invalidates the setup instead of inventing a stop." },
  { t: "Take profit skipped the nearest liquidity", d: "The breakout leg's own extreme is not a confirmed 5/5 swing for five candles, so the target jumped to a far older pool. The latest leg extreme is now a target candidate, overrides never skip nearer untaken liquidity, and the reward check names the target it was measured to." },
  { t: "Intraday targets and sweeps fixed", d: "On Intraday (H4/H1/M5 and D1/H4/M15), targets now include untouched setup-timeframe pools alongside macro pools, sweeps check both macro and setup timeframes, and LTF shift search aligns with the level touch beyond 60 M5 bars." },
  { t: "False runaway sweep invalidation fixed", d: "Older broken pools no longer poison later Quasimodo or Classic V/A reversals with a runaway sweep failure once a newer sweep or reversal prints." },
  { t: "SL and TP drawing & y-scaling fixed", d: "The chart now expands cleanly to keep SL and TP inside view, prevents inverted SL/TP boxes after LTF refinement, connects offset pills to their lines, and marks out-of-frame photo levels with ↑ / ↓." },
  { t: "Fair value gap formula was reversed", d: "Section 4.6 calls a gap bullish when the low two candles ago is above the current high. That is a bearish gap. The standard definition is used: current low above the high two candles ago." },
  { t: "The master model could only buy", d: "Its code returned no sells. Sells now use the exact mirror of the buy rules." },
  { t: "Slope check did not work across markets", d: "Engine 5 compared slopes to 0.05 in raw price. On EURUSD every line passes as identical. Slopes are now measured in ATR per candle." },
  { t: "Limit orders contradicted the sweep rule", d: "Engine 1 allowed a limit inside a live sweep, which page 59 marks SL IN SWPT / HIGH RISK. A direct limit now waits until price is back above the pool." },
  { t: "Broken trendlines", d: "Section 7 discards any line a body closes through, while page 9 trades its retest. A line survives one clean break as a retest line, then is discarded if price closes back through it." },
];

const DOUBTS = [
  "Pages 23 and 47 list EURUSD prices of 109.715 and 3.813,712. Neither is a possible EURUSD price, so check those charts.",
  "Page 91 lower picture and caption are missing/unrendered, and Page 93 has a timezone conflict (9 AM NY vs 13:00 vs 2 PM Nigeria).",
  "Fibo Circle 45° and Ts 45° tools (pp. 77, 140–147, 152) are marked as discretionary visual aids, excluded from mechanical triggers.",
];

const VALUES = [
  ["Trendline to level", "0.15 ATR"],
  ["Two-line meeting point", "0.20 ATR"],
  ["Trendline wick allowance", "0.05 ATR"],
  ["Swing window", "5 and 5, or 3 and 3 for entries and Quasimodo"],
  ["Breakout body, engine 2", "0.60 ATR"],
  ["Trendline retest window, engine 2", "40 candles after the break"],
  ["Nearest target counted as liquidity", "At least 1 ATR past the entry"],
  ["Displacement body, Quasimodo", "0.80 ATR"],
  ["Dealing range", "Last 120 macro candles"],
  ["Minimum reward after costs", "1 to 1"],
  ["Costs", "1.2 pips EURUSD, $0.40 gold, $40 bitcoin, $4 US30; each market has its own"],
  ["Pending order life", "Until the kill zone ends"],
];

export function RulesPage() {
  const regList = (Object.keys(STRATEGY_CATALOG) as StrategyId[]).map((k) => STRATEGY_CATALOG[k]);

  return (
    <div className="mx-auto max-w-3xl space-y-12">
      <section>
        <h1 className="text-4xl font-bold">The rules it follows</h1>
        <p className="mt-3 text-lg text-soft">A setup qualifies only when every condition is met. Sells are the exact mirror of the buys described here.</p>
        <ol className="mt-6 space-y-3 border-l-2 border-pink pl-5">
          <li><strong>Liquidity.</strong> A wick must take a swing pool and close back inside. Two closes beyond it is momentum, not a sweep.</li>
          <li><strong>Structure.</strong> Buys only in the lower half of the range, sells only in the upper half.</li>
          <li><strong>Level.</strong> One of the engines below must have a fresh level.</li>
          <li><strong>Timing.</strong> London 2–5, New York AM 7–10 or PM 13:30–16, all New York time (plus 08:00–10:00 Europe/London for London Killzone).</li>
        </ol>
      </section>

      <section>
        <h2 className="text-2xl font-bold">Classic Engines (Preserved & Debugged)</h2>
        <div className="mt-4 divide-y divide-line border-y border-line">
          {ENGINES.map((e) => (
            <div key={e.n} className="grid gap-2 py-5 sm:grid-cols-[11rem_1fr] sm:gap-6">
              <h3 className="text-lg leading-snug font-bold">{e.n}</h3>
              <div className="space-y-1.5">
                <p>{e.buy}</p>
                <p><span className="font-semibold text-pink">Entry:</span> {e.entry}</p>
                <p><span className="font-semibold text-sell">Stop:</span> {e.stop}</p>
              </div>
            </div>
          ))}
        </div>
      </section>

      <section>
        <h2 className="text-2xl font-bold">Pages 1–154 Strategy Registry</h2>
        <p className="mt-2 text-soft">Verified strategy definitions, variants, custom Page 85 Fibonacci ratios, and unresolved rule governance.</p>
        <div className="mt-4 divide-y divide-line border-y border-line">
          {regList.map((st) => (
            <div key={st.id} className="space-y-2 py-4">
              <div className="flex flex-wrap items-baseline justify-between gap-2">
                <h3 className="text-lg font-bold">{st.name}</h3>
                <span className="font-mono text-xs text-soft">{st.id} · pp. {st.pages.join(", ")}</span>
              </div>
              <ul className="space-y-1.5 text-sm">
                {st.rules.map((r) => (
                  <li key={r.id} className="flex flex-wrap items-start gap-2">
                    <GovernanceTag kind={r.kind} />
                    <span className="flex-1 text-soft">{r.text}</span>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>
        <p className="mt-3 font-mono text-xs text-soft">
          Custom MSNR Fib (p. 85): [{FIBONACCI_SETS.msnr_custom.ratios.join(", ")}]
        </p>
      </section>

      <section>
        <h2 className="text-2xl font-bold">Corrected & Debugged</h2>
        <dl className="mt-4 space-y-5">
          {FIXES.map((f) => (
            <div key={f.t}>
              <dt className="font-semibold">{f.t}</dt>
              <dd className="text-soft">{f.d}</dd>
            </div>
          ))}
        </dl>
      </section>

      <section>
        <h2 className="text-2xl font-bold">Still needs your eye</h2>
        <ul className="mt-4 list-disc space-y-3 pl-5 marker:text-pink">
          {DOUBTS.map((d) => (
            <li key={d}>{d}</li>
          ))}
        </ul>
      </section>

      <section>
        <h2 className="text-2xl font-bold">What a photo cannot show</h2>
        <p className="mt-3 text-soft">
          A screenshot has no dates the scanner can trust, so previous day and week levels are left out and you choose the session yourself. It also cannot see a higher timeframe, so the visible chart is used as the range. The live scanner has none of these limits. None of the scanners, nor the watch-only robot, checks the news calendar.
        </p>
      </section>

      <section>
        <h2 className="text-2xl font-bold">Values that are assumptions</h2>
        <p className="mt-3 text-soft">These are starting points, not proven numbers. They need a proper backtest before you trust them with money.</p>
        <dl className="num mt-4 divide-y divide-line border-y border-line">
          {VALUES.map(([k, v]) => (
            <div key={k} className="flex justify-between gap-6 py-2.5">
              <dt>{k}</dt>
              <dd className="text-right font-semibold">{v}</dd>
            </div>
          ))}
        </dl>
      </section>
    </div>
  );
}
