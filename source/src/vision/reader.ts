/**
 * Chart photo reader.
 *
 * Measures candles straight from pixels at full resolution. Nothing here guesses:
 * a candle exists only if a body-shaped block of candle colour sits on the
 * chart's regular bar grid.
 *
 *  1. Background colour per row (handles gradient themes).
 *  2. Group the remaining ink into colour clusters.
 *  3. Connected components -> body width and bar spacing (the grid).
 *  4. Every colour hypothesis is read slot by slot and scored.
 *  5. Up/down colours are decided by price continuity (a candle opens where the
 *     previous one closed), so any colour theme works.
 */

export interface RawImage {
  data: Uint8ClampedArray | Uint8Array;
  width: number;
  height: number;
}
export interface Rect {
  x0: number;
  y0: number;
  x1: number;
  y1: number;
}
export type RGB = [number, number, number];

export interface PxCandle {
  slot: number;
  cx: number;
  /** pixel rows, y grows downward */
  top: number;
  bot: number;
  hi: number;
  lo: number;
  cls: 0 | 1;
  up: boolean;
}

export interface ReadResult {
  candles: PxCandle[];
  pitch: number;
  bodyWidth: number;
  upColor: RGB;
  downColor: RGB;
  /** 0..1, how closely each open matches the previous close */
  continuity: number;
  /** 0..1, share of bar positions that hold a candle */
  coverage: number;
  /** 0..1, how clearly the up/down colours were separated */
  directionMargin: number;
  /** 0..1, share of bodies that run on in another colour past their measured edge */
  spill: number;
  quality: "good" | "check" | "reject";
  notes: string[];
}

export interface ReadOptions {
  colors?: [RGB, RGB];
  swap?: boolean;
}

interface Comp {
  x0: number;
  x1: number;
  y0: number;
  y1: number;
  area: number;
  min: number[];
  max: number[];
}
interface Cluster {
  color: RGB;
  n: number;
}
interface Seg {
  slot: number;
  cx: number;
  top: number;
  bot: number;
  hi: number;
  lo: number;
  cls: 0 | 1;
  weight: number;
}

const dist = (a: ArrayLike<number>, b: ArrayLike<number>) =>
  Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);

const median = (v: number[]) => {
  if (!v.length) return 0;
  const s = [...v].sort((a, b) => a - b);
  return s[s.length >> 1];
};

function rowBackground(img: RawImage, p: Rect): Float32Array {
  const bg = new Float32Array(img.height * 3);
  const hist = new Uint32Array(4096);
  const sum = new Float64Array(4096 * 3);
  for (let y = p.y0; y < p.y1; y++) {
    hist.fill(0);
    sum.fill(0);
    let best = 0;
    for (let x = p.x0; x < p.x1; x += 2) {
      const i = (y * img.width + x) * 4;
      const r = img.data[i], g = img.data[i + 1], b = img.data[i + 2];
      const k = ((r >> 4) << 8) | ((g >> 4) << 4) | (b >> 4);
      hist[k]++;
      sum[k * 3] += r;
      sum[k * 3 + 1] += g;
      sum[k * 3 + 2] += b;
      if (hist[k] > hist[best]) best = k;
    }
    for (let c = 0; c < 3; c++) bg[y * 3 + c] = sum[best * 3 + c] / Math.max(1, hist[best]);
  }
  // Rows covered by a drawn zone take a zone colour as "background"; smooth with
  // the overall trend so an isolated band does not flip the reference.
  const out = new Float32Array(bg);
  const span = Math.max(6, Math.round((p.y1 - p.y0) * 0.09));
  for (let y = p.y0; y < p.y1; y++) {
    for (let c = 0; c < 3; c++) {
      const w: number[] = [];
      for (let k = -span; k <= span; k += Math.max(1, span >> 3)) {
        const yy = Math.min(p.y1 - 1, Math.max(p.y0, y + k));
        w.push(bg[yy * 3 + c]);
      }
      out[y * 3 + c] = median(w);
    }
  }
  return out;
}

