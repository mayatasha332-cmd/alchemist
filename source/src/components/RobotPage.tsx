"use client";
import { useCallback, useEffect, useMemo, useState, type ReactNode } from "react";
import { GROUPS, MARKETS } from "../engine/markets";
import { PROFILES } from "../engine/scan";
import { codeLink, readLog, startRobot, stopRobot } from "../lib/github";
import { useSession } from "../lib/session";
import { DEFAULT_CONFIG, type RobotConfig, type RobotLog } from "../robot/config";
import { DEFAULT_GATEWAY, Gateway, type AccountInfo, type MtAccount } from "../robot/gateway";
import { cn } from "../utils/cn";
import { FIELD, KeyField, LINK, PublishBox, Working } from "./Publish";
import { Button, Select } from "./ui";

const MODES: { id: RobotConfig["mode"]; name: string; text: string }[] = [
  { id: "watch", name: "Watch only", text: "Writes down every setup it would trade. Sends nothing." },
  { id: "demo", name: "Demo monitor (Watch only)", text: "Reads demo candles & account specs. Order placement is permanently disabled." },
  { id: "real", name: "Live monitor (Watch only)", text: "Reads live broker feeds for analysis only. Order placement is permanently disabled." },
];
const RESULT = { signal: "Signal", placed: "Order sent", skipped: "Skipped", rejected: "Not placed" } as const;
const opt = (v: number[], f: (n: number) => string) => v.map((n) => ({ value: String(n), label: f(n) }));

