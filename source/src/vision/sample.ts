import data from "./samples.json";

export type SampleKey = keyof typeof data;
export const SAMPLES: { key: SampleKey; label: string }[] = [
  { key: "gold", label: "Gold, 1 hour" },
  { key: "euro", label: "EURUSD, 15 minutes" },
  { key: "btc", label: "Bitcoin, 4 hours" },
];
export const sampleTruth = (k: SampleKey) => data[k];

/** Draws real recorded candles as a chart screenshot, which then goes through the normal reader. */
export function drawSample(key: SampleKey): HTMLCanvasElement {
  const d = data[key];
  const dark = key === "euro";
  const W = 1480, H = 860, axis = 110, top = 56, bottom = 50, step = 11, bw = 7;
  const cv = document.createElement("canvas");
  cv.width = W;
  cv.height = H;
  const g = cv.getContext("2d") as CanvasRenderingContext2D;
  const bg = dark ? "#131722" : "#ffffff", ink = dark ? "#d1d4dc" : "#131722", grid = dark ? "#1e2433" : "#eef0f4";
  const up = dark ? "#26a69a" : "#089981", down = dark ? "#ef5350" : "#f23645";
  g.fillStyle = bg;
  g.fillRect(0, 0, W, H);
  const hi = Math.max(...d.candles.map((c) => c[1])), lo = Math.min(...d.candles.map((c) => c[2]));
  const pad = (hi - lo) * 0.08, a = hi + pad, b = lo - pad;
  const y = (p: number) => top + ((a - p) / (a - b)) * (H - top - bottom);
  const raw = (a - b) / 12, mag = 10 ** Math.floor(Math.log10(raw));
  const tick = [1, 2, 5, 10].map((m) => m * mag).find((t) => t >= raw) as number;
  g.font = "17px Arial, sans-serif";
  g.textBaseline = "middle";
  for (let p = Math.ceil(b / tick) * tick; p < a; p += tick) {
    g.fillStyle = grid;
    g.fillRect(0, Math.round(y(p)), W - axis, 1);
    g.fillStyle = ink;
    g.fillText(p.toFixed(d.decimals).replace(/\B(?=(\d{3})+(?!\d)(?=\.|$))/g, d.decimals === 2 ? "," : ""), W - axis + 12, y(p));
  }
  g.font = "18px Arial, sans-serif";
  g.fillText(`${d.symbol} · ${({ H1: "1h", M15: "15m", H4: "4h" } as Record<string, string>)[d.timeframe]}`, 16, 26);
  d.candles.forEach(([o, h, l, c], i) => {
    const x = 14 + i * step;
    g.fillStyle = c >= o ? up : down;
    const yh = Math.round(y(h)), yl = Math.round(y(l)), yt = Math.round(y(Math.max(o, c))), yb = Math.round(y(Math.min(o, c)));
    g.fillRect(x + 3, yh, 1, Math.max(1, yl - yh));
    g.fillRect(x, yt, bw, Math.max(1, yb - yt));
  });
  return cv;
}
