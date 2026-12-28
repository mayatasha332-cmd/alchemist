/** Price axis reading: OCR words -> validated price scale. */
import { findMarket } from "../engine/markets";
import type { RawImage, Rect } from "./reader";

export interface Word { text: string; x0: number; x1: number; y: number; h: number; conf: number }
export interface Scale {
  /** price = a * y + b (or exp of it on a logarithmic axis), y in image pixels */
  a: number;
  b: number;
  log: boolean;
  decimals: number;
  labels: { y: number; price: number }[];
  axisLeft: number;
  source: "ocr" | "manual";
}

type Line = Pick<Scale, "a" | "b" | "log">;
export const priceAt = (s: Line, y: number) => (s.log ? Math.exp(s.a * y + s.b) : s.a * y + s.b);
export const yAt = (s: Line, price: number) => ((s.log ? Math.log(price) : price) - s.b) / s.a;

export function parsePrice(raw: string): { value: number; decimals: number; dotted: boolean } | null {
  const t = raw.replace(/[^\d.,]/g, "").replace(/^[.,]+|[.,]+$/g, "");
  const digits = t.replace(/\D/g, "");
  if (digits.length < 2 || digits.length > 9) return null;
  const seps = [...t.matchAll(/[.,]/g)].map((m) => ({ i: m.index ?? 0, c: m[0] }));
  if (!seps.length) return { value: Number(digits), decimals: 0, dotted: false };
  const last = seps[seps.length - 1];
  const tail = t.length - last.i - 1;
  if (seps.length === 1 && last.c === "," && tail === 3) return { value: Number(digits), decimals: 0, dotted: false };
  if (tail > 6 || tail < 1) return null;
  return { value: Number(digits) / 10 ** tail, decimals: tail, dotted: true };
}

/** Finds the one straight price scale that most axis labels agree on; misread labels fall out. */
export function fitScale(words: Word[], imgWidth: number): Scale | null {
  const parsed = words
    .map((w) => ({ w, p: parsePrice(w.text) }))
    .filter((q): q is { w: Word; p: NonNullable<ReturnType<typeof parsePrice>> } => !!q.p && q.p.value > 0);
  if (parsed.length < 3) return null;
  // Labels that lost their decimal point take the majority format.
  const decs = new Map<number, number>();
  for (const q of parsed) if (q.p.dotted) decs.set(q.p.decimals, (decs.get(q.p.decimals) ?? 0) + 1);
  const dec = [...decs].sort((a, b) => b[1] - a[1])[0]?.[0] ?? 0;
  const pts = parsed.map((q) => ({
    y: q.w.y, x0: q.w.x0, x1: q.w.x1, h: q.w.h,
    v: dec && q.p.decimals !== dec ? Number(q.w.text.replace(/\D/g, "")) / 10 ** dec : q.p.value,
  }));
  type Pt = (typeof pts)[number];
  const solve = (log: boolean) => {
    const f = (v: number) => (log ? Math.log(v) : v);
    let best: Pt[] = [], bestErr = Infinity;
    for (const p of pts) {
      for (const q of pts) {
        if (q.y - p.y < 12) continue;
        const a = (f(q.v) - f(p.v)) / (q.y - p.y);
        if (!(a < 0)) continue;
        const b = f(p.v) - a * p.y;
        const tol = Math.max(1.8, p.h * 0.17);
        const inl = pts.filter((r) => Math.abs((f(r.v) - b) / a - r.y) <= tol && Math.abs(r.x1 - p.x1) < imgWidth * 0.05);
        const err = inl.reduce((s, r) => s + Math.abs((f(r.v) - b) / a - r.y), 0) / inl.length;
        if (inl.length > best.length || (inl.length === best.length && err < bestErr)) { best = inl; bestErr = err; }
      }
    }
    return { best, err: bestErr, log, f };
  };
  const lin = solve(false), lg = solve(true);
  // Prefer the ordinary linear axis unless the logarithmic one explains clearly more labels.
  // Over a narrow price range the two are almost identical, so the simpler one wins there.
  const spread = lg.best.length ? Math.max(...lg.best.map((r) => r.v)) / Math.min(...lg.best.map((r) => r.v)) : 1;
  const win = spread > 1.06 && lg.best.length >= lin.best.length + 3 ? lg : lin;
  const { best, f, log } = win;
  if (best.length < 3 || (best.length === 3 && pts.length > 6)) return null;
  const n = best.length;
  const mx = best.map((p) => p.x0).sort((p, q) => p - q)[n >> 1];
  const my = best.reduce((s, p) => s + p.y, 0) / n, mv = best.reduce((s, p) => s + f(p.v), 0) / n;
  const a = best.reduce((s, p) => s + (p.y - my) * (f(p.v) - mv), 0) / best.reduce((s, p) => s + (p.y - my) ** 2, 0);
  return {
    a, b: mv - a * my, log, decimals: dec, source: "ocr",
    labels: best.map((p) => ({ y: p.y, price: p.v })).sort((p, q) => p.y - q.y),
    // text on the chart can merge with one label, so follow the column most labels share
    axisLeft: Math.min(...best.map((p) => p.x0).filter((x) => x >= mx - 1.6 * best[0].h)),
  };
}

