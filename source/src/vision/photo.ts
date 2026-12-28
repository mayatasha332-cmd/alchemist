/** Browser glue: file -> pixels -> price scale -> candles with real prices. */
import { createWorker, type Worker } from "tesseract.js";
import type { Candle } from "../engine/types";
import { detectSymbol, fitScale, prepareForOcr, priceAt, type Scale, type Word } from "./axis";
import { readCandles, type RawImage, type ReadOptions, type ReadResult, type Rect } from "./reader";

export interface Photo { canvas: HTMLCanvasElement; raw: RawImage; name: string }
export interface Reading {
  photo: Photo;
  scale: Scale | null;
  plot: Rect;
  read: ReadResult | null;
  symbol?: string;
  timeframe?: string;
  ocrError?: string;
}

const MAX_SIDE = 3000;

export function photoFromCanvas(canvas: HTMLCanvasElement, name: string): Photo {
  const g = canvas.getContext("2d", { willReadFrequently: true }) as CanvasRenderingContext2D;
  const d = g.getImageData(0, 0, canvas.width, canvas.height);
  return { canvas, raw: { data: d.data, width: d.width, height: d.height }, name };
}

export async function photoFromFile(file: File): Promise<Photo> {
  const url = URL.createObjectURL(file);
  try {
    const img = new Image();
    img.src = url;
    await img.decode();
    // Full resolution is kept. Shrinking destroys wicks and thin bodies.
    const k = Math.min(1, MAX_SIDE / Math.max(img.naturalWidth, img.naturalHeight));
    const cv = document.createElement("canvas");
    cv.width = Math.round(img.naturalWidth * k);
    cv.height = Math.round(img.naturalHeight * k);
    const g = cv.getContext("2d", { willReadFrequently: true }) as CanvasRenderingContext2D;
    g.fillStyle = "#fff";
    g.fillRect(0, 0, cv.width, cv.height);
    g.drawImage(img, 0, 0, cv.width, cv.height);
    return photoFromCanvas(cv, file.name);
  } catch {
    throw new Error("This file could not be opened as an image. Use a PNG or JPG screenshot.");
  } finally {
    URL.revokeObjectURL(url);
  }
}

let shared: Promise<Worker> | null = null;
function ocrWorker(): Promise<Worker> {
  shared ??= new Promise<Worker>((resolve, reject) => {
    const timer = setTimeout(() => reject(new Error("timeout")), 60000);
    createWorker("eng", 1, { errorHandler: (e: unknown) => reject(e instanceof Error ? e : new Error(String(e))) })
      .then((w) => { clearTimeout(timer); resolve(w); }, reject);
  }).catch((e) => { shared = null; throw e; });
  return shared;
}

async function ocr(w: Worker, img: RawImage, r: Rect, psm: string, digits: boolean) {
  const k = img.width < 1500 ? 3 : img.width < 2200 ? 2.5 : 1.6;
  const q = prepareForOcr(img, r, k);
  const cv = document.createElement("canvas");
  cv.width = q.width;
  cv.height = q.height;
  (cv.getContext("2d") as CanvasRenderingContext2D).putImageData(new ImageData(new Uint8ClampedArray(q.data), q.width, q.height), 0, 0);
  await w.setParameters({ tessedit_pageseg_mode: psm as never, tessedit_char_whitelist: digits ? "0123456789.," : "" });
  const { data } = await w.recognize(cv, {}, { text: true, blocks: true });
  const words: Word[] = [];
  for (const b of data.blocks ?? []) for (const p of b.paragraphs) for (const l of p.lines) for (const x of l.words)
    words.push({ text: x.text, conf: x.confidence, x0: r.x0 + x.bbox.x0 / k, x1: r.x0 + x.bbox.x1 / k, y: r.y0 + (x.bbox.y0 + x.bbox.y1) / 2 / k, h: (x.bbox.y1 - x.bbox.y0) / k });
  return { words, text: data.text };
}

export async function readScale(raw: RawImage): Promise<{ scale: Scale | null; symbol?: string; timeframe?: string }> {
  const { width: W, height: H } = raw;
  const w = await ocrWorker();
  const strip: Rect = { x0: Math.round(W * 0.78), y0: 0, x1: W, y1: H };
  let scale = fitScale((await ocr(w, raw, strip, "11", true)).words, W);
  const tight: Rect = scale ? { ...strip, x0: Math.max(0, Math.round(scale.axisLeft - 8)) } : { ...strip, x0: Math.round(W * 0.86) };
  const second = fitScale((await ocr(w, raw, tight, "6", true)).words, W);
  if (second && (!scale || second.labels.length > scale.labels.length)) scale = second;
  const headH = H > W ? 0.2 : 0.09;
  const head = await ocr(w, raw, { x0: 0, y0: 0, x1: Math.round(W * (H > W ? 1 : 0.6)), y1: Math.round(H * headH) }, "11", false);
  return { scale, ...detectSymbol(head.text) };
}

