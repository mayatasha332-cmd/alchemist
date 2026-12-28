import type { Candle, DrawingAnnotation, Setup, SetupResult } from "../engine/types";
import { yAt } from "../vision/axis";
import type { Reading } from "../vision/photo";
import { paintCandles } from "./paintCandles";
import { COLORS, drawAnnotations, drawSetup } from "./plot";

/** The user's photo with the measured candles and the setup drawn on it, as a picture to keep. */
export function markedPhoto(
  r: Reading,
  setup: Setup | null,
  registrySetup: SetupResult | null = null,
  pdfDrawings: DrawingAnnotation[] = [],
): HTMLCanvasElement {
  const { photo, plot, read, scale } = r;
  const src = photo.canvas;
  const y0 = plot.y0;
  const y1 = Math.min(src.height, plot.y1 + src.height * 0.03);
  const w0 = src.width - plot.x0;
  const width = Math.min(1100, Math.max(700, w0));
  const k = width / w0;
  const cv = document.createElement("canvas");
  cv.width = Math.round(width);
  cv.height = Math.round((y1 - y0) * k);
  const g = cv.getContext("2d") as CanvasRenderingContext2D;
  g.imageSmoothingQuality = "high";
  g.drawImage(src, plot.x0, y0, w0, y1 - y0, 0, 0, cv.width, cv.height);
  if (!read || !scale) return cv;
  const X = (x: number) => (x - plot.x0) * k;
  const Y = (y: number) => (y - y0) * k;
  for (const c of read.candles) {
    g.fillStyle = c.up ? COLORS.buy : COLORS.sell;
    const w = Math.max(1.5, read.bodyWidth * k);
    g.fillRect(X(c.cx) - 0.5, Y(c.hi), 1, (c.lo - c.hi) * k);
    g.fillRect(X(c.cx) - w / 2, Y(c.top), w, Math.max(1, (c.bot - c.top) * k));
  }
  const cs = read.candles;
  const last = cs.length - 1;
  const mapper = {
    x: (i: number) => X(i <= last ? cs[Math.max(0, i)].cx : cs[last].cx + (i - last) * read.pitch),
    y: (p: number) => Y(yAt(scale, p)),
    left: 0,
    right: X(plot.x1),
    top: 0,
    bottom: cv.height,
    decimals: scale.decimals || 2,
    lastIndex: last,
  };
  if (setup) drawSetup(g, setup, mapper);
  if (registrySetup) drawAnnotations(g, registrySetup.drawings, mapper, registrySetup);
  if (pdfDrawings.length) drawAnnotations(g, pdfDrawings, mapper);
  return cv;
}

export function markedChart(
  candles: Candle[],
  forming: Candle | undefined,
  setup: Setup | null,
  decimals: number,
  registrySetup: SetupResult | null = null,
  pdfDrawings: DrawingAnnotation[] = [],
): HTMLCanvasElement {
  const cv = document.createElement("canvas");
  cv.width = 1100;
  cv.height = 620;
  paintCandles(cv.getContext("2d") as CanvasRenderingContext2D, {
    width: 1100,
    height: 620,
    candles,
    forming,
    setup,
    registrySetup,
    extraAnnotations: pdfDrawings,
    decimals,
  });
  return cv;
}