function findClusters(img: RawImage, p: Rect, bg: Float32Array): Cluster[] {
  const n = new Uint32Array(4096);
  const s = new Float64Array(4096 * 3);
  for (let y = p.y0; y < p.y1; y++) {
    const br = bg[y * 3], bgG = bg[y * 3 + 1], bb = bg[y * 3 + 2];
    for (let x = p.x0; x < p.x1; x++) {
      const i = (y * img.width + x) * 4;
      const r = img.data[i], g = img.data[i + 1], b = img.data[i + 2];
      if (Math.abs(r - br) + Math.abs(g - bgG) + Math.abs(b - bb) < 60) continue;
      const k = ((r >> 4) << 8) | ((g >> 4) << 4) | (b >> 4);
      n[k]++;
      s[k * 3] += r;
      s[k * 3 + 1] += g;
      s[k * 3 + 2] += b;
    }
  }
  const order = [...n.keys()].filter((k) => n[k] > 12).sort((a, b) => n[b] - n[a]).slice(0, 220);
  const out: Cluster[] = [];
  for (const k of order) {
    const c: RGB = [s[k * 3] / n[k], s[k * 3 + 1] / n[k], s[k * 3 + 2] / n[k]];
    const hit = out.find((o) => dist(o.color, c) < 46);
    if (hit) hit.n += n[k];
    else if (out.length < 14) out.push({ color: c, n: n[k] });
  }
  return out;
}

function buildMask(img: RawImage, p: Rect, bg: Float32Array, color: RGB, other?: RGB): Uint8Array {
  const w = p.x1 - p.x0, h = p.y1 - p.y0;
  const m = new Uint8Array(w * h);
  for (let y = 0; y < h; y++) {
    const yy = y + p.y0;
    const b0 = [bg[yy * 3], bg[yy * 3 + 1], bg[yy * 3 + 2]];
    const t = Math.min(72, 0.5 * dist(color, b0));
    const t2 = t * t;
    for (let x = 0; x < w; x++) {
      const i = (yy * img.width + x + p.x0) * 4;
      const dr = img.data[i] - color[0], dg = img.data[i + 1] - color[1], db = img.data[i + 2] - color[2];
      const d2 = dr * dr + dg * dg + db * db;
      if (d2 >= t2) continue;
      if (other) {
        const er = img.data[i] - other[0], eg = img.data[i + 1] - other[1], eb = img.data[i + 2] - other[2];
        if (er * er + eg * eg + eb * eb < d2) continue;
      }
      m[y * w + x] = 1;
    }
  }
  return m;
}

/** Removes thin horizontal strokes (levels, zone borders) that would glue candles together. */
function eraseHorizontals(m: Uint8Array, w: number, h: number, minLen: number) {
  const kill: [number, number, number][] = [];
  const probe = 6;
  for (let y = 0; y < h; y++) {
    let x = 0;
    while (x < w) {
      if (!m[y * w + x]) { x++; continue; }
      let e = x;
      while (e < w && m[y * w + e]) e++;
      if (e - x >= minLen) {
        let above = 0, below = 0;
        for (let k = x; k < e; k++) {
          if (y >= probe && m[(y - probe) * w + k]) above++;
          if (y + probe < h && m[(y + probe) * w + k]) below++;
        }
        if (above < (e - x) * 0.6 && below < (e - x) * 0.6) kill.push([y, x, e]);
      }
      x = e;
    }
  }
  for (const [y, a, b] of kill) m.fill(0, y * w + a, y * w + b);
}

function components(m: Uint8Array, w: number, h: number): Comp[] {
  const comps: Comp[] = [];
  const parent: number[] = [];
  const find = (a: number): number => {
    while (parent[a] !== a) { parent[a] = parent[parent[a]]; a = parent[a]; }
    return a;
  };
  const runs: [number, number, number, number][] = [];
  let prev: [number, number, number][] = [];
  for (let y = 0; y < h; y++) {
    const cur: [number, number, number][] = [];
    let x = 0, pi = 0;
    while (x < w) {
      if (!m[y * w + x]) { x++; continue; }
      let e = x;
      while (e < w && m[y * w + e]) e++;
      let id = -1;
      while (pi < prev.length && prev[pi][1] <= x) pi++;
      for (let q = pi; q < prev.length && prev[q][0] < e; q++) {
        const r = find(prev[q][2]);
        if (id < 0) id = r;
        else if (r !== id) parent[r] = id;
      }
      if (id < 0) { id = parent.length; parent.push(id); }
      cur.push([x, e, id]);
      runs.push([y, x, e, id]);
      x = e;
    }
    prev = cur;
  }
  const byRoot = new Map<number, Comp>();
  for (const [y, a, b, id] of runs) {
    const r = find(id);
    let c = byRoot.get(r);
    if (!c) {
      c = { x0: a, x1: b, y0: y, y1: y + 1, area: 0, min: [], max: [] };
      byRoot.set(r, c);
      comps.push(c);
    }
    c.x0 = Math.min(c.x0, a);
    c.x1 = Math.max(c.x1, b);
    c.y1 = y + 1;
    c.area += b - a;
    const k = y - c.y0;
    c.min[k] = c.min[k] === undefined ? a : Math.min(c.min[k], a);
    c.max[k] = c.max[k] === undefined ? b : Math.max(c.max[k], b);
  }
  return comps;
}

