import type { Candle, DrawingAnnotation, Setup, SetupResult } from "../engine/types";
import {
  DARK_THEME,
  DEFAULT_LAYERS,
  drawAnnotations,
  drawSetup,
  LIGHT_THEME,
  type LayerVisibility,
} from "./plot";

export interface PaintOptions {
  width: number;
  height: number;
  candles: Candle[];
  forming?: Candle;
  /** Classic 6-engine setup OR Registry SetupResult */
  setup: Setup | null;
  registrySetup?: SetupResult | null;
  extraAnnotations?: DrawingAnnotation[];
  decimals: number;
  viewStart?: number;
  viewEnd?: number;
  lineChartMode?: "candles" | "both" | "line";
  layers?: LayerVisibility;
  dark?: boolean;
  hoverIndex?: number | null;
}

/** Paints the live chart. Shared by the screen and by saved pictures. */
export function paintCandles(g: CanvasRenderingContext2D, opts: PaintOptions) {
  const { width, height, candles, forming, setup, registrySetup = null, extraAnnotations = [], decimals } = opts;
  const th = opts.dark ? DARK_THEME : LIGHT_THEME;
  g.fillStyle = th.bg;
  g.fillRect(0, 0, width, height);

  const all = forming ? [...candles, forming] : candles;
  if (!all.length) return;

  g.font = "12px Archivo, system-ui, sans-serif";
  const lastClose = all[all.length - 1].c;
  const right = width - Math.ceil(g.measureText(lastClose.toFixed(decimals)).width) - 16;

  const annotations = [
    ...(registrySetup ? registrySetup.drawings : []),
    ...extraAnnotations,
  ];
  const classicOldest = setup
    ? Math.min(...setup.dots.map((d) => d.i), ...setup.marks.map((m) => m.i1), all.length)
    : all.length;
  const regIndices = annotations.flatMap((d) => d.anchors.map((a) => a.index)).filter((i) => i >= 0 && i < all.length);
  const regOldest = regIndices.length ? Math.min(...regIndices) : all.length;
  const oldest = Math.min(classicOldest, regOldest);

  let defaultN = Math.min(all.length, Math.floor(right / 6.5));
  defaultN = Math.min(all.length, Math.max(defaultN, Math.min(Math.floor(right / 2.6), all.length - oldest + 4)));
  let first = opts.viewStart ?? all.length - defaultN;
  let end = opts.viewEnd ?? all.length;
  first = Math.max(0, Math.min(all.length - 10, Math.floor(first)));
  end = Math.max(first + 10, Math.min(all.length, Math.ceil(end)));

  const visibleCount = end - first;
  const room = Math.max(6, Math.round(visibleCount * 0.12));
  const step = right / (visibleCount + room);
  const view = all.slice(first, end);

  let hi = Math.max(...view.map((c) => c.h));
  let lo = Math.min(...view.map((c) => c.l));
  const span = Math.max(1e-9, hi - lo);

  // DEBUGGED SL/TP Y-SCALING: include Entry, SL & TP cleanly (cap extreme outlier targets at 2.5x candle span)
  if (setup) {
    hi = Math.max(hi, Math.min(Math.max(setup.entry, setup.target, setup.stop), hi + span * 2.5));
    lo = Math.min(lo, Math.max(Math.min(setup.entry, setup.target, setup.stop), lo - span * 2.5));
  }
  if (registrySetup) {
    const levels: number[] = [];
    if (registrySetup.planning.entry !== null) levels.push(registrySetup.planning.entry);
    if (registrySetup.planning.stopLoss !== null) levels.push(registrySetup.planning.stopLoss);
    for (const tp of registrySetup.planning.takeProfits) levels.push(tp.price);
    for (const h of registrySetup.horizontalLevels) levels.push(h.price);
    for (const p of levels) {
      if (p <= hi + span * 2.5 && p >= lo - span * 2.5) {
        hi = Math.max(hi, p);
        lo = Math.min(lo, p);
      }
    }
  }

  const pad = Math.max(1e-9, (hi - lo) * 0.06);
  hi += pad;
  lo -= pad;

  const x = (i: number) => (i - first + 0.5) * step;
  const y = (p: number) => 10 + ((hi - p) / (hi - lo)) * (height - 36);

  const raw = (hi - lo) / 6;
  const mag = 10 ** Math.floor(Math.log10(Math.max(1e-9, raw)));
  const tick = [1, 2, 5, 10].map((m) => m * mag).find((t) => t >= raw) ?? raw;
  g.font = "12px Archivo, system-ui, sans-serif";
  g.textBaseline = "middle";
  for (let p = Math.ceil(lo / tick) * tick; p < hi; p += tick) {
    g.fillStyle = th.grid;
    g.fillRect(0, y(p), right, 1);
    g.fillStyle = th.soft;
    g.fillText(p.toFixed(decimals), right + 6, y(p));
  }

  const every = Math.max(1, Math.ceil(124 / step));
  g.textAlign = "center";
  g.fillStyle = th.soft;
  for (let i = first + Math.ceil(56 / step); i < end && x(i) < right - 50; i += every) {
    const t = all[i]?.t;
    if (t) {
      g.fillText(
        new Date(t * 1000).toLocaleString([], { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" }),
        x(i),
        height - 10,
      );
    }
  }
  g.textAlign = "left";

  const mode = opts.lineChartMode ?? "candles";
  if (mode !== "line") {
    const bw = Math.max(1.5, step * 0.66);
    view.forEach((c, q) => {
      const idx = first + q;
      const cx = x(idx);
      g.fillStyle = c.c >= c.o ? th.buy : th.sell;
      g.globalAlpha = forming && idx === all.length - 1 ? 0.5 : 1;
      g.fillRect(cx - 0.5, y(c.h), 1, Math.max(1, y(c.l) - y(c.h)));
      g.fillRect(cx - bw / 2, y(Math.max(c.o, c.c)), bw, Math.max(1, Math.abs(y(c.o) - y(c.c))));
    });
    g.globalAlpha = 1;
  }

  if (mode === "line" || mode === "both") {
    g.save();
    g.strokeStyle = mode === "line" ? th.ink : th.gold;
    g.lineWidth = mode === "line" ? 2 : 1.5;
    g.beginPath();
    view.forEach((c, q) => {
      const cx = x(first + q);
      const cy = y(c.c);
      if (q === 0) g.moveTo(cx, cy);
      else g.lineTo(cx, cy);
    });
    g.stroke();
    g.restore();
  }

  const p = all[all.length - 1].c;
  g.fillStyle = th.ink;
  g.fillRect(right, y(p) - 9, width - right, 18);
  g.fillStyle = th.bg;
  g.fillText(p.toFixed(decimals), right + 6, y(p) + 0.5);

  const mapper = {
    x,
    y,
    left: 0,
    right,
    top: 4,
    bottom: height - 24,
    decimals,
    theme: th,
    lastIndex: all.length - 1,
  };

  if (setup) drawSetup(g, setup, mapper);
  if (annotations.length) {
    drawAnnotations(g, annotations, mapper, registrySetup, opts.layers ?? DEFAULT_LAYERS);
  }

  if (opts.hoverIndex !== null && opts.hoverIndex !== undefined && opts.hoverIndex >= first && opts.hoverIndex < end) {
    const bar = all[opts.hoverIndex];
    const hx = x(opts.hoverIndex);
    const hy = y(bar.c);
    g.save();
    g.strokeStyle = th.soft;
    g.setLineDash([4, 4]);
    g.lineWidth = 1;
    g.beginPath();
    g.moveTo(hx, 0);
    g.lineTo(hx, height - 24);
    g.moveTo(0, hy);
    g.lineTo(right, hy);
    g.stroke();
    g.restore();
  }
}
