"use client";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { buildDemonstrationFrames } from "../engine/demoData";
import { loadCandles } from "../engine/deriv";
import { ENGINE_NAMES } from "../engine/engines";
import { parseCandleUpload } from "../engine/marketData";
import { market, MARKET_OPTIONS, MARKETS } from "../engine/markets";
import { framesFor, PROFILES, scanFrames, type Profile } from "../engine/scan";
import { DEFAULT_ENGINE_SETTINGS, type Candle, type EngineSettings, type Timeframe } from "../engine/types";
import { saveScan, toJpeg } from "../lib/saved";
import { CandleChart } from "./CandleChart";
import { PdfDrawings } from "./PdfDrawings";
import { DEFAULT_TOLERANCE_ATR, pickDefaultMatch } from "../engine/pdf/scan";
import { markedChart } from "./marked";
import { Results, verdict } from "./Results";
import { RiskPlanner } from "./RiskPlanner";
import { Button, Notice, Select, StatusTag } from "./ui";

interface Data {
  key: string;
  frames: Partial<Record<Timeframe, Candle[]>>;
  at: number;
}

export function LiveScanner({ dark = false }: { dark?: boolean }) {
  const [symbol, setSymbol] = useState("XAUUSD");
  const [pid, setPid] = useState("intra2");
  const [data, setData] = useState<Data | null>(null);
  const [uploadedFrames, setUploadedFrames] = useState<Partial<Record<Timeframe, Candle[]>> | null>(null);
  const [isDemoSource, setIsDemoSource] = useState(false);
  const [uploadError, setUploadError] = useState("");
  const [error, setError] = useState("");
  const [tick, setTick] = useState(0);
  const [selected, setSelected] = useState<number | null>(null);
  const [selectedRegistry, setSelectedRegistry] = useState<number | null>(null);
  const [selectedPdf, setSelectedPdf] = useState<string | null>(null);
  const [pdfTolerance, setPdfTolerance] = useState<number | null>(DEFAULT_TOLERANCE_ATR);
  const [replayMode, setReplayMode] = useState(false);
  const [replayCount, setReplayCount] = useState(80);
  const [settings, setSettings] = useState<EngineSettings>(DEFAULT_ENGINE_SETTINGS);
  const p = PROFILES.find((q) => q.id === pid) ?? PROFILES[1];
  useEffect(() => setSelectedPdf(null), [symbol, p.id]);
  const key = symbol + pid;
  const [kept, setKept] = useState("");

  useEffect(() => {
    if (uploadedFrames) return;
    const ac = new AbortController();
    loadCandles(symbol, framesFor(p), ac.signal).then(
      (f) => {
        setData({ key: symbol + p.id, frames: f, at: Date.now() });
        setError("");
      },
      (e: Error) => {
        if (e.name !== "AbortError") setError(e.message);
      },
    );
    return () => ac.abort();
  }, [symbol, p, tick, uploadedFrames]);

  useEffect(() => {
    const t = setInterval(() => {
      if (document.visibilityState === "visible" && !replayMode && !uploadedFrames) setTick((n) => n + 1);
    }, 30000);
    return () => clearInterval(t);
  }, [replayMode, uploadedFrames]);

  const change = useCallback((f: () => void) => {
    f();
    setSelected(null);
    setSelectedRegistry(null);
    setError("");
  }, []);

  const activeSourceFrames = uploadedFrames ?? (data && data.key === key ? data.frames : null);
  const fullSetupBars = activeSourceFrames?.[p.setup]?.length ?? 0;

  useEffect(() => {
    if (replayMode && fullSetupBars > 40) {
      setReplayCount((c) => Math.min(fullSetupBars, Math.max(40, c)));
    }
  }, [replayMode, fullSetupBars]);

  const view = useMemo(() => {
    if (!activeSourceFrames) return null;
    if (replayMode) {
      const bars = activeSourceFrames[p.setup] ?? [];
      const limit = Math.max(40, Math.min(bars.length, replayCount));
      const prefix = bars.slice(0, limit);
      const cutTime = prefix[prefix.length - 1]?.t;
      const slicedFrames: Partial<Record<Timeframe, Candle[]>> = { [p.setup]: prefix };
      for (const tf of Object.keys(activeSourceFrames) as Timeframe[]) {
        if (tf === p.setup) continue;
        const arr = activeSourceFrames[tf];
        if (!arr) continue;
        slicedFrames[tf] = cutTime !== undefined ? arr.filter((k) => (k.t ?? 0) <= cutTime) : arr;
      }
      const evalMs = cutTime !== undefined ? (cutTime + 1) * 1000 : Date.now();
      return scanFrames(slicedFrames, p, symbol, evalMs, {
        dataSource: isDemoSource ? "DEMONSTRATION" : "HISTORICAL_UPLOAD",
        settings,
        pdfToleranceAtr: pdfTolerance,
      });
    }
    const atMs = uploadedFrames
      ? ((activeSourceFrames[p.setup]?.[activeSourceFrames[p.setup]!.length - 1]?.t ?? Math.floor(Date.now() / 1000)) + 1) * 1000
      : data?.at ?? Date.now();
    return scanFrames(activeSourceFrames, p, symbol, atMs, {
      dataSource: isDemoSource ? "DEMONSTRATION" : uploadedFrames ? "HISTORICAL_UPLOAD" : "LIVE_FEED",
      settings,
      pdfToleranceAtr: pdfTolerance,
    });
  }, [activeSourceFrames, uploadedFrames, isDemoSource, replayMode, replayCount, p, symbol, data?.at, settings, pdfTolerance]);

  // null = automatic (strongest matched drawing), "none" = hidden, otherwise the id the user tapped
  const autoPdf = view ? pickDefaultMatch(view.pdf.matches) : null;
  const shownPdf = !view ? null : selectedPdf === null ? autoPdf : selectedPdf === "none" ? null : (view.pdf.matches.find((m) => m.id === selectedPdf) ?? autoPdf);

  const decimals = market(symbol)?.decimals ?? 5;
  const shown =
    selectedRegistry !== null
      ? null
      : view
        ? selected !== null
          ? view.a.setups[selected] ?? null
          : view.a.setups.find((q) => q.status !== "INVALIDATED") ?? null
        : null;
  const shownRegistry =
    selectedRegistry !== null && view ? view.registry.setups[selectedRegistry] ?? null : null;

  const save = async () => {
    if (!view) return;
    const i = shown ? view.a.setups.indexOf(shown) : -1;
    const at = data?.at ?? Date.now();
    try {
      await saveScan({
        id: `live-${at}-${key}`,
        at,
        source: "live",
        title: symbol,
        market: symbol,
        frame: p.setup,
        decimals,
        verdict: verdict(view.a).title,
        strategy: shown
          ? `${shown.direction === "BUY" ? "Buy" : "Sell"}, ${ENGINE_NAMES[shown.engine]}`
          : shownRegistry
            ? `${shownRegistry.direction === "BUY" ? "Buy" : "Sell"}, ${shownRegistry.strategyName}`
            : "No strategy matched",
        quality: "good",
        candles: view.closed.length,
        marked: await toJpeg(markedChart(view.closed, view.forming, shown, decimals, shownRegistry, shownPdf?.annotations ?? [])),
        analysis: view.a,
        registry: view.registry,
        pdf: view.pdf.matches,
        shownPdf: shownPdf?.id ?? null,
        shown: i >= 0 ? i : null,
        macro: p.macro,
        execution: p.entry,
      });
      setKept(`${at}${key}`);
    } catch {
      setKept("error");
    }
  };

  const onCsvUpload = async (files: FileList | null) => {
    const f = files?.[0];
    if (!f) return;
    try {
      const parsed = parseCandleUpload(await f.text());
      setUploadedFrames({ [p.setup]: parsed, [p.entry]: parsed, D1: parsed });
      setIsDemoSource(false);
      setUploadError("");
      setReplayMode(false);
      setSelected(null);
      setSelectedRegistry(null);
    } catch (e) {
      setUploadError(e instanceof Error ? e.message : "Could not parse uploaded candles.");
    }
  };

  return (
    <div>
      <div className="flex flex-wrap items-end justify-between gap-4">
        <h1 className="text-3xl font-bold sm:text-4xl">Live market</h1>
        {view && <p className="num text-3xl font-bold">{view.price.toFixed(decimals)}</p>}
      </div>
      <div className="mt-4 grid gap-3 grid-cols-2 sm:grid-cols-[minmax(0,12rem)_minmax(0,18rem)_1fr] sm:items-end">
        <Select
          label="Market"
          value={symbol}
          onChange={(v) => change(() => { setSymbol(v); setUploadedFrames(null); setIsDemoSource(false); })}
          options={MARKET_OPTIONS}
        />
        <Select
          label="Style and timeframes"
          value={pid}
          onChange={(v) => change(() => setPid(v))}
          options={PROFILES.map((q) => ({ value: q.id, label: q.label }))}
        />
        <div className="col-span-2 flex flex-wrap items-center gap-2 sm:col-span-1 sm:justify-end">
          {data && !uploadedFrames && (
            <p className="text-sm text-soft">Updated {new Date(data.at).toLocaleTimeString()}. Refreshes every 30s.</p>
          )}
        </div>
      </div>

      <div className="mt-3 flex flex-wrap items-center gap-2">
        <Button onClick={() => setReplayMode(!replayMode)} aria-pressed={replayMode}>
          {replayMode ? "Exit Replay" : "Historical Replay"}
        </Button>
        <label className="inline-flex min-h-11 cursor-pointer items-center rounded-lg border border-line bg-surface px-3 text-[15px] font-semibold hover:border-ink">
          Upload CSV/JSON
          <input type="file" accept=".csv,.json,.txt" className="sr-only" onChange={(e) => { void onCsvUpload(e.target.files); e.target.value = ""; }} />
        </label>
        {uploadedFrames ? (
          <Button onClick={() => { setUploadedFrames(null); setIsDemoSource(false); }}>Use Live Feed</Button>
        ) : (
          <Button onClick={() => { setUploadedFrames(buildDemonstrationFrames(symbol)); setIsDemoSource(true); setError(""); setSelected(null); }}>
            Demo Dataset
          </Button>
        )}
      </div>

      <details className="mt-3 rounded-xl border border-line bg-surface p-3 text-sm">
        <summary className="cursor-pointer font-semibold">Registry Rule Settings (APA / Trendline 1-2-3 / H4+2H / NY CRT)</summary>
        <div className="mt-3 grid gap-3 sm:grid-cols-4">
          <Select
            label="APA Anchor"
            value={settings.apaAnchor}
            onChange={(v) => setSettings((s) => ({ ...s, apaAnchor: v as "wick" | "close" }))}
            options={[{ value: "wick", label: "Wick High/Low" }, { value: "close", label: "Body Close" }]}
          />
          <Select
            label="NY CRT Timezone (p. 93)"
            value={settings.nyCrtTimezone}
            onChange={(v) => setSettings((s) => ({ ...s, nyCrtTimezone: v as EngineSettings["nyCrtTimezone"] }))}
            options={[
              { value: "America/New_York", label: "America/New_York" },
              { value: "Africa/Lagos", label: "Africa/Lagos (WAT)" },
              { value: "UTC", label: "UTC" },
            ]}
          />
          <label className="flex items-center gap-2 pt-4">
            <input type="checkbox" checked={settings.requirePointC} onChange={(e) => setSettings((s) => ({ ...s, requirePointC: e.target.checked }))} className="size-4 accent-pink" />
            Require Point C
          </label>
          <label className="flex items-center gap-2 pt-4">
            <input type="checkbox" checked={settings.h42hRequireBodyBreak} onChange={(e) => setSettings((s) => ({ ...s, h42hRequireBodyBreak: e.target.checked }))} className="size-4 accent-pink" />
            H4+2H body break
          </label>
        </div>
      </details>

      {uploadError && <div className="mt-4"><Notice title="Upload error"><p>{uploadError}</p></Notice></div>}
      {isDemoSource && uploadedFrames && (
        <div className="mt-4">
          <Notice title="Demonstration dataset active (non-live)">
            <p>Showing labeled demonstration candles for {symbol}. Switch back with “Use Live Feed” or upload your own CSV/JSON history.</p>
          </Notice>
        </div>
      )}

      {error && !uploadedFrames && (
        <div className="mt-5">
          <Notice title="Live prices are not available">
            <p>{error} {view ? "The chart below is from the last successful update." : "Nothing is shown, because this app never fills in made-up prices."}</p>
            <div className="mt-3 flex flex-wrap gap-2">
              <Button onClick={() => { setError(""); setTick((n) => n + 1); }}>Try again</Button>
              <Button tone="solid" onClick={() => { setUploadedFrames(buildDemonstrationFrames(symbol)); setIsDemoSource(true); setError(""); setSelected(null); }}>
                Load demonstration dataset
              </Button>
            </div>
          </Notice>
        </div>
      )}

      {!view && !error && (
        <div role="status" className="mt-6 rounded-xl border border-line bg-surface p-5">
          <p className="font-semibold">Loading real candles</p>
          <div className="progress mt-3 h-1.5 overflow-hidden rounded-full bg-blush"><i /></div>
        </div>
      )}

      {view && (
        <div className="mt-6 grid gap-x-10 gap-y-8 lg:grid-cols-[minmax(0,1.45fr)_minmax(0,1fr)]">
          <div className="min-w-0 space-y-3 lg:sticky lg:top-24 lg:self-start">
            {view.stale && <Notice title="The market looks closed"><p>No new candles recently. This is the last recorded state.</p></Notice>}

            {replayMode && fullSetupBars > 40 && (
              <div className="rounded-xl border border-pink bg-surface p-3 space-y-2">
                <div className="flex flex-wrap items-center justify-between gap-2 text-sm">
                  <span className="font-semibold text-pink">Historical Replay (Zero Look-Ahead) — Bar {replayCount} of {fullSetupBars}</span>
                  <div className="flex gap-1.5">
                    <Button onClick={() => setReplayCount((c) => Math.max(40, c - 1))}>−1</Button>
                    <Button onClick={() => setReplayCount((c) => Math.min(fullSetupBars, c + 1))}>+1</Button>
                    <Button onClick={() => setReplayCount((c) => Math.min(fullSetupBars, c + 5))}>+5</Button>
                  </div>
                </div>
                <input
                  type="range"
                  min={40}
                  max={fullSetupBars}
                  value={replayCount}
                  onChange={(e) => setReplayCount(Number(e.target.value))}
                  className="w-full accent-pink"
                  aria-label="Replay bar position"
                />
              </div>
            )}

            <CandleChart
              candles={view.closed}
              forming={view.forming}
              setup={shown}
              registrySetup={shownRegistry}
              extraAnnotations={view.registry.structureDrawings}
              pdfDrawings={shownPdf?.annotations ?? []}
              decimals={decimals}
              dark={dark}
            />
            {view.pdf.matches.length > 0 && (
              <p className="num flex flex-wrap items-center gap-x-3 gap-y-1 text-[15px]" aria-live="polite">
                {shownPdf ? (
                  <>
                    <span>
                      <span className="font-semibold">Drawn on the chart:</span> {shownPdf.name} (p. {shownPdf.page}){shownPdf.status === "MATCHED" ? "" : `, ${shownPdf.status.toLowerCase()}`}
                      {selectedPdf === null ? " · chosen automatically" : ""}
                    </span>
                    <button type="button" onClick={() => setSelectedPdf("none")} className="font-semibold underline underline-offset-4">
                      Hide
                    </button>
                  </>
                ) : (
                  <button type="button" onClick={() => setSelectedPdf(null)} className="font-semibold underline underline-offset-4">
                    Draw the strongest PDF match again
                  </button>
                )}
                <a href="#pdf-drawings" className="text-soft underline underline-offset-4">
                  {view.pdf.matches.filter((m) => m.status === "MATCHED").length} PDF drawings matched · list
                </a>
              </p>
            )}
            <div className="flex flex-wrap items-center gap-3">
              <Button onClick={() => void save()}>{data && kept === `${data.at}${key}` ? "Saved" : "Save this scan"}</Button>
              {kept === "error" && <span role="alert" className="text-[15px] font-medium text-sell">This browser is not letting the app save.</span>}
            </div>
            <div id="pdf-drawings">
              <PdfDrawings scan={view.pdf} decimals={decimals} selectedId={shownPdf?.id ?? null} onSelect={(id) => setSelectedPdf(id ?? "none")} toleranceAtr={pdfTolerance} onTolerance={setPdfTolerance} />
            </div>
            <RiskPlanner symbol={symbol} decimals={decimals} setup={shownRegistry} classicSetup={shown} currentPrice={view.price} />
            <p className="text-sm text-soft">
              Prices from Deriv’s public feed. Your broker’s prices can differ slightly. High-impact news is not checked, so look at a calendar yourself.
            </p>
          </div>

          <Results
            analysis={view.a}
            meta={{ symbol, macro: p.macro, execution: p.entry, decimals, at: data ? new Date(data.at) : null }}
            selected={selected ?? (shown ? view.a.setups.indexOf(shown) : null)}
            onSelect={(i) => setSelected(i ?? -1)}
            registry={view.registry}
            selectedRegistry={selectedRegistry}
            onSelectRegistry={setSelectedRegistry}
          />
        </div>
      )}

      <Everything
        p={p}
        settings={settings}
        onPick={(id) => {
          change(() => {
            setSymbol(id);
            setUploadedFrames(null);
            setIsDemoSource(false);
          });
          window.scrollTo(0, 0);
        }}
      />
    </div>
  );
}

