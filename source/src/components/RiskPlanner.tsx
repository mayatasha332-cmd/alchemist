"use client";
import { useEffect, useMemo, useState } from "react";
import { calculateTradePlan } from "../engine/risk";
import type { Direction, Setup, SetupResult } from "../engine/types";

interface Props {
  symbol: string;
  decimals: number;
  setup: SetupResult | null;
  classicSetup?: Setup | null;
  currentPrice: number;
}

/**
 * Interactive Trade Planning & Risk Calculator (Section 18).
 * Pre-fills verified strategy Entry/SL/TP when available, otherwise displays "Manual input required".
 * Never fabricates missing rules and never connects automatic execution.
 */
export function RiskPlanner({ symbol, decimals, setup, classicSetup = null, currentPrice }: Props) {
  const dir: Direction = setup?.direction ?? classicSetup?.direction ?? "BUY";
  const [balance, setBalance] = useState("10000");
  const [riskPct, setRiskPct] = useState("1.0");
  const [entryStr, setEntryStr] = useState("");
  const [slStr, setSlStr] = useState("");
  const [tpStr, setTpStr] = useState("");

  const syncKey = setup
    ? `reg-${setup.setupId}`
    : classicSetup
      ? `cls-${classicSetup.engine}-${classicSetup.direction}-${classicSetup.entry.toFixed(decimals)}`
      : `price-${symbol}`;

  // Sync only when selected setup changes; leave blank when strategy marks null (Manual input required)
  useEffect(() => {
    if (setup) {
      setEntryStr(setup.planning.entry !== null ? setup.planning.entry.toFixed(decimals) : "");
      setSlStr(setup.planning.stopLoss !== null ? setup.planning.stopLoss.toFixed(decimals) : "");
      setTpStr(setup.planning.takeProfits[0]?.price !== undefined ? setup.planning.takeProfits[0].price.toFixed(decimals) : "");
      return;
    }
    if (classicSetup) {
      setEntryStr(classicSetup.entry.toFixed(decimals));
      setSlStr(classicSetup.stop.toFixed(decimals));
      setTpStr(classicSetup.target.toFixed(decimals));
      return;
    }
    setEntryStr(currentPrice ? currentPrice.toFixed(decimals) : "");
    setSlStr("");
    setTpStr("");
  }, [syncKey, decimals]); // eslint-disable-line react-hooks/exhaustive-deps

  const numOrNull = (s: string) => {
    const t = s.trim();
    if (!t) return null;
    const n = Number(t);
    return Number.isFinite(n) ? n : null;
  };

  const plan = useMemo(
    () =>
      calculateTradePlan({
        symbol,
        direction: dir,
        accountBalance: Number(balance) || 0,
        riskPercent: Number(riskPct) || 0,
        entry: numOrNull(entryStr),
        stopLoss: numOrNull(slStr),
        takeProfit: numOrNull(tpStr),
        accountCurrency: "USD",
      }),
    [symbol, dir, balance, riskPct, entryStr, slStr, tpStr],
  );

  const f = (v: number | null, d = 2) => (v === null ? "—" : v.toFixed(d));

  return (
    <section className="rounded-xl border border-line bg-surface p-4 space-y-3" aria-label="Manual trade & risk planner">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h3 className="text-lg font-bold">Risk & Trade Planning ({symbol})</h3>
          <p className="text-xs text-soft">
            {setup
              ? setup.planning.planningStatus === "MANUAL_INPUT_REQUIRED"
                ? "Manual input required — strategy has unresolved SL/TP rules."
                : setup.planning.note
              : "Manual planning mode. Analysis only — no automatic order execution."}
          </p>
        </div>
        <span className="rounded bg-ink/10 px-2 py-0.5 text-xs font-semibold text-ink">
          {plan.assetClass} · {dir}
        </span>
      </div>

      <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-5">
        <label className="text-xs">
          <span className="mb-1 block text-soft">Balance (USD)</span>
          <input inputMode="decimal" value={balance} onChange={(e) => setBalance(e.target.value)} className="num h-10 w-full rounded-lg border border-line bg-paper px-2.5 text-sm font-medium text-ink" />
        </label>
        <label className="text-xs">
          <span className="mb-1 block text-soft">Risk %</span>
          <input inputMode="decimal" value={riskPct} onChange={(e) => setRiskPct(e.target.value)} className="num h-10 w-full rounded-lg border border-line bg-paper px-2.5 text-sm font-medium text-ink" />
        </label>
        <label className="text-xs">
          <span className="mb-1 block text-soft">Entry {setup?.planning.entry === null ? "(Manual)" : ""}</span>
          <input inputMode="decimal" placeholder="Manual input" value={entryStr} onChange={(e) => setEntryStr(e.target.value)} className="num h-10 w-full rounded-lg border border-line bg-paper px-2.5 text-sm font-medium text-ink" />
        </label>
        <label className="text-xs">
          <span className="mb-1 block text-soft">Stop Loss {setup?.planning.stopLoss === null ? "(Manual)" : ""}</span>
          <input inputMode="decimal" placeholder="Manual input" value={slStr} onChange={(e) => setSlStr(e.target.value)} className="num h-10 w-full rounded-lg border border-line bg-paper px-2.5 text-sm font-medium text-ink" />
        </label>
        <label className="col-span-2 text-xs sm:col-span-1">
          <span className="mb-1 block text-soft">Take Profit {setup && !setup.planning.takeProfits.length ? "(Manual)" : ""}</span>
          <input inputMode="decimal" placeholder="Manual input" value={tpStr} onChange={(e) => setTpStr(e.target.value)} className="num h-10 w-full rounded-lg border border-line bg-paper px-2.5 text-sm font-medium text-ink" />
        </label>
      </div>

      {plan.reason && <p className="text-sm font-medium text-soft">{plan.reason}</p>}

      <dl className="num grid grid-cols-2 gap-2 text-sm sm:grid-cols-4">
        <div className="rounded-lg border border-line bg-paper px-3 py-2">
          <dt className="text-xs text-soft">Monetary Risk</dt>
          <dd className="font-bold">${f(plan.monetaryRisk)}</dd>
        </div>
        <div className="rounded-lg border border-line bg-paper px-3 py-2">
          <dt className="text-xs text-soft">Position Size</dt>
          <dd className="font-bold">{plan.positionSize !== null ? `${plan.positionSize.toFixed(2)} ${plan.positionUnitLabel}` : "Manual input required"}</dd>
        </div>
        <div className="rounded-lg border border-line bg-paper px-3 py-2">
          <dt className="text-xs text-soft">SL Distance</dt>
          <dd className="font-bold">{plan.stopDistanceUnits !== null ? `${plan.stopDistanceUnits.toFixed(1)} ${plan.unitLabel}` : "Manual input required"}</dd>
        </div>
        <div className="rounded-lg border border-line bg-paper px-3 py-2">
          <dt className="text-xs text-soft">R:R / Profit</dt>
          <dd className="font-bold">
            {plan.riskReward !== null ? `${plan.riskReward.toFixed(2)}R ($${f(plan.potentialProfit)})` : "Manual input required"}
          </dd>
        </div>
      </dl>

      {plan.fxSessionRiskNote && <p className="text-xs text-soft">{plan.fxSessionRiskNote}</p>}
    </section>
  );
}