export function guessPlot(raw: RawImage, s: Scale | null): Rect {
  const { width: W, height: H } = raw;
  if (!s) return { x0: 0, y0: Math.round(H * 0.05), x1: Math.round(W * 0.88), y1: Math.round(H * 0.93) };
  const ys = s.labels.map((l) => l.y);
  const gaps = ys.slice(1).map((y, i) => y - ys[i]).sort((a, b) => a - b), gap = gaps[gaps.length >> 1];
  return {
    x0: 0, x1: Math.round(s.axisLeft - Math.max(5, W * 0.005)),
    // on a wide screenshot the chart fills the picture; on a phone the labels mark its pane
    y0: Math.round(Math.max(H * 0.03, ys[0] - gap * 1.6)), y1: W > H ? Math.round(H * 0.95) : Math.round(Math.min(H * 0.965, ys[ys.length - 1] + gap * 1.6)),
  };
}

/** Candles touching the frame mean the frame is too small: widen it and read again. */
function readFitted(raw: RawImage, start: Rect, opts: ReadOptions = {}): { plot: Rect; read: ReadResult | null } {
  let plot = start, read = readCandles(raw, plot, opts);
  for (let n = 0; n < 4 && read; n++) {
    const all = read.candles;
    // a candle right after the last one that vanished at the frame edge also counts
    const low = all.some((c) => c.lo >= plot.y1 - 3) || all[all.length - 1].lo > plot.y1 - raw.height * 0.03;
    const high = all.some((c) => c.hi <= plot.y0 + 3) || all[all.length - 1].hi < plot.y0 + raw.height * 0.03;
    const y1 = low ? Math.min(Math.round(raw.height * 0.985), plot.y1 + Math.round(raw.height * 0.07)) : plot.y1;
    const y0 = high ? Math.max(0, plot.y0 - Math.round(raw.height * 0.05)) : plot.y0;
    if (y0 === plot.y0 && y1 === plot.y1) break;
    const next = { ...plot, y0, y1 }, again = readCandles(raw, next, opts);
    if (!again || again.candles.length < all.length || again.continuity < read.continuity - 0.05) break;
    plot = next;
    read = again;
  }
  return { plot, read };
}

const paint = () => new Promise<void>((r) => setTimeout(r, 30));

export async function readPhoto(photo: Photo, onStep: (s: string) => void): Promise<Reading> {
  onStep("Reading the price scale");
  await paint();
  let scale: Scale | null = null, symbol: string | undefined, timeframe: string | undefined, ocrError: string | undefined;
  try {
    ({ scale, symbol, timeframe } = await readScale(photo.raw));
  } catch {
    ocrError = "The text reader could not load. It needs internet the first time.";
  }
  onStep("Measuring every candle");
  await paint();
  const { plot, read } = readFitted(photo.raw, guessPlot(photo.raw, scale));
  return { photo, scale, plot, read, symbol, timeframe, ocrError };
}

export async function reread(r: Reading, plot: Rect, scale: Scale | null, opts: ReadOptions): Promise<Reading> {
  await paint();
  return { ...r, plot, scale, read: readCandles(r.photo.raw, plot, opts) };
}

export function toCandles(r: Reading): Candle[] {
  const s = r.scale, k = r.read;
  if (!s || !k) return [];
  return k.candles.map((c) => {
    const top = priceAt(s, c.top), bot = priceAt(s, c.bot), hi = priceAt(s, c.hi), lo = priceAt(s, c.lo);
    return { o: c.up ? bot : top, c: c.up ? top : bot, h: Math.max(hi, top), l: Math.min(lo, bot) };
  });
}

export function manualScale(y1: number, p1: number, y2: number, p2: number, decimals: number, axisLeft: number): Scale | null {
  if (!(p1 > 0) || !(p2 > 0) || Math.abs(y2 - y1) < 8) return null;
  const a = (p2 - p1) / (y2 - y1);
  if (!(a < 0)) return null;
  return { a, b: p1 - a * y1, log: false, decimals, axisLeft, source: "manual", labels: [{ y: y1, price: p1 }, { y: y2, price: p2 }].sort((m, n) => m.y - n.y) };
}
