"use client";
import { useEffect, useMemo, useRef, useState } from "react";
import { analyzeMultiFrame } from "../engine/analyzer";
import { analyse, ENGINE_NAMES } from "../engine/engines";
import { market, MARKET_OPTIONS } from "../engine/markets";
import type { Candle, KillZone, Timeframe } from "../engine/types";
import { manualScale, photoFromCanvas, photoFromFile, readPhoto, reread, toCandles, type Photo, type Reading } from "../vision/photo";
import type { ReadOptions, RGB } from "../vision/reader";
import { drawSample, SAMPLES, type SampleKey } from "../vision/sample";
import { PhotoCanvas, type Edit } from "./PhotoCanvas";
import { fullPicture, onScanRequest } from "../lib/reference";
import { saveScan, toJpeg } from "../lib/saved";
import { markedPhoto } from "./marked";
import { PdfDrawings } from "./PdfDrawings";
import { DEFAULT_TOLERANCE_ATR, pickDefaultMatch, scanPdfPatterns } from "../engine/pdf/scan";
import { Results, verdict } from "./Results";
import { Button, Notice, Select } from "./ui";

const FRAMES: Timeframe[] = ["M1", "M5", "M15", "M30", "H1", "H2", "H4", "H8", "H12", "D1", "W1"];
const LOWER: Record<Timeframe, Timeframe> = {
  W1: "H4",
  D1: "H1",
  H12: "H1",
  H8: "M30",
  H4: "M15",
  H2: "M15",
  H1: "M5",
  M30: "M5",
  M15: "M1",
  M5: "M1",
  M1: "M1",
};
type Slot = "main" | "entry";
type Session = "unknown" | "now" | KillZone;