/** A clean candle: a rectangular body with at most a thin centred wick. */
function cleanCandle(c: Comp): { w: number; cx: number; wick: boolean } | null {
  const H = c.y1 - c.y0, W = c.x1 - c.x0;
  if (W < 2 || H < 3 || W > 90) return null;
  let first = -1, last = -1, wide = 0, odd = 0, wick = 0, wc = 0;
  for (let k = 0; k < H; k++) {
    const e = (c.max[k] ?? 0) - (c.min[k] ?? 0);
    if (e >= 0.75 * W) {
      if (first < 0) first = k;
      last = k;
      wide++;
    }
  }
  if (first < 0 || wide < (last - first + 1) * 0.8) return null;
  const cx = (c.x0 + c.x1) / 2;
  for (let k = 0; k < H; k++) {
    if (k >= first && k <= last) continue;
    const e = (c.max[k] ?? 0) - (c.min[k] ?? 0);
    if (e > Math.max(3, 0.45 * W) || Math.abs((c.max[k] + c.min[k]) / 2 - cx) > 0.2 * W + 1) odd++;
    else { wick++; wc += e; }
  }
  if (odd > 2) return null;
  if (wick && wc / wick > 0.65 * W) return null;
  return { w: W, cx, wick: wick > 1 };
}

interface Grid { pitch: number; phase: number; width: number; n: number }

function fitGrid(comps: Comp[]): Grid | null {
  const clean = comps.map(cleanCandle).filter((c): c is NonNullable<typeof c> => !!c);
  const wicked = clean.filter((c) => c.wick);
  const basis = wicked.length >= 12 ? wicked : clean;
  if (basis.length < 10) return null;
  const counts = new Map<number, number>();
  for (const c of basis) counts.set(c.w, (counts.get(c.w) ?? 0) + 1);
  let width = 0, best = 0;
  for (const [w] of counts) {
    const s = (counts.get(w) ?? 0) + 0.6 * ((counts.get(w - 1) ?? 0) + (counts.get(w + 1) ?? 0));
    if (s > best) { best = s; width = w; }
  }
  const ok = clean.filter((c) => Math.abs(c.w - width) <= 1 + 0.12 * width).sort((a, b) => a.cx - b.cx);
  if (ok.length < 10) return null;
  const diffs: number[] = [];
  for (let i = 1; i < ok.length; i++) {
    const d = ok[i].cx - ok[i - 1].cx;
    if (d >= Math.max(2, width * 0.95) && d <= width * 3.2 + 3) diffs.push(d);
  }
  if (diffs.length < 6) return null;
  // the grid step is the smallest well-supported gap, not the median (missing bars double it)
  diffs.sort((a, b) => a - b);
  const p0 = diffs[Math.floor(diffs.length * 0.3)];
  const span = ok[ok.length - 1].cx - ok[0].cx;
  let pitch = p0, phase = ok[0].cx, score = -1;
  const step = Math.max(0.0004, (p0 * p0) / (8 * Math.max(span, 1)));
  for (let p = p0 * 0.86; p <= p0 * 1.16; p += step) {
    let re = 0, im = 0;
    for (const c of ok) {
      const a = (2 * Math.PI * c.cx) / p;
      re += Math.cos(a);
      im += Math.sin(a);
    }
    const s = Math.hypot(re, im) / ok.length;
    if (s > score) {
      score = s;
      pitch = p;
      phase = (Math.atan2(im, re) / (2 * Math.PI)) * p;
    }
  }
  if (score < 0.45) return null;
  return { pitch, phase, width, n: ok.length };
}

interface Hypothesis { spill: number; segs: Seg[]; grid: Grid; colors: [RGB, RGB]; cost: number; costSwap: number; score: number }

