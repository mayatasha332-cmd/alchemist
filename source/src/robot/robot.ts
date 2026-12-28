import { ENGINE_NAMES } from "../engine/engines";
import { killZone } from "../engine/geometry";
import { brokerSymbol, isCrypto, market } from "../engine/markets";
import { framesFor, profile, scanFrames } from "../engine/scan";
import type { Candle, Setup, Timeframe } from "../engine/types";
import { checkConfig, type LogEntry, type RobotConfig, type RobotLog } from "./config";
import type { Gateway } from "./gateway";

const MAGIC = 480048;

/** Same setup, same id, on every run. Stops duplicate alerts for the same setup. */
export function setupId(marketId: string, s: Setup, day: string): string {
  const key = `${marketId}|${s.engine}|${s.direction}|${s.poi.toPrecision(5)}|${day}`;
  let h = 2166136261;
  for (let i = 0; i < key.length; i++) h = Math.imul(h ^ key.charCodeAt(i), 16777619);
  return `ALC_${marketId}_${(h >>> 0).toString(36)}`;
}

/** Midnight in New York, the start of the trading day used for alerts. */
export function newYorkDay(now: Date): { start: Date; label: string } {
  const p = new Intl.DateTimeFormat("en-CA", {
    timeZone: "America/New_York",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
    hourCycle: "h23",
  }).formatToParts(now);
  const v = (t: string) => p.find((x) => x.type === t)?.value ?? "0";
  const past = (Number(v("hour")) * 3600 + Number(v("minute")) * 60 + Number(v("second"))) * 1000;
  return { start: new Date(now.getTime() - past), label: `${v("year")}-${v("month")}-${v("day")}` };
}

export interface RunDeps {
  api: Gateway;
  accountId: string;
  /** Candles come from the same public feed the Live Scanner uses, not from the gateway. */
  candles: (symbol: string, frame: string) => Promise<Candle[]>;
  now: () => Date;
  say: (s: string) => void;
  previous: RobotLog | null;
  manual?: boolean;
}

/**
 * Watch-only analysis monitor. Alchemist never executes orders automatically;
 * this inspects market data and logs qualified setups.
 */
export async function runRobot(raw: RobotConfig, d: RunDeps): Promise<RobotLog> {
  const cfg = checkConfig(raw);
  const p = profile(cfg.profile);
  const now = d.now();
  const zone = killZone(now);
  const day = newYorkDay(now);
  const log: RobotLog = {
    checkedAt: now.toISOString(),
    mode: "watch",
    state: "",
    markets: 0,
    entries: d.previous?.entries ?? [],
  };

  const add = (e: LogEntry) => {
    log.entries = [e, ...log.entries].slice(0, 200);
    d.say(`${e.market} ${e.direction} ${e.result}: ${e.note}`);
  };
  const end = (state: string) => {
    log.state = state;
    d.say(state);
    return log;
  };

  const idle = async () => {
    if (!d.manual) return end("Outside the kill zones. Nothing to do.");
    const names = await d.api.symbols();
    const id = cfg.markets.find((m) => brokerSymbol(m, names));
    if (!id) return end("Connected, but your broker offers none of the chosen markets.");
    const n = (await d.candles(brokerSymbol(id, names) as string, p.setup)).length;
    return end(`Connected and working: read ${n} ${id} candles from your broker. Waiting for the next kill zone.`);
  };

  const acc = await d.api.open(d.accountId);
  if (acc.state !== "DEPLOYED") return end("The gateway account is switched off. Open your gateway dashboard and switch it on.");
  if (acc.connectionStatus !== "CONNECTED") return end("The gateway is not connected to your broker right now.");
  if (zone === "OUT_OF_SESSION") return idle();

  const names = await d.api.symbols();
  const seen = new Set(log.entries.filter((e) => e.result !== "skipped").map((e) => e.id));
  let closest: { text: string; missing: number } | null = null;
  const problems: string[] = [];

  for (const id of cfg.markets) {
    if (!market(id)) continue;
    const weekday = now.getUTCDay();
    if (!isCrypto(id) && (weekday === 0 || weekday === 6)) continue;
    const symbol = brokerSymbol(id, names);
    if (!symbol) {
      problems.push(`${id} is not offered by this broker`);
      continue;
    }
    try {
      const frames: Partial<Record<Timeframe, Candle[]>> = {};
      for (const f of framesFor(p)) {
        if (f === "H2" || f === "W1") continue;
        frames[f] = await d.candles(symbol, f);
      }
      const scan = scanFrames(frames, p, id, d.now().getTime());
      if (!scan) {
        problems.push(`${id} has too little history`);
        continue;
      }
      if (scan.stale) {
        problems.push(`${id} has no fresh prices`);
        continue;
      }
      log.markets++;
      const good = scan.a.setups.filter((s) => s.status === "QUALIFIED");
      if (!good.length) {
        const w = scan.a.setups.find((s) => s.status === "WAITING");
        const missing = w ? w.checks.filter((c) => c.state !== "pass").length : 99;
        if (w && (!closest || missing < closest.missing)) {
          closest = {
            missing,
            text: `${id} ${w.direction === "BUY" ? "buy" : "sell"}, ${ENGINE_NAMES[w.engine]}, ${missing} condition${missing === 1 ? "" : "s"} missing`,
          };
        }
        continue;
      }
      const s = good[0];
      const sid = setupId(id, s, day.label);
      const r = (v: number) => Number(v.toFixed(market(id)?.decimals ?? 5));
      const note = (result: LogEntry["result"], text: string) => {
        if (result === "skipped" && log.entries.some((e) => e.id === sid && e.note === text)) return;
        add({
          at: d.now().toISOString(),
          market: id,
          direction: s.direction,
          engine: ENGINE_NAMES[s.engine],
          entry: r(s.entry),
          stop: r(s.stop),
          target: r(s.target),
          result,
          note: text,
          id: sid,
        });
      };
      if (good.some((g) => g.direction !== s.direction)) {
        note("skipped", "Buy and sell both qualified, so neither was taken.");
        continue;
      }
      if (seen.has(sid)) continue;
      note("signal", `Watch only (Magic ${MAGIC}): written down, not traded.`);
    } catch (e) {
      problems.push(`${id}: ${e instanceof Error ? e.message : "could not be read"}`);
    }
  }
  log.closest = closest?.text;
  return end(`Checked ${log.markets} of ${cfg.markets.length} markets.${problems.length ? ` ${problems.slice(0, 3).join(". ")}.` : ""}`);
}