/** Grey, dark-on-light, enlarged and contrast-stretched copy of one region. */
export function prepareForOcr(img: RawImage, r: Rect, scale: number): RawImage {
  const w = Math.round((r.x1 - r.x0) * scale), h = Math.round((r.y1 - r.y0) * scale);
  const g = new Float32Array(w * h);
  const hist = new Uint32Array(256);
  const lum = (x: number, y: number) => {
    const i = (Math.min(img.height - 1, y) * img.width + Math.min(img.width - 1, x)) * 4;
    return 0.3 * img.data[i] + 0.59 * img.data[i + 1] + 0.11 * img.data[i + 2];
  };
  for (let y = 0; y < h; y++) {
    const sy = Math.max(r.y0, r.y0 + (y + 0.5) / scale - 0.5), y0 = Math.floor(sy), fy = sy - y0;
    for (let x = 0; x < w; x++) {
      const sx = Math.max(r.x0, r.x0 + (x + 0.5) / scale - 0.5), x0 = Math.floor(sx), fx = sx - x0;
      const v = (lum(x0, y0) * (1 - fx) + lum(x0 + 1, y0) * fx) * (1 - fy) + (lum(x0, y0 + 1) * (1 - fx) + lum(x0 + 1, y0 + 1) * fx) * fy;
      g[y * w + x] = v;
      hist[Math.round(v)]++;
    }
  }
  let acc = 0, mid = 0;
  while (mid < 255 && (acc += hist[mid]) < (w * h) / 2) mid++;
  const dark = mid < 128;
  const out = new Uint8ClampedArray(w * h * 4);
  for (let i = 0; i < g.length; i++) {
    const d = dark ? (g[i] - mid) / Math.max(60, 235 - mid) : (mid - g[i]) / Math.max(60, mid - 20);
    const v = 255 - Math.max(0, Math.min(1, d * 1.25)) * 255;
    out[i * 4] = out[i * 4 + 1] = out[i * 4 + 2] = v;
    out[i * 4 + 3] = 255;
  }
  return { data: out, width: w, height: h };
}

export function detectSymbol(text: string): { symbol?: string; timeframe?: string } {
  const t = text.replace(/\s+/g, " ");
  const symbol = findMarket(t);
  let timeframe: string | undefined;
  const mt = t.match(/\b(M1|M5|M15|M30|H1|H2|H4|H8|H12|D1|W1)\b/);
  if (mt) timeframe = mt[1];
  else {
    const m = t.match(/(?:Dollar|TetherUS|Yen|Franc|(?:USD|JPY|CHF|CAD|GBP|AUD|NZD)\w*|GOLD|SILVER)\s*[^\w\s]{0,2}\s*[^\w\s]?\s*(\d{1,3})\s*([mhdw]?)\b/i);
    const d = t.match(/(?:Dollar|TetherUS|Yen|Franc|(?:USD|JPY|CHF|CAD|GBP|AUD|NZD)\w*|GOLD|SILVER)\W{1,5}(?:1\s*)?([DW])\b/);
    if (m) {
      const n = Number(m[1]), u = m[2].toLowerCase();
      const min = u === "h" ? n * 60 : u === "d" ? n * 1440 : u === "w" ? n * 10080 : n;
      timeframe = ({ 1: "M1", 5: "M5", 15: "M15", 30: "M30", 60: "H1", 120: "H2", 240: "H4", 480: "H8", 720: "H12", 1440: "D1", 10080: "W1" } as Record<number, string>)[min];
    } else if (d) timeframe = d[1] === "D" ? "D1" : "W1";
  }
  return { symbol, timeframe };
}