function readSlots(
  img: RawImage, p: Rect, bg: Float32Array, masks: Uint8Array[], comps: Comp[][], grid: Grid, colors: RGB[],
): Seg[] {
  const w = p.x1 - p.x0, h = p.y1 - p.y0;
  const { pitch, phase, width } = grid;
  const centres = new Map<number, number>();
  const work = masks.map((m) => m);
  comps.forEach((list, ci) => {
    let cleanN = 0, wideN = 0;
    for (const c of list) {
      const k = cleanCandle(c);
      if (k && Math.abs(k.w - width) <= 1 + 0.12 * width) {
        cleanN++;
        const s = Math.round((k.cx - phase) / pitch);
        if (Math.abs(k.cx - (s * pitch + phase)) < pitch * 0.35) centres.set(s, k.cx);
      } else if (c.x1 - c.x0 > 1.7 * pitch) wideN++;
    }
    // Arrows, labels and zones in the candle colour: wide blobs that are not candles.
    if (cleanN > wideN * 1.2) {
      let m: Uint8Array | null = null;
      for (const c of list) {
        const cw = c.x1 - c.x0;
        if (cw <= Math.max(1.7 * pitch, pitch + 3)) continue;
        const solid = c.area / (cw * (c.y1 - c.y0));
        if (cw < 6 * pitch && solid < 0.62 && c.y1 - c.y0 > 3 && cw < 3.2 * pitch) continue;
        m ??= Uint8Array.from(work[ci]);
        for (let y = c.y0; y < c.y1; y++) {
          const k = y - c.y0;
          if (c.min[k] !== undefined) m.fill(0, y * w + c.min[k], y * w + c.max[k]);
        }
      }
      if (m) work[ci] = m;
    }
  });

  const hw = Math.max(1, (width - 1) / 2);
  const s0 = Math.ceil((hw - phase) / pitch), s1 = Math.floor((w - 1 - hw - phase) / pitch);
  const segs: Seg[] = [];
  const isInk = (x: number, y: number, ink: RGB) => {
    const i = ((y + p.y0) * img.width + x + p.x0) * 4;
    const yy = (y + p.y0) * 3;
    let dot = 0, len = 0, rr = 0;
    for (let c = 0; c < 3; c++) {
      const a = img.data[i + c] - bg[yy + c], b = ink[c] - bg[yy + c];
      dot += a * b;
      len += b * b;
    }
    if (len < 900) return false;
    const t = dot / len;
    if (t < 0.32) return false;
    for (let c = 0; c < 3; c++) {
      const a = img.data[i + c] - bg[yy + c], b = ink[c] - bg[yy + c];
      rr += (a - Math.min(t, 1.15) * b) ** 2;
    }
    return rr < 60 * 60;
  };
  const wickR = Math.max(1, Math.round(width * 0.12));

  for (let s = s0; s <= s1; s++) {
    const cx = centres.get(s) ?? s * pitch + phase;
    const a = Math.max(0, Math.round(cx - hw - 0.5)), b = Math.min(w, a + width);
    const mid = Math.min(w - 1, Math.floor((a + b) / 2));
    const quarter = Math.max(1, Math.floor(width * 0.3));
    for (let ci = 0; ci < work.length; ci++) {
      const m = work[ci];
      let y = 0;
      while (y < h) {
        // start of a segment
        let any = false;
        for (let x = a; x < b; x++) if (m[y * w + x]) { any = true; break; }
        if (!any) { y++; continue; }
        const start = y;
        let end = y, first = -1, last = -1, solid = 0, gap = 0, foreign = 0, hi = -1, lo = -1;
        while (y < h) {
          let cnt = 0, left = false, right = false, wick = false;
          for (let x = a; x < b; x++) {
            if (!m[y * w + x]) continue;
            cnt++;
            if (x - a < quarter) left = true;
            if (b - 1 - x < quarter) right = true;
            if (Math.abs(x - mid) <= wickR) wick = true;
          }
          const body = cnt >= 0.68 * width || (left && right && width >= 5);
          if (body || wick) {
            gap = 0;
            foreign = 0;
            end = y;
            if (hi < 0) hi = y;
            lo = y;
            if (body) {
              if (first < 0) first = y;
              last = y;
              solid++;
            }
          } else {
            gap++;
            const i = ((y + p.y0) * img.width + mid + p.x0) * 4, yy = (y + p.y0) * 3;
            if (Math.abs(img.data[i] - bg[yy]) + Math.abs(img.data[i + 1] - bg[yy + 1]) + Math.abs(img.data[i + 2] - bg[yy + 2]) > 50) foreign++;
            // a drawn line crossing the candle leaves a short gap full of other ink
            if (gap > 2 && !(foreign === gap && gap <= 8)) break;
          }
          y++;
        }
        y = Math.max(end + 1, start + 1);
        if (first < 0 || solid < (last - first + 1) * 0.6) continue;
        const height = lo - hi + 1;
        segs.push({
          slot: s, cx, top: first, bot: last + 1, hi, lo: lo + 1, cls: ci as 0 | 1,
          weight: (last - first + 1) * 2 + height,
        });
      }
    }
  }

  // Wicks and borders may use a third colour (black wicks on coloured bodies).
  const tips = new Map<number, { n: number; s: RGB }>();
  let near = 0;
  for (const g of segs) {
    if (g.bot - g.top < 3) continue;
    for (const y of [g.hi - 2, g.lo + 1]) {
      if (y < 1 || y >= h - 1) continue;
      const x = Math.min(w - 1, Math.max(0, Math.floor(g.cx)));
      const i = ((y + p.y0) * img.width + x + p.x0) * 4, yy = (y + p.y0) * 3;
      const c: RGB = [img.data[i], img.data[i + 1], img.data[i + 2]];
      near++;
      if (dist(c, [bg[yy], bg[yy + 1], bg[yy + 2]]) < 70) continue;
      const k = ((c[0] >> 5) << 6) | ((c[1] >> 5) << 3) | (c[2] >> 5);
      const e = tips.get(k) ?? { n: 0, s: [0, 0, 0] as RGB };
      e.n++;
      for (let q = 0; q < 3; q++) e.s[q] += c[q];
      tips.set(k, e);
    }
  }
  const inks: RGB[][] = colors.map((c) => [c]);
  const top = [...tips.values()].sort((a, b) => b.n - a.n)[0];
  if (top && top.n > near * 0.18) {
    const ink: RGB = [top.s[0] / top.n, top.s[1] / top.n, top.s[2] / top.n];
    for (const l of inks) l.push(ink);
  }
  for (const g of segs) {
    const xs = [...new Set([Math.floor(g.cx), Math.floor(g.cx - 0.5), Math.round(g.cx)])].filter((x) => x >= 0 && x < w);
    const list = inks[Math.min(g.cls, inks.length - 1)];
    const inkAt = (y: number) => xs.some((x) => list.some((k) => isInk(x, y, k)));
    const limit = Math.round(h * 0.25);
    // compression can blank a single wick pixel, so one or two missing pixels are bridged
    const reach = (from: number, dir: 1 | -1) => {
      let last = from;
      for (let n = 1, y = from + dir; n < limit && y >= 0 && y < h && Math.abs(y - last) <= 3; n++, y += dir) if (inkAt(y)) last = y;
      return last;
    };
    g.hi = reach(g.hi, -1);
    g.lo = reach(g.lo - 1, 1) + 1;
  }
  return segs;
}