export function RobotPage() {
  const { github, home } = useSession();
  const [gatewayUrl, setGatewayUrl] = useState(DEFAULT_GATEWAY);
  const [token, setToken] = useState("");
  const [accounts, setAccounts] = useState<MtAccount[] | null>(null);
  const [account, setAccount] = useState("");
  const [info, setInfo] = useState<AccountInfo | null>(null);
  const [cfg, setCfg] = useState<RobotConfig>(DEFAULT_CONFIG);
  const [agree, setAgree] = useState(false);
  const [step, setStep] = useState("");
  const [error, setError] = useState<{ at: "account" | "start" | "stop"; text: string } | null>(null);
  const [message, setMessage] = useState("");
  const set = <K extends keyof RobotConfig>(k: K, v: RobotConfig[K]) => { setCfg((c) => ({ ...c, [k]: v })); setMessage(""); };
  const fail = (at: "account" | "start" | "stop", e: unknown) => setError({ at, text: e instanceof Error ? e.message : "Something went wrong." });

  const find = async () => {
    setError(null); setInfo(null); setAccount(""); setStep("Finding your MetaTrader accounts");
    try {
      const list = await new Gateway(gatewayUrl, token).accounts();
      setAccounts(list);
      if (list.length === 1) await choose(list[0]._id);
    } catch (e) { setAccounts(null); fail("account", e); } finally { setStep(""); }
  };
  const choose = async (id: string) => {
    setAccount(id); setInfo(null); setError(null);
    if (!id) return;
    setStep("Connecting to the account");
    try {
      const api = new Gateway(gatewayUrl, token), a = await api.open(id);
      if (a.state !== "DEPLOYED") throw new Error("This account is switched off. Open your gateway dashboard and switch it on.");
      setInfo(await api.info());
    } catch (e) { fail("account", e); } finally { setStep(""); }
  };
  const demo = info?.type === "ACCOUNT_TRADE_MODE_DEMO";
  const block = !info ? "Connect your MetaTrader account first."
    : cfg.mode === "demo" && !demo ? "This is not a demo account. Choose Watch only, or connect a demo account."
      : cfg.mode !== "watch" && info.tradeAllowed === false ? "This account is read only. Reconnect it in your gateway with the trading (master) password."
        : !cfg.markets.length ? "Choose at least one market."
          : cfg.mode === "real" && !agree ? "Tick the box about real money first."
            : !home ? "Create your own link first, just above." : !github ? "Paste your GitHub key first." : "";
  const start = async () => {
    if (!home) return;
    setError(null); setMessage("");
    try {
      await startRobot(github, home, cfg, { gateway: gatewayUrl, token, account }, setStep);
      setMessage("The robot is running. Its first check appears above in about a minute.");
    } catch (e) { fail("start", e); } finally { setStep(""); }
  };

  return (
    <div className="mx-auto max-w-3xl">
      <h1 className="text-4xl font-bold">Trade while you are away</h1>
      <p className="mt-3 text-lg text-soft">The robot runs on GitHub’s computers, not on your phone. About every 10 minutes during the kill zones it scans your markets with these same rules, and acts only when every condition is met.</p>
      {home && <Status key={home.owner + home.repo} github={github} />}

      <Section n="1" title="Connect MetaTrader">
        <p className="text-soft">Your own MT5 Gateway links the robot to your MetaTrader 5 account. Open your <a className={LINK} href={`${gatewayUrl.replace(/\/+$/, "")}/dashboard`} target="_blank" rel="noreferrer">gateway dashboard</a>, sign in, add your MT5 account there, then create a bot token on its API tokens page and paste it here. The gateway is yours — no other company sits between you and your account.</p>
        <label className="mt-4 block"><span className="mb-1 block text-sm text-soft">Gateway address</span>
          <input type="url" inputMode="url" autoComplete="off" autoCapitalize="none" spellCheck={false} value={gatewayUrl} onChange={(e) => { setGatewayUrl(e.target.value.trim()); setAccounts(null); setInfo(null); }} className={FIELD} /></label>
        <label className="mt-4 block"><span className="mb-1 block text-sm text-soft">Gateway token</span>
          <input type="password" autoComplete="off" autoCapitalize="none" spellCheck={false} value={token} onChange={(e) => { setToken(e.target.value.trim()); setAccounts(null); setInfo(null); }} className={FIELD} /></label>
        <Button className="mt-3" disabled={!token || !gatewayUrl || !!step} onClick={() => void find()}>Find my accounts</Button>
        {accounts && !accounts.length && <p className="mt-3 text-[15px] font-medium">This gateway has no MetaTrader account yet. Add one in its dashboard first.</p>}
        {!!accounts?.length && <div className="mt-4"><Select label="Account" value={account} onChange={(v) => void choose(v)} options={[{ value: "", label: "Choose an account" }, ...accounts.map((a) => ({ value: a._id, label: `${a.name || a.login}, ${a.server}` }))]} /></div>}
        {info && <p className="mt-3 font-medium">Connected to a {demo ? "demo" : info.type === "ACCOUNT_TRADE_MODE_CONTEST" ? "contest" : "real"} account with <span className="num">{info.equity.toFixed(2)} {info.currency}</span>.</p>}
        {error?.at === "account" && <p role="alert" className="mt-3 font-medium text-sell">{error.text}</p>}
      </Section>

      <Section n="2" title="Choose how it trades">
        <fieldset><legend className="sr-only">Mode</legend>
          <div className="grid gap-3 sm:grid-cols-3">
            {MODES.map((m) => (
              <label key={m.id} className={cn("cursor-pointer rounded-xl border bg-surface p-4 has-focus-visible:outline-2 has-focus-visible:outline-pink", cfg.mode === m.id ? "border-ink ring-1 ring-ink" : "border-line hover:border-ink")}>
                <input type="radio" name="mode" className="sr-only" checked={cfg.mode === m.id} onChange={() => set("mode", m.id)} />
                <span className="block font-semibold">{m.name}</span><span className="mt-1 block text-sm text-soft">{m.text}</span>
              </label>
            ))}
          </div>
        </fieldset>
        {cfg.mode === "real" && (
          <label className="mt-4 flex items-start gap-3 rounded-xl border border-sell bg-surface p-4">
            <input type="checkbox" checked={agree} onChange={(e) => setAgree(e.target.checked)} className="mt-1 size-5 shrink-0 accent-pink" />
            <span>These rules have not been proven profitable. I have watched the robot on a demo account, and I accept that I can lose this money.</span>
          </label>
        )}
        <div className="mt-5 grid gap-3 sm:grid-cols-2">
          <Select label="Style and timeframes" value={cfg.profile} onChange={(v) => set("profile", v)} options={PROFILES.map((q) => ({ value: q.id, label: q.label }))} />
          <Select label="Risk on each trade" value={String(cfg.riskPercent)} onChange={(v) => set("riskPercent", Number(v))} options={opt([0.25, 0.5, 1, 2], (n) => `${n}% of the account`)} />
          <Select label="Most trades open at once" value={String(cfg.maxOpen)} onChange={(v) => set("maxOpen", Number(v))} options={opt([1, 2, 3, 5], String)} />
          <Select label="Stop for the day after losing" value={String(cfg.dailyLossPercent)} onChange={(v) => set("dailyLossPercent", Number(v))} options={opt([1, 2, 3, 5], (n) => `${n}% of the account`)} />
        </div>
        <p className="mt-6 mb-2 font-semibold">Markets, {cfg.markets.length} chosen</p>
        {GROUPS.map((g) => (
          <fieldset key={g} className="mb-4"><legend className="mb-1.5 text-sm text-soft">{g}</legend>
            <div className="flex flex-wrap gap-2">
              {MARKETS.filter((m) => m.group === g).map((m) => {
                const on = cfg.markets.includes(m.id);
                return <button key={m.id} type="button" aria-pressed={on} onClick={() => set("markets", on ? cfg.markets.filter((x) => x !== m.id) : [...cfg.markets, m.id])} className={cn("num min-h-10 rounded-lg border px-3 text-[15px] font-semibold", on ? "border-ink bg-ink text-paper" : "border-line bg-surface hover:border-ink")}>{m.id}</button>;
              })}
            </div>
          </fieldset>
        ))}
      </Section>

      <Section n="3" title={home ? "Unlock your GitHub" : "Create your own link"}>
        {home ? (github ? <p className="font-medium">Your GitHub key is ready.</p> : <KeyField />) : <><p className="mb-4 text-soft">The robot lives in your own GitHub project. This makes the project and your permanent link together.</p><PublishBox /></>}
      </Section>

      <Section n="4" title="Start">
        <ul className="list-disc space-y-2 pl-5 text-soft marker:text-pink">
          <li>Every order carries a stop and a target from the first second. They stay with your broker even if GitHub is down.</li>
          <li>Waiting orders are cancelled when the kill zone ends. Open trades run to their stop or target.</li>
          <li>GitHub can start checks late or skip some, so a quick setup may be missed.</li>
          <li>It does not know about news. Stop it before big releases.</li>
          <li>The project is public. Others can see its settings and signals, but never your keys or balance.</li>
          <li>GitHub offers this free computer time for software projects, and could switch a trading robot off. Look in now and then.</li>
        </ul>
        {error?.at === "start" && <p role="alert" className="mt-4 font-medium text-sell">{error.text}</p>}
        {message && <p role="status" className="mt-4 font-semibold">{message}</p>}
        <div className="mt-5">
          {step ? <Working step={step} /> : <Button tone="solid" className="bg-pink hover:bg-[#a10f4c]" disabled={!!block} onClick={() => void start()}>{cfg.mode === "real" ? "Start with real money" : "Start the robot"}</Button>}
          {block && !step && <p className="mt-2 text-[15px] text-soft">{block}</p>}
        </div>
      </Section>
    </div>
  );
}

