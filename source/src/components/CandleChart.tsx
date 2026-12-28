"use client";
import { useEffect, useRef, useState, type PointerEvent, type WheelEvent } from "react";
import type { Candle, DrawingAnnotation, DrawingCategory, Setup, SetupResult } from "../engine/types";
import { paintCandles } from "./paintCandles";
import { DEFAULT_LAYERS, type LayerVisibility } from "./plot";
import { cn } from "../utils/cn";

const LAYER_LABELS: { key: DrawingCategory; label: string }[] = [
  { key: "structure", label: "Structure" },
  { key: "trendlines", label: "Trendlines" },
  { key: "levels", label: "Levels" },
  { key: "zones", label: "Zones" },
  { key: "fib", label: "Fib Grid" },
  { key: "confirmation", label: "Confirm" },
  { key: "planning", label: "Risk Plan" },
  { key: "sessions", label: "Sessions" },
];

interface Props {
  candles: Candle[];
  forming?: Candle;
  setup: Setup | null;
  registrySetup?: SetupResult | null;
  extraAnnotations?: DrawingAnnotation[];
  /** PDF drawing selected in the scanner: always visible, independent of the Market Primitives toggle */
  pdfDrawings?: DrawingAnnotation[];
  decimals: number;
  dark?: boolean;
}