/** One candle per slot, chosen to agree with its neighbours; stray ink dropped. */
function chain(input: Seg[], h: number): Seg[] {
  // Volume bars share one baseline; candles do not.
  const base = new Map<number, number>();
  for (const s of input) if (s.lo > h * 0.6) base.set(s.lo, (base.get(s.lo) ?? 0) + 1);
  const nSlots = new Set(input.map((s) => s.slot)).size;
  const floors = [...base].filter(([, n]) => n > Math.max(8, nSlots * 0.22)).map(([y]) => y);
  const segs = floors.length ? input.filter((s) => !floors.some((y) => Math.abs(s.lo - y) <= 1)) : input;
  const bySlot = new Map<number, Seg[]>();
  for (const s of segs) {
    if (s.lo - s.hi > h * 0.8) continue;
    const l = bySlot.get(s.slot) ?? [];
    l.push(s);
    bySlot.set(s.slot, l);
  }
  const slots = [...bySlot.keys()].sort((a, b) => a - b);
  if (!slots.length) return [];
  const unit = Math.max(4, median(segs.filter((s) => s.lo - s.hi > 3).map((s) => s.lo - s.hi)));
  // Best path: prefers substantial candles that connect to the previous one.
  const gapOf = (a: Seg, b: Seg) => Math.max(0, Math.max(a.hi, b.hi) - Math.min(a.lo, b.lo));
  type Node = { s: Seg; best: number; prev: Node | null };
  const nodes: Node[][] = [];
  let bestEnd: Node | null = null;
  for (const slot of slots) {
    const row: Node[] = [];
    for (const s of (bySlot.get(slot) ?? []).sort((a, b) => b.weight - a.weight).slice(0, 6)) {
      const thin = s.lo - s.hi <= 3;
      const gain = thin ? 0.35 : 1 + Math.min(1, s.weight / (unit * 3));
      const node: Node = { s, best: gain, prev: null };
      for (let q = nodes.length - 1; q >= 0 && q >= nodes.length - 8; q--) {
        for (const pn of nodes[q]) {
          const dSlot = s.slot - pn.s.slot;
          if (dSlot > 12) continue;
          const g = gapOf(pn.s, s) / unit;
          const cost = Math.min(6, g * 1.5) + (dSlot - 1) * 0.25;
          if (g > 5) continue;
          const v = pn.best + gain - cost;
          if (v > node.best) { node.best = v; node.prev = pn; }
        }
      }
      row.push(node);
      if (!bestEnd || node.best > bestEnd.best) bestEnd = node;
    }
    nodes.push(row);
  }
  const out: Seg[] = [];
  for (let n = bestEnd; n; n = n.prev) out.push(n.s);
  out.reverse();
  // trailing thin marks are dashes of a price line, not candles
  while (out.length > 2) {
    const l = out[out.length - 1], q = out[out.length - 2];
    if (l.lo - l.hi <= 3 && (l.slot - q.slot > 1 || q.lo - q.hi <= 3)) out.pop();
    else break;
  }
  return out;
}