interface Row {
  id: string;
  scan: ReturnType<typeof scanFrames>;
  error?: boolean;
}

/** Runs the same scan over every market, a few at a time. */
function Everything({ p, settings, onPick }: { p: Profile; settings: EngineSettings; onPick: (id: string) => void }) {
  const [rows, setRows] = useState<Row[]>([]);
  const [busy, setBusy] = useState(false);
  const run = useRef(0);
  useEffect(() => {
    run.current++;
    setRows([]);
    setBusy(false);
  }, [p]);
  const liveMarkets = MARKETS.filter((m) => !!m.feed);

  const go = async () => {
    const id = ++run.current;
    const queue = [...liveMarkets];
    setRows([]);
    setBusy(true);
    const worker = async () => {
      for (let m = queue.shift(); m && run.current === id; m = queue.shift()) {
        let row: Row;
        try {
          row = { id: m.id, scan: scanFrames(await loadCandles(m.id, framesFor(p)), p, m.id, Date.now(), { settings }) };
        } catch {
          row = { id: m.id, scan: null, error: true };
        }
        if (run.current === id) setRows((r) => [...r, row]);
      }
    };
    await Promise.all([worker(), worker(), worker()]);
    if (run.current === id) setBusy(false);
  };
  const order = ["QUALIFIED", "WAITING", "FORMING"];
  const list = rows
    .map((r) => ({ ...r, s: r.scan?.a.setups.find((q) => q.status !== "INVALIDATED") ?? null }))
    .sort((a, b) => {
      const k = (x: typeof a) => (x.s ? order.indexOf(x.s.status) * 100 + x.s.checks.filter((c) => c.state !== "pass").length : 900);
      return k(a) - k(b);
    });
  return (
    <section className="mt-12 border-t border-line pt-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-2xl font-bold">All {liveMarkets.length} markets</h2>
          <p className="text-soft">Finds which market is closest to a full setup right now.</p>
        </div>
        <Button tone="solid" disabled={busy} onClick={() => void go()}>
          {busy ? `Scanning ${rows.length} of ${liveMarkets.length}` : rows.length ? "Scan again" : "Scan every market"}
        </Button>
      </div>
      {list.length > 0 && (
        <ul className="mt-4 divide-y divide-line overflow-hidden rounded-xl border border-line bg-surface">
          {list.map(({ id, s, scan, error }) => (
            <li key={id}>
              <button type="button" onClick={() => onPick(id)} className="flex w-full items-center justify-between gap-3 px-4 py-3 text-left hover:bg-paper">
                <span className="min-w-0">
                  <span className="num block font-semibold">
                    {id} <span className="font-normal text-soft">{scan?.price.toFixed(market(id)?.decimals)}</span>
                  </span>
                  <span className="block text-[15px] text-soft">
                    {error
                      ? "Prices did not load"
                      : scan?.stale
                        ? "Market closed"
                        : s
                          ? `${s.direction === "BUY" ? "Buy" : "Sell"}, ${ENGINE_NAMES[s.engine]}, ${s.checks.filter((c) => c.state === "pass").length} of ${s.checks.length} met`
                          : "No valid setup"}
                  </span>
                </span>
                {s && !scan?.stale && <StatusTag status={s.status} />}
              </button>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