/** Live chart (preserved & upgraded with interactive zoom/pan, line-chart mode, and registry overlays). */
export function CandleChart({
  candles,
  forming,
  setup,
  registrySetup = null,
  extraAnnotations = [],
  pdfDrawings = [],
  decimals,
  dark = false,
}: Props) {
  const wrap = useRef<HTMLDivElement>(null);
  const ref = useRef<HTMLCanvasElement>(null);
  const [width, setWidth] = useState(0);
  const [lineMode, setLineMode] = useState<"candles" | "both" | "line">("candles");
  const [showPrimitives, setShowPrimitives] = useState(false);
  const [layers, setLayers] = useState<LayerVisibility>(DEFAULT_LAYERS);
  const [range, setRange] = useState<{ start: number; end: number } | null>(null);
  const [hoverIdx, setHoverIdx] = useState<number | null>(null);
  const dragRef = useRef<{ x: number; start: number; end: number } | null>(null);

  const total = candles.length + (forming ? 1 : 0);

  useEffect(() => {
    setRange(null);
    setHoverIdx(null);
  }, [candles.length, setup?.engine, setup?.direction, registrySetup?.setupId]);

  useEffect(() => {
    const el = wrap.current;
    if (!el) return;
    const ro = new ResizeObserver(() => setWidth(el.clientWidth));
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  const height = Math.round(Math.min(520, Math.max(320, width * 0.62)));

  const currentRange = () => {
    if (range) return range;
    const defaultSpan = Math.min(total, Math.max(50, Math.floor((width || 700) / 6.5)));
    return { start: Math.max(0, total - defaultSpan), end: total };
  };

  useEffect(() => {
    const cv = ref.current;
    if (!cv || !width || !candles.length) return;
    const dpr = Math.min(3, window.devicePixelRatio || 1);
    cv.width = width * dpr;
    cv.height = height * dpr;
    const g = cv.getContext("2d") as CanvasRenderingContext2D;
    g.setTransform(dpr, 0, 0, dpr, 0, 0);
    paintCandles(g, {
      width,
      height,
      candles,
      forming,
      setup,
      registrySetup,
      extraAnnotations: [...(showPrimitives ? extraAnnotations : []), ...pdfDrawings],
      decimals,
      viewStart: range?.start,
      viewEnd: range?.end,
      lineChartMode: lineMode,
      layers,
      dark,
      hoverIndex: hoverIdx,
    });
  }, [width, height, candles, forming, setup, registrySetup, extraAnnotations, pdfDrawings, showPrimitives, decimals, range, lineMode, layers, dark, hoverIdx]);

  const zoomBy = (factor: number) => {
    if (total < 15) return;
    const { start, end } = currentRange();
    const span = end - start;
    const nextSpan = Math.max(15, Math.min(total, Math.round(span * factor)));
    const nextStart = Math.max(0, end - nextSpan);
    setRange({ start: nextStart, end });
  };

  const onWheel = (e: WheelEvent<HTMLCanvasElement>) => {
    e.preventDefault();
    zoomBy(e.deltaY > 0 ? 1.18 : 0.85);
  };

  const onPointerDown = (e: PointerEvent<HTMLCanvasElement>) => {
    const { start, end } = currentRange();
    dragRef.current = { x: e.clientX, start, end };
    (e.target as Element).setPointerCapture(e.pointerId);
  };

  const onPointerMove = (e: PointerEvent<HTMLCanvasElement>) => {
    const cv = ref.current;
    if (!cv || !width) return;
    const rect = cv.getBoundingClientRect();
    const { start, end } = currentRange();
    const span = end - start;
    if (dragRef.current) {
      const dx = e.clientX - dragRef.current.x;
      const barsShift = Math.round((-dx / Math.max(100, width * 0.85)) * span);
      const nextStart = Math.max(0, Math.min(total - span, dragRef.current.start + barsShift));
      setRange({ start: nextStart, end: nextStart + span });
      return;
    }
    const relX = (e.clientX - rect.left) / Math.max(1, rect.width * 0.88);
    if (relX >= 0 && relX <= 1) {
      const idx = Math.max(0, Math.min(total - 1, Math.round(start + relX * (span * 1.1))));
      setHoverIdx(idx);
    } else {
      setHoverIdx(null);
    }
  };

  const allBars = forming ? [...candles, forming] : candles;
  const hoverBar = hoverIdx !== null ? allBars[hoverIdx] : allBars[allBars.length - 1];

  return (
    <div className="space-y-2">
      <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
        <div className="flex flex-wrap items-center gap-1.5">
          {hoverBar && (
            <span className="num text-soft">
              O {hoverBar.o.toFixed(decimals)} · H {hoverBar.h.toFixed(decimals)} · L {hoverBar.l.toFixed(decimals)} · C {hoverBar.c.toFixed(decimals)}
            </span>
          )}
        </div>
        <div className="flex flex-wrap items-center gap-1">
          {(["candles", "both", "line"] as const).map((m) => (
            <button
              key={m}
              type="button"
              onClick={() => setLineMode(m)}
              className={cn(
                "rounded border px-2 py-1 font-semibold",
                lineMode === m ? "border-ink bg-ink text-paper" : "border-line bg-surface text-soft hover:text-ink",
              )}
            >
              {m === "both" ? "Candles + Line" : m === "line" ? "Line Chart" : "Candles"}
            </button>
          ))}
          <button type="button" onClick={() => zoomBy(0.78)} className="rounded border border-line bg-surface px-2 py-1 font-semibold text-ink hover:border-ink" aria-label="Zoom in">
            +
          </button>
          <button type="button" onClick={() => zoomBy(1.25)} className="rounded border border-line bg-surface px-2 py-1 font-semibold text-ink hover:border-ink" aria-label="Zoom out">
            −
          </button>
          {range && (
            <button type="button" onClick={() => setRange(null)} className="rounded border border-line bg-surface px-2 py-1 font-semibold text-pink hover:border-pink">
              Reset
            </button>
          )}
        </div>
      </div>

      <div ref={wrap} className="overflow-hidden rounded-xl border border-line bg-surface">
        <canvas
          ref={ref}
          role="img"
          aria-label="Live candle chart with the selected setup"
          style={{ width: "100%", height, display: "block", touchAction: "none", cursor: dragRef.current ? "grabbing" : "crosshair" }}
          onWheel={onWheel}
          onPointerDown={onPointerDown}
          onPointerMove={onPointerMove}
          onPointerUp={() => (dragRef.current = null)}
          onPointerCancel={() => (dragRef.current = null)}
          onPointerLeave={() => {
            dragRef.current = null;
            setHoverIdx(null);
          }}
        />
      </div>

      {(registrySetup || extraAnnotations.length > 0) && (
        <div className="flex flex-wrap items-center gap-1.5 text-xs">
          <button
            type="button"
            aria-pressed={showPrimitives}
            onClick={() => setShowPrimitives(!showPrimitives)}
            className={cn(
              "rounded border px-2 py-1 font-medium",
              showPrimitives ? "border-ink bg-ink text-paper" : "border-line bg-surface text-soft",
            )}
          >
            Market Primitives
          </button>
          {registrySetup &&
            LAYER_LABELS.map((l) => (
              <button
                key={l.key}
                type="button"
                aria-pressed={layers[l.key]}
                onClick={() => setLayers((prev) => ({ ...prev, [l.key]: !prev[l.key] }))}
                className={cn(
                  "rounded border px-2 py-1 font-medium",
                  layers[l.key] ? "border-ink/40 bg-surface text-ink" : "border-line bg-transparent text-soft opacity-60",
                )}
              >
                {l.label}
              </button>
            ))}
        </div>
      )}
    </div>
  );
}