/** Mean distance between each close and the next open, for both colour assignments. */
function directionCost(s: Seg[]): [number, number] {
  const a: number[] = [], b: number[] = [];
  for (let i = 1; i < s.length; i++) {
    if (s[i].slot - s[i - 1].slot !== 1) continue;
    const p = s[i - 1], n = s[i];
    const close0 = p.cls === 0 ? p.top : p.bot, open0 = n.cls === 0 ? n.bot : n.top;
    const close1 = p.cls === 1 ? p.top : p.bot, open1 = n.cls === 1 ? n.bot : n.top;
    a.push(Math.abs(close0 - open0));
    b.push(Math.abs(close1 - open1));
  }
  const trim = (v: number[]) => {
    if (!v.length) return 1e9;
    v.sort((x, y) => x - y);
    const k = Math.max(1, Math.floor(v.length * 0.85));
    return v.slice(0, k).reduce((x, y) => x + y, 0) / k;
  };
  return [trim(a), trim(b)];
}

/** Outline-only themes: split candles by what is inside the body (hollow vs filled). */
function splitByInterior(img: RawImage, p: Rect, s: Seg[], width: number): [RGB, RGB] | null {
  const cols: { g: Seg; c: RGB }[] = [];
  for (const g of s) {
    if (g.bot - g.top < 5) continue;
    const y = Math.floor((g.top + g.bot) / 2) + p.y0;
    const acc: RGB = [0, 0, 0];
    let n = 0;
    for (const dx of [-Math.floor(width / 4), Math.floor(width / 4)]) {
      const i = (y * img.width + Math.floor(g.cx) + dx + p.x0) * 4;
      for (let c = 0; c < 3; c++) acc[c] += img.data[i + c];
      n++;
    }
    cols.push({ g, c: [acc[0] / n, acc[1] / n, acc[2] / n] });
  }
  if (cols.length < 10) return null;
  let A = cols[0].c, B = cols[0].c, far = 0;
  for (const a of cols) { const d = dist(a.c, A); if (d > far) { far = d; B = a.c; } }
  if (far < 60) return null;
  for (let it = 0; it < 6; it++) {
    const sa: RGB = [0, 0, 0], sb: RGB = [0, 0, 0];
    let na = 0, nb = 0;
    for (const { g, c } of cols) {
      const inA = dist(c, A) <= dist(c, B);
      g.cls = inA ? 0 : 1;
      const t = inA ? sa : sb;
      for (let q = 0; q < 3; q++) t[q] += c[q];
      if (inA) na++; else nb++;
    }
    if (!na || !nb) return null;
    A = [sa[0] / na, sa[1] / na, sa[2] / na];
    B = [sb[0] / nb, sb[1] / nb, sb[2] / nb];
  }
  const share = cols.filter((c) => c.g.cls === 0).length / cols.length;
  if (share < 0.12 || share > 0.88) return null;
  return [A, B];
}