export function PhotoScanner() {
  const [main, setMain] = useState<Reading | null>(null);
  const [entry, setEntry] = useState<Reading | null>(null);
  const [step, setStep] = useState("");
  const [error, setError] = useState("");
  const [symbol, setSymbol] = useState("XAUUSD");
  const [frame, setFrame] = useState<Timeframe>("H1");
  const [session, setSession] = useState<Session>("unknown");
  const [closed, setClosed] = useState(false);
  const [selected, setSelected] = useState<number | null>(null);
  const [selectedRegistry, setSelectedRegistry] = useState<number | null>(null);
  const [selectedPdf, setSelectedPdf] = useState<string | null>(null);
  const [pdfTolerance, setPdfTolerance] = useState<number | null>(DEFAULT_TOLERANCE_ATR);
  const run = useRef(0);
  const saveId = useRef("");
  const [saved, setSaved] = useState(false);

  async function start(slot: Slot, get: () => Promise<Photo> | Photo, keep = true) {
    const id = ++run.current;
    if (slot === "main") saveId.current = keep ? `photo-${Date.now()}` : "";
    setError("");
    setStep("Opening the image");
    if (slot === "main") {
      setMain(null);
      setEntry(null);
      setSelected(null);
      setSelectedRegistry(null);
    }
    try {
      const r = await readPhoto(await get(), (s) => id === run.current && setStep(s));
      if (id !== run.current) return;
      if (slot === "main") {
        setMain(r);
        setSymbol(r.symbol ?? "OTHER");
        setSaved(false);
        const tf = (FRAMES.includes(r.timeframe as Timeframe) ? r.timeframe : "H1") as Timeframe;
        setFrame(tf);
        setSession("unknown");
      } else {
        setEntry(r);
      }
    } catch (e) {
      if (id === run.current) setError(e instanceof Error ? e.message : "The image could not be read.");
    } finally {
      if (id === run.current) setStep("");
    }
  }
  const pick = (slot: Slot) => (files: FileList | null) => {
    const f = files?.[0];
    if (f) void start(slot, () => photoFromFile(f));
  };

  const decimals = main?.scale?.decimals || (market(symbol)?.decimals ?? 2);

  const computed = useMemo(() => {
    if (!main?.scale || !main.read || main.read.quality === "reject") return null;
    const all = toCandles(main);
    if (all.length < 30) return null;
    const e = entry?.read && entry.scale && entry.read.quality !== "reject" ? toCandles(entry) : undefined;
    const last = all[all.length - 1];
    const closedMain = closed ? all : all.slice(0, -1);
    const closedEntry = e?.slice(0, -1);

    const a = analyse({
      setup: closedMain,
      forming: closed ? undefined : last,
      price: last.c,
      entry: closedEntry,
      symbol,
      now: session === "now" ? new Date() : null,
      zone: session === "unknown" || session === "now" ? undefined : session,
    });

    const framesObj: Partial<Record<Timeframe, Candle[]>> = { [frame]: closedMain };
    if (closedEntry?.length) framesObj[LOWER[frame]] = closedEntry;
    const registry = analyzeMultiFrame({
      symbol,
      frames: framesObj,
      forming: closed ? undefined : { [frame]: last },
      viewedTimeframe: frame,
      executionTimeframe: LOWER[frame],
      now: session === "now" ? new Date() : null,
      dataSource: "PHOTO_OCR",
    });

    if (main.read.quality === "check") {
      a.setups.forEach((s) => {
        if (s.status === "QUALIFIED") s.status = "UNCERTAIN";
      });
      registry.setups.forEach((s) => {
        if (s.status === "CONFIRMED") {
          s.status = "UNCLEAR";
          s.statusReason = "Photo quality flagged for manual verification.";
        }
      });
    }
    // Drawings from the PDF, on the candles read from the photo. A photo carries no reliable clock, so the
    // timeframe is only the one chosen above; the drawings themselves need none.
    const pdf = scanPdfPatterns(closedMain, { timeframe: frame, toleranceAtr: pdfTolerance, forming: closed ? undefined : last });
    return { a, registry, pdf };
  }, [main, entry, symbol, frame, session, closed, pdfTolerance]);

  const analysis = computed?.a ?? null;
  const registry = computed?.registry ?? null;
  const pdf = computed?.pdf ?? null;
  const autoPdf = pdf ? pickDefaultMatch(pdf.matches) : null;
  const shownPdf = !pdf ? null : selectedPdf === null ? autoPdf : selectedPdf === "none" ? null : (pdf.matches.find((m) => m.id === selectedPdf) ?? autoPdf);

  const shownClassic =
    selectedRegistry !== null
      ? null
      : selected !== null
        ? analysis?.setups[selected] ?? null
        : analysis?.setups.find((s) => s.status !== "INVALIDATED") ?? null;

  const shownRegistry =
    selectedRegistry !== null && registry ? registry.setups[selectedRegistry] ?? null : null;

  // Keep every scanned photo together with the strategy that was found on it.
  useEffect(() => {
    if (!main || !analysis || !saveId.current) return;
    const id = saveId.current;
    const best = analysis.setups.findIndex((s) => s.status !== "INVALIDATED");
    const at = Number(id.split("-")[1]);
    const t = setTimeout(async () => {
      try {
        const s = best >= 0 ? analysis.setups[best] : null;
        await saveScan({
          id,
          at,
          source: "photo",
          title: main.photo.name,
          market: symbol === "OTHER" ? "Other market" : symbol,
          frame,
          decimals,
          verdict: verdict(analysis).title,
          strategy: s ? `${s.direction === "BUY" ? "Buy" : "Sell"}, ${ENGINE_NAMES[s.engine]}` : "No strategy matched",
          quality: main.read?.quality ?? "",
          candles: main.read?.candles.length ?? 0,
          marked: await toJpeg(markedPhoto(main, s, null, pickDefaultMatch(computed?.pdf.matches ?? [])?.annotations ?? [])),
          original: await toJpeg(main.photo.canvas, 0.92),
          analysis,
          registry,
          pdf: computed?.pdf.matches,
          shownPdf: pickDefaultMatch(computed?.pdf.matches ?? [])?.id ?? null,
          shown: best >= 0 ? best : null,
          macro: frame,
          execution: entry ? LOWER[frame] : frame,
        });
        if (saveId.current === id) setSaved(true);
      } catch {
        setSaved(false);
      }
    }, 900);
    return () => clearTimeout(t);
  }, [main, analysis, registry, symbol, frame, decimals, entry]);

  useEffect(
    () =>
      onScanRequest((r) => {
        window.scrollTo(0, 0);
        void start("main", async () => {
          const res = await fetch(fullPicture(r)).catch(() => null);
          if (!res?.ok) throw new Error("That picture could not be loaded from TradingView.");
          return photoFromFile(new File([await res.blob()], `${r.id}.png`));
        });
      }),
    [],
  );

  const mismatch = useMemo(() => {
    if (!main || !entry) return false;
    const a = toCandles(main);
    const b = toCandles(entry);
    if (!a.length || !b.length) return false;
    const span = Math.max(...a.map((c) => c.h)) - Math.min(...a.map((c) => c.l));
    return Math.abs(a[a.length - 1].c - b[b.length - 1].c) > span * 0.06;
  }, [main, entry]);

  if (!main) {
    return (
      <div className="mx-auto max-w-2xl">
        <h1 className="text-4xl leading-[1.08] font-bold sm:text-5xl">Scan your chart photo</h1>
        <p className="mt-3 text-lg text-soft">
          Upload a TradingView or MetaTrader screenshot. Every candle is measured, priced from the scale and checked against your Alchemist rules.
        </p>
        {step ? (
          <Busy step={step} />
        ) : (
          <>
            <Upload label="Choose a chart screenshot" onFiles={pick("main")} big />
            {error && (
              <p role="alert" className="mt-3 font-medium text-sell">
                {error}
              </p>
            )}
            <div className="mt-4 flex flex-wrap items-center gap-2">
              <span className="mr-1 text-[15px] text-soft">No chart handy? Try a sample:</span>
              {SAMPLES.map((s) => (
                <Button key={s.key} onClick={() => void start("main", () => photoFromCanvas(drawSample(s.key as SampleKey), s.label), false)}>
                  {s.label}
                </Button>
              ))}
            </div>
          </>
        )}
        <h2 className="mt-12 text-xl font-bold">For a clean read</h2>
        <ul className="mt-3 list-disc space-y-2 pl-5 text-soft marker:text-pink">
          <li>Take a screenshot. A camera picture of a screen is bent and blurry, and will be refused.</li>
          <li>Keep the price scale on the right visible.</li>
          <li>Zoom until 60 to 150 candles fill the chart, with space between the bodies.</li>
        </ul>
        <p className="mt-6 text-sm text-soft">
          Your photo stays on this device. Reading the price numbers downloads a small text reader the first time.
        </p>
      </div>
    );
  }

  return (
    <div className="grid gap-x-10 gap-y-8 lg:grid-cols-[minmax(0,1.45fr)_minmax(0,1fr)] lg:grid-rows-[auto_1fr]">
      <div className="min-w-0">
        <Chart
          key={main.photo.name + run.current}
          reading={main}
          setup={shownClassic}
          registrySetup={shownRegistry}
          pdfDrawings={shownPdf?.annotations ?? []}
          onChange={(r) => {
            setMain(r);
            setSelected(null);
            setSelectedRegistry(null);
            setSelectedPdf(null);
          }}
        />
        {pdf && pdf.matches.length > 0 && (
          <p className="num mt-3 flex flex-wrap items-center gap-x-3 gap-y-1 text-[15px]" aria-live="polite">
            {shownPdf ? (
              <>
                <span>
                  <span className="font-semibold">Drawn on the photo:</span> {shownPdf.name} (p. {shownPdf.page}){shownPdf.status === "MATCHED" ? "" : `, ${shownPdf.status.toLowerCase()}`}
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
            <span className="text-soft">{pdf.matches.filter((m) => m.status === "MATCHED").length} PDF drawings matched</span>
          </p>
        )}
      </div>
      <div className="order-3 min-w-0 space-y-4 lg:order-none lg:col-start-1 lg:row-start-2">
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
          <Select
            label="Market"
            value={symbol}
            onChange={setSymbol}
            options={[...MARKET_OPTIONS, { value: "OTHER", label: "Another market", group: "Other" }]}
          />
          <Select label="Timeframe" value={frame} onChange={(v) => setFrame(v as Timeframe)} options={FRAMES.map((v) => ({ value: v, label: v }))} />
          <div className="col-span-2 sm:col-span-1">
            <Select
              label="When was this taken?"
              value={session}
              onChange={(v) => setSession(v as Session)}
              options={[
                { value: "unknown", label: "Not sure" },
                { value: "now", label: "Right now" },
                { value: "LONDON_OPEN", label: "London open" },
                { value: "NY_AM_KILLZONE", label: "New York AM" },
                { value: "NY_PM_KILLZONE", label: "New York PM" },
                { value: "OUT_OF_SESSION", label: "Outside sessions" },
              ]}
            />
          </div>
        </div>
        <label className="flex min-h-11 items-center gap-3 text-[15px]">
          <input type="checkbox" checked={closed} onChange={(e) => setClosed(e.target.checked)} className="size-5 accent-pink" />
          The last candle has already closed
        </label>
        {saved && (
          <p role="status" className="text-[15px] text-soft">
            Saved with its strategy in{" "}
            <a href="#saved" className="font-semibold text-pink underline underline-offset-4">
              Saved
            </a>
            .
          </p>
        )}
        {!step && <Upload label="Scan a different chart" onFiles={pick("main")} />}
      </div>

      <div className="min-w-0 space-y-6 lg:col-start-2 lg:row-span-2 lg:row-start-1">
        {!main.read || main.read.quality === "reject" ? (
          <Notice title="This photo could not be read reliably">
            <p>{main.read?.notes[0] ?? "No regular row of candles was found."} You can also use “Fix the reading” to set the chart area or tap the candle colours.</p>
          </Notice>
        ) : !main.scale ? (
          <Notice title="The price scale was not found">
            <p>{main.ocrError ?? "The numbers on the right could not be read."} Open “Fix the reading” and type two prices from the scale.</p>
          </Notice>
        ) : analysis ? (
          <Results
            analysis={analysis}
            meta={{ symbol, macro: frame, execution: entry ? LOWER[frame] : frame, decimals, at: null }}
            selected={selected ?? (shownClassic ? analysis.setups.indexOf(shownClassic) : null)}
            onSelect={(i) => setSelected(i ?? -1)}
            registry={registry}
            selectedRegistry={selectedRegistry}
            onSelectRegistry={setSelectedRegistry}
          />
        ) : (
          <Notice title="Too few candles">
            <p>At least 30 are needed. Zoom out a little and scan again.</p>
          </Notice>
        )}

        {pdf && main.read && main.read.quality !== "reject" && main.scale && (
          <PdfDrawings scan={pdf} decimals={decimals} selectedId={shownPdf?.id ?? null} onSelect={(id) => setSelectedPdf(id ?? "none")} toleranceAtr={pdfTolerance} onTolerance={setPdfTolerance} />
        )}

        {main.read && main.read.quality !== "reject" && main.scale && (
          <section className="border-t border-line pt-5">
            <h3 className="text-xl font-bold">Lower-timeframe chart</h3>
            <p className="mt-1 text-[15px] text-soft">
              Your rules confirm the entry on a smaller timeframe. For {frame}, add {LOWER[frame] === frame ? "a lower" : `an ${LOWER[frame]}`} screenshot of the same moment.
            </p>
            {entry && (
              <div className="mt-3 space-y-3">
                <Chart reading={entry} setup={null} registrySetup={null} onChange={setEntry} />
                {mismatch && (
                  <p role="alert" className="text-[15px] font-medium text-sell">
                    The last prices on the two charts do not match. Check that both show the same market at the same time.
                  </p>
                )}
              </div>
            )}
            {step ? <Busy step={step} /> : <Upload label={entry ? "Replace lower-timeframe chart" : "Add lower-timeframe chart"} onFiles={pick("entry")} />}
            {error && (
              <p role="alert" className="mt-3 font-medium text-sell">
                {error}
              </p>
            )}
          </section>
        )}
      </div>
    </div>
  );
}

function Busy({ step }: { step: string }) {
  return (
    <div role="status" className="mt-6 rounded-xl border border-line bg-surface p-5">
      <p className="font-semibold">{step}</p>
      <div className="progress mt-3 h-1.5 overflow-hidden rounded-full bg-blush">
        <i />
      </div>
    </div>
  );
}

function Upload({ label, onFiles, big }: { label: string; onFiles: (f: FileList | null) => void; big?: boolean }) {
  const [over, setOver] = useState(false);
  return (
    <label
      onDragOver={(e) => {
        e.preventDefault();
        setOver(true);
      }}
      onDragLeave={() => setOver(false)}
      onDrop={(e) => {
        e.preventDefault();
        setOver(false);
        onFiles(e.dataTransfer.files);
      }}
      className={
        big
          ? `mt-6 flex min-h-44 cursor-pointer flex-col items-center justify-center gap-3 rounded-2xl border-2 border-dashed px-4 text-center transition-colors focus-within:border-pink ${over ? "border-pink bg-blush" : "border-[#a9b5c0] bg-surface hover:border-pink"}`
          : "mt-3 inline-flex min-h-11 cursor-pointer items-center rounded-lg border border-line bg-surface px-4 text-[15px] font-semibold focus-within:outline-2 focus-within:outline-pink hover:border-ink"
      }
    >
      {big ? (
        <>
          <span className="rounded-lg bg-pink px-6 py-3 text-lg font-semibold text-white">{label}</span>
          <span className="hidden text-[15px] text-soft sm:block">or drop the image here</span>
        </>
      ) : (
        label
      )}
      <input
        type="file"
        accept="image/*"
        className="sr-only"
        onChange={(e) => {
          onFiles(e.target.files);
          e.target.value = "";
        }}
      />
    </label>
  );
}

function Chart({
  reading,
  setup,
  registrySetup,
  pdfDrawings = [],
  onChange,
}: {
  reading: Reading;
  setup: import("../engine/types").Setup | null;
  registrySetup: import("../engine/types").SetupResult | null;
  pdfDrawings?: import("../engine/types").DrawingAnnotation[];
  onChange: (r: Reading) => void;
}) {
  const [outlines, setOutlines] = useState(true);
  const [edit, setEdit] = useState<Edit | null>(null);
  const [prices, setPrices] = useState(["", ""]);
  const [picking, setPicking] = useState<"up" | "down" | null>(null);
  const [colors, setColors] = useState<{ up?: RGB; down?: RGB }>({});
  const [opts, setOpts] = useState<ReadOptions>({});
  const [message, setMessage] = useState("");
  const { read, scale, photo } = reading;

  const open = () => {
    const l = scale?.labels;
    const H = photo.canvas.height;
    const y1 = l ? l[0].y : H * 0.25;
    const y2 = l ? l[l.length - 1].y : H * 0.75;
    setPrices(l ? [l[0].price, l[l.length - 1].price].map((p) => p.toFixed(scale.decimals)) : ["", ""]);
    setEdit({ plot: reading.plot, y1, y2 });
    setMessage("");
  };
  const apply = async () => {
    if (!edit) return;
    const nums = prices.map((p) => Number(p.replace(/,/g, "")));
    const dec = Math.max(...prices.map((p) => p.split(".")[1]?.length ?? 0));
    const moved =
      !scale ||
      Math.abs(edit.y1 - scale.labels[0].y) > 1 ||
      Math.abs(edit.y2 - scale.labels[scale.labels.length - 1].y) > 1 ||
      nums[0] !== Number(scale.labels[0].price.toFixed(scale.decimals)) ||
      nums[1] !== Number(scale.labels[scale.labels.length - 1].price.toFixed(scale.decimals));
    const s = moved ? manualScale(edit.y1, nums[0], edit.y2, nums[1], dec, edit.plot.x1) : scale;
    if (!s) return setMessage("Type the price at line A and line B. The higher line needs the higher price.");
    onChange(await reread(reading, edit.plot, s, opts));
    setEdit(null);
  };
  const sample = async (x: number, y: number) => {
    const { data, width, height } = photo.raw;
    const votes = new Map<string, { n: number; c: RGB }>();
    for (let dy = -4; dy <= 4; dy++)
      for (let dx = -4; dx <= 4; dx++) {
        const px = Math.min(width - 1, Math.max(0, Math.round(x + dx)));
        const py = Math.min(height - 1, Math.max(0, Math.round(y + dy)));
        const i = (py * width + px) * 4;
        const c: RGB = [data[i], data[i + 1], data[i + 2]];
        const k = c.map((v) => v >> 4).join();
        const e = votes.get(k) ?? { n: 0, c };
        e.n += dx === 0 && dy === 0 ? 14 : 1;
        votes.set(k, e);
      }
    const c = [...votes.values()].sort((a, b) => b.n - a.n)[0].c;
    if (picking === "up") {
      setColors({ up: c });
      setPicking("down");
      return;
    }
    const up = colors.up as RGB;
    const next: ReadOptions = { colors: [up, c] };
    setPicking(null);
    setOpts(next);
    onChange(await reread(reading, reading.plot, scale, next));
  };
  const swap = async () => {
    const n = { ...opts, swap: !opts.swap };
    setOpts(n);
    onChange(await reread(reading, reading.plot, scale, n));
  };

  return (
    <div className="space-y-3">
      <PhotoCanvas
        reading={reading}
        setup={setup}
        registrySetup={registrySetup}
        pdfDrawings={pdfDrawings}
        outlines={outlines}
        edit={edit}
        onEdit={setEdit}
        picking={picking}
        onPick={(x, y) => void sample(x, y)}
      />
      {picking ? (
        <div className="flex flex-wrap items-center gap-3">
          <p className="font-medium">Tap the body of {picking === "up" ? "an up candle" : "a down candle"}.</p>
          <Button onClick={() => setPicking(null)}>Cancel</Button>
        </div>
      ) : edit ? (
        <div className="space-y-3 rounded-xl border border-line bg-surface p-4">
          <p className="text-[15px] text-soft">Drag the pink frame around the candles only. Put lines A and B on two prices of the scale and type them.</p>
          <div className="grid grid-cols-2 gap-3">
            {["Price at A", "Price at B"].map((l, i) => (
              <label key={l} className="min-w-0">
                <span className="mb-1 block text-sm text-soft">{l}</span>
                <input
                  inputMode="decimal"
                  value={prices[i]}
                  onChange={(e) => setPrices(prices.map((p, q) => (q === i ? e.target.value : p)))}
                  className="num h-11 w-full rounded-lg border border-line bg-paper px-3"
                />
              </label>
            ))}
          </div>
          {message && (
            <p role="alert" className="text-[15px] font-medium text-sell">
              {message}
            </p>
          )}
          <div className="flex flex-wrap gap-2">
            <Button tone="solid" onClick={() => void apply()}>
              Read again
            </Button>
            <Button
              onClick={() => {
                setEdit(null);
                setPicking("up");
              }}
            >
              Pick candle colours
            </Button>
            <Button onClick={() => void swap()}>Swap up and down</Button>
            <Button onClick={() => setEdit(null)}>Cancel</Button>
          </div>
        </div>
      ) : (
        <>
          <p className="num text-[15px]">
            {read ? (
              <>
                <strong className="font-semibold">{read.candles.length} candles</strong> measured
              </>
            ) : (
              "No candles found"
            )}
            {scale ? (
              <>
                , prices from {scale.source === "manual" ? "your two points" : `${scale.labels.length} scale labels`}
                {scale.log ? " (logarithmic scale)" : ""}
              </>
            ) : (
              ", no price scale"
            )}
            .{read && read.quality === "good" && " Clean read."}
          </p>
          {read && read.quality !== "good" && read.notes.length > 0 && (
            <ul className="list-disc space-y-1 pl-5 text-[15px] text-soft">
              {read.notes.map((n) => (
                <li key={n}>{n}</li>
              ))}
            </ul>
          )}
          <div className="flex flex-wrap gap-2">
            <Button onClick={() => setOutlines(!outlines)} aria-pressed={!outlines}>
              {outlines ? "Show original" : "Show what was read"}
            </Button>
            <Button onClick={open}>Fix the reading</Button>
          </div>
        </>
      )}
    </div>
  );
}