function Section({ n, title, children }: { n: string; title: string; children: ReactNode }) {
  return <section className="mt-10 border-t border-line pt-6"><h2 className="mb-4 text-2xl font-bold"><span className="text-pink">{n}.</span> {title}</h2>{children}</section>;
}

function Status({ github }: { github: string }) {
  const { home } = useSession();
  const [log, setLog] = useState<RobotLog | null | undefined>(undefined);
  const [error, setError] = useState("");
  const [stopped, setStopped] = useState("");
  const load = useCallback(() => { if (home) readLog(home).then((l) => { setLog(l); setError(""); }, (e: Error) => setError(e.message)); }, [home]);
  useEffect(() => { load(); const t = setInterval(() => { if (document.visibilityState === "visible") load(); }, 90000); return () => clearInterval(t); }, [load]);
  // the first log is a copy of the project start and has no check time
  const ready = log?.checkedAt ? log : null;
  const late = useMemo(() => (ready ? Date.now() - Date.parse(ready.checkedAt) > 26 * 3600000 : false), [ready]);
  if (!home || (log === null && !error)) return null;
  const time = (s: string) => new Date(s).toLocaleString([], { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" });
  return (
    <section className="mt-6 rounded-xl border border-line bg-surface p-4" aria-live="polite">
      <h2 className="text-xl font-bold">{ready ? (ready.mode === "real" ? "Robot on real money" : ready.mode === "demo" ? "Robot on demo" : "Robot watching") : "Your robot"}</h2>
      {ready && (
        <>
          <p className="mt-1">{ready.state}</p>
          <p className="num text-sm text-soft">Last check {time(ready.checkedAt)}{late ? ". That is a long time ago, so look at the GitHub page." : ""}</p>
          {ready.closest && <p className="mt-2 text-[15px] text-soft">Closest: {ready.closest}.</p>}
          {ready.entries.length > 0 && (
            <ul className="mt-3 divide-y divide-line border-t border-line">
              {ready.entries.slice(0, 12).map((e, i) => (
                <li key={e.id + i} className="py-3 text-[15px]">
                  <p className="flex justify-between gap-3"><span className="font-semibold"><span className={e.direction === "BUY" ? "text-buy" : "text-sell"}>{e.direction === "BUY" ? "Buy" : "Sell"}</span> {e.market}, {RESULT[e.result]}</span><span className="num shrink-0 text-sm text-soft">{time(e.at)}</span></p>
                  <p className="text-soft">{e.engine}. {e.note}</p>
                  <p className="num text-sm">Entry {e.entry}, stop {e.stop}, target {e.target}</p>
                </li>
              ))}
            </ul>
          )}
        </>
      )}
      {error && <p className="mt-2 text-[15px] text-soft">{error}</p>}
      <div className="mt-3 flex flex-wrap gap-2">
        <Button onClick={load}>Refresh</Button>
        {github && <Button onClick={() => { stopRobot(github, home).then(() => setStopped("Stopped. Trades already open keep their stop and target. Cancel waiting orders in MetaTrader yourself."), (e: Error) => setStopped(e.message)); }}>Stop the robot</Button>}
        <a href={`${codeLink(home)}/actions/workflows/robot.yml`} target="_blank" rel="noreferrer" className="inline-flex min-h-11 items-center rounded-lg px-2 text-[15px] font-semibold underline underline-offset-4">Open on GitHub</a>
      </div>
      {!github && <p className="mt-2 text-sm text-soft">To stop it, open it on GitHub and choose Disable workflow in the menu, or paste your GitHub key below.</p>}
      {stopped && <p role="status" className="mt-3 text-[15px] font-medium">{stopped}</p>}
    </section>
  );
}