function evaluate(
  img: RawImage, p: Rect, bg: Float32Array, colors: RGB[], cache: Map<string, { m: Uint8Array; c: Comp[] }>,
): Hypothesis | null {
  const w = p.x1 - p.x0, h = p.y1 - p.y0;
  const get = (c: RGB, o?: RGB) => {
    const k = `${c.map(Math.round)}|${o ? o.map(Math.round) : ""}`;
    let e = cache.get(k);
    if (!e) {
      const m = buildMask(img, p, bg, c, o);
      eraseHorizontals(m, w, h, Math.max(40, w * 0.035));
      e = { m, c: components(m, w, h) };
      cache.set(k, e);
    }
    return e;
  };
  const parts = colors.length === 2 ? [get(colors[0], colors[1]), get(colors[1], colors[0])] : [get(colors[0])];
  const grid = fitGrid(parts.flatMap((q) => q.c));
  if (!grid) return null;
  const raw = readSlots(img, p, bg, parts.map((q) => q.m), parts.map((q) => q.c), grid, colors);
  const segs = chain(raw, h);
  if (segs.length < 10) return null;
  let pair: [RGB, RGB];
  if (colors.length === 1) {
    const split = splitByInterior(img, p, segs, grid.width);
    if (!split) return null;
    pair = split;
  } else {
    pair = [colors[0], colors[1]];
    const share = segs.filter((s) => s.cls === 0).length / segs.length;
    if (share < 0.1 || share > 0.9) return null;
  }
  const [cost, costSwap] = directionCost(segs);
  const range = segs.reduce((a, s) => a + s.lo - s.hi, 0) / segs.length;
  const gap = Math.min(cost, costSwap) / Math.max(1, range);
  const span = segs[segs.length - 1].slot - segs[0].slot + 1;
  const sep = 1 - Math.min(1, Math.min(cost, costSwap) / Math.max(0.01, Math.max(cost, costSwap)));
  // A drawn diagonal line also "steps" regularly, but every step is the same height. Candles vary.
  const heights = segs.map((s) => s.lo - s.hi);
  const mean = heights.reduce((a, b) => a + b, 0) / heights.length;
  const vary = Math.sqrt(heights.reduce((a, b) => a + (b - mean) ** 2, 0) / heights.length) / Math.max(1, mean);
  const wicked = segs.filter((s) => s.lo - s.hi > s.bot - s.top + 1).length / segs.length;
  const real = Math.min(1, vary / 0.35) * Math.min(1, 0.15 + wicked * 2.5) * Math.min(1, mean / (grid.width * 1.2));
  // A body that carries on in a different colour past its measured edge was misread.
  let cut = 0;
  for (const g of segs) {
    const solidAt = (y: number) => {
      if (y < 0 || y >= h) return false;
      const yy = (y + p.y0) * 3;
      return [-0.28, 0.28].every((f) => {
        const x = Math.min(w - 1, Math.max(0, Math.round(g.cx - 0.5 + f * grid.width)));
        const i = ((y + p.y0) * img.width + x + p.x0) * 4;
        return dist([img.data[i], img.data[i + 1], img.data[i + 2]], [bg[yy], bg[yy + 1], bg[yy + 2]]) > 95;
      });
    };
    if (solidAt(g.top - 4) || solidAt(g.bot + 3)) cut++;
  }
  const spill = cut / segs.length;
  const area = segs.reduce((a, s) => a + (s.bot - s.top), 0) * grid.width;
  const score =
    area ** 0.35 * (1 - spill) ** 2 * Math.min(segs.length, 220) * Math.max(0.02, 1 - gap) * (0.4 + 0.6 * (segs.length / span)) *
    (0.5 + 0.5 * sep) * real * (grid.width < 3 ? 0.3 : 1);
  return { segs, grid, colors: pair, cost, costSwap, score, spill };
}

export function readCandles(img: RawImage, plot: Rect, opts: ReadOptions = {}): ReadResult | null {
  const p: Rect = {
    x0: Math.max(0, Math.round(plot.x0)), y0: Math.max(0, Math.round(plot.y0)),
    x1: Math.min(img.width, Math.round(plot.x1)), y1: Math.min(img.height, Math.round(plot.y1)),
  };
  if (p.x1 - p.x0 < 60 || p.y1 - p.y0 < 60) return null;
  const bg = rowBackground(img, p);
  const cache = new Map<string, { m: Uint8Array; c: Comp[] }>();
  let best: Hypothesis | null = null;
  const consider = (h: Hypothesis | null) => { if (h && (!best || h.score > best.score)) best = h; };

  if (opts.colors) {
    consider(evaluate(img, p, bg, opts.colors, cache));
  } else {
    const w = p.x1 - p.x0, h = p.y1 - p.y0;
    const midRow = Math.round((p.y0 + p.y1) / 2) * 3, base = [bg[midRow], bg[midRow + 1], bg[midRow + 2]];
    const found = findClusters(img, p, bg)
      .filter((c) => dist(c.color, base) > 85) // closer shades are compression halos
      .map((c) => {
        const m = buildMask(img, p, bg, c.color);
        eraseHorizontals(m, w, h, Math.max(40, w * 0.035));
        const list = components(m, w, h);
        cache.set(`${c.color.map(Math.round)}|`, { m, c: list });
        const good = list.map(cleanCandle).filter((k) => k && k.w >= 2);
        const cols = new Set(good.map((k) => Math.floor((k as { cx: number }).cx / (w / 40))));
        return { c: c.color, n: c.n, s: good.length * (0.3 + cols.size / 40) };
      })
      .filter((r) => r.s > 1.5)
      .sort((a, b) => b.s - a.s);
    // Compression splits a colour into body and wick shades, so the biggest areas always get a turn too.
    const ranked = [...new Set([...found.slice(0, 5), ...[...found].sort((a, b) => b.n - a.n).slice(0, 4)])];
    for (let i = 0; i < ranked.length; i++) {
      consider(evaluate(img, p, bg, [ranked[i].c], cache));
      for (let j = i + 1; j < ranked.length; j++) {
        if (dist(ranked[i].c, ranked[j].c) < 50) continue;
        consider(evaluate(img, p, bg, [ranked[i].c, ranked[j].c], cache));
      }
    }
  }
  if (!best) return null;
  const H = best as Hypothesis;
  let zeroUp = opts.colors ? true : H.cost <= H.costSwap;
  if (opts.swap) zeroUp = !zeroUp;
  const chosen = zeroUp ? H.cost : H.costSwap;
  const range = H.segs.reduce((a, s) => a + s.lo - s.hi, 0) / H.segs.length;
  const continuity = Math.max(0, 1 - chosen / Math.max(1, range));
  const coverage = H.segs.length / (H.segs[H.segs.length - 1].slot - H.segs[0].slot + 1);
  const directionMargin = 1 - Math.min(H.cost, H.costSwap) / Math.max(0.01, Math.max(H.cost, H.costSwap));

  const notes: string[] = [];
  const bw = H.grid.width;
  if (bw < 4) notes.push("Candles are only a few pixels wide. Zoom in on the chart and take the screenshot again for exact wicks.");
  if (H.segs.length < 40) notes.push("Few candles in view. Around 60 to 150 gives the rules enough structure.");
  if (coverage < 0.93) notes.push("Some bars could not be read, usually because a drawing or label covers them.");
  if (directionMargin < 0.35) notes.push("Up and down colours were hard to separate. Check the outlines and swap them if they are reversed.");
  if (continuity < 0.8) notes.push("Opens do not line up well with previous closes, so some bodies may be misread.");
  if (H.spill > 0.06) notes.unshift("Some bodies seem to continue past where they were measured. Pick the candle colours by hand, or use an uncompressed screenshot.");
  let quality: ReadResult["quality"] = "good";
  if (H.spill > 0.06 || bw < 4 || coverage < 0.9 || continuity < 0.82 || directionMargin < 0.35 || H.segs.length < 40) quality = "check";
  if (H.spill > 0.2 || bw < 3 || coverage < 0.6 || continuity < 0.6 || directionMargin < 0.2 || H.segs.length < 30) quality = "reject";

  return {
    candles: H.segs.map((s) => ({
      slot: s.slot, cx: s.cx + p.x0, top: s.top + p.y0, bot: s.bot + p.y0, hi: s.hi + p.y0, lo: s.lo + p.y0,
      cls: s.cls, up: (s.cls === 0) === zeroUp,
    })),
    pitch: H.grid.pitch, bodyWidth: bw,
    upColor: H.colors[zeroUp ? 0 : 1], downColor: H.colors[zeroUp ? 1 : 0],
    continuity, coverage, directionMargin, spill: H.spill, quality, notes,
  };
}
