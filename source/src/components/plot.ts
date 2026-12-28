import type {
  DrawingAnnotation,
  DrawingCategory,
  DrawingColorRole,
  Setup,
  SetupResult,
} from "../engine/types";

export interface ChartThemeColors {
  bg: string;
  grid: string;
  ink: string;
  soft: string;
  buy: string;
  sell: string;
  pink: string;
  gold: string;
  teal: string;
  halo: string;
  tagText: string;
}

export const LIGHT_THEME: ChartThemeColors = {
  bg: "#ffffff",
  grid: "#edf0f3",
  ink: "#16202b",
  soft: "#55636f",
  buy: "#1d5bd0",
  sell: "#c43a17",
  pink: "#c4175f",
  gold: "#b47100",
  teal: "#0f766e",
  halo: "rgba(255,255,255,0.88)",
  tagText: "#ffffff",
};

export const DARK_THEME: ChartThemeColors = {
  bg: "#11161f",
  grid: "#1d2533",
  ink: "#e6edf3",
  soft: "#8b98a8",
  buy: "#4c8bf5",
  sell: "#ef5a3c",
  pink: "#f25a9b",
  gold: "#e5a93b",
  teal: "#2dd4bf",
  halo: "rgba(17,22,31,0.9)",
  tagText: "#ffffff",
};

export const COLORS = LIGHT_THEME;

export interface Mapper {
  x: (i: number) => number;
  y: (p: number) => number;
  left: number;
  right: number;
  top: number;
  bottom: number;
  decimals: number;
  theme?: ChartThemeColors;
  lastIndex?: number;
}

export type LayerVisibility = Record<DrawingCategory, boolean>;
export const DEFAULT_LAYERS: LayerVisibility = {
  structure: true,
  trendlines: true,
  levels: true,
  zones: true,
  fib: true,
  confirmation: true,
  planning: true,
  sessions: true,
};

function colorFor(role: DrawingColorRole, th: ChartThemeColors): string {
  switch (role) {
    case "buy":
      return th.buy;
    case "sell":
      return th.sell;
    case "pink":
      return th.pink;
    case "gold":
      return th.gold;
    case "teal":
      return th.teal;
    case "soft":
      return th.soft;
    default:
      return th.ink;
  }
}

function tag(
  g: CanvasRenderingContext2D,
  text: string,
  x: number,
  y: number,
  fill: string,
  textColor = "#ffffff",
  align: "left" | "right" = "right",
) {
  const w = g.measureText(text).width + 10;
  const bx = align === "right" ? x - w : x;
  g.fillStyle = fill;
  g.beginPath();
  g.roundRect(bx, y - 9, w, 18, 4);
  g.fill();
  g.fillStyle = textColor;
  g.fillText(text, bx + 5, y + 0.5);
}

/**
 * Draws a Classic 6-engine Setup (preserved from https://alchemist.rogue-dirt.workers.dev/)
 * WITH BUGFIXES for SL/TP rendering:
 * 1) Never draws SL on the profit side or TP on the loss side.
 * 2) Clamps shaded boxes safely inside [m.top, m.bottom].
 * 3) Draws an elbow connector if a pill was shifted to avoid overlapping another pill.
 * 4) Marks out-of-frame lines clearly with ↑ / ↓ instead of floating a detached pill over candles.
 */
export function drawSetup(g: CanvasRenderingContext2D, s: Setup, m: Mapper) {
  const th = m.theme ?? LIGHT_THEME;
  g.save();
  g.beginPath();
  g.rect(m.left, m.top, m.right - m.left, m.bottom - m.top);
  g.clip();
  g.font = "600 12px Archivo, system-ui, sans-serif";
  g.textBaseline = "middle";
  g.lineCap = "round";

  for (const k of s.marks) {
    const x1 = m.x(k.i1);
    const y1 = m.y(k.p1);
    const x2 = m.x(k.i2);
    const y2 = m.y(k.p2);
    const ext = k.kind === "trendline" && x2 > x1 ? (m.right - x1) / (x2 - x1) : 1;
    for (const pass of [0, 1]) {
      g.strokeStyle = pass ? (k.kind === "trendline" ? th.ink : th.pink) : th.halo;
      g.lineWidth = pass ? 2 : 4.5;
      g.beginPath();
      g.moveTo(x1, y1);
      g.lineTo(x1 + (x2 - x1) * ext, y1 + (y2 - y1) * ext);
      g.stroke();
    }
  }

  const ex = m.y(s.entry);
  const st = m.y(s.stop);
  const tg = m.y(s.target);
  const isBuy = s.direction === "BUY";
  const tpValid = isBuy ? s.target > s.entry : s.target < s.entry;
  const slValid = isBuy ? s.stop < s.entry : s.stop > s.entry;

  const anchorIdx = m.lastIndex !== undefined ? Math.max(0, m.lastIndex - 10) : null;
  const x0 =
    anchorIdx !== null
      ? Math.min(m.right - 90, Math.max(m.left, Math.min(m.x(anchorIdx), m.right - (m.right - m.left) * 0.28)))
      : Math.max(m.left, m.right - (m.right - m.left) * 0.3);

  const clampY = (y: number) => Math.min(m.bottom, Math.max(m.top, y));
  const exC = clampY(ex);
  const tgC = clampY(tg);
  const stC = clampY(st);

  g.globalAlpha = 0.14;
  if (tpValid) {
    g.fillStyle = th.buy;
    g.fillRect(x0, Math.min(exC, tgC), m.right - x0, Math.abs(tgC - exC));
  }
  if (slValid) {
    g.fillStyle = th.sell;
    g.fillRect(x0, Math.min(exC, stC), m.right - x0, Math.abs(stC - exC));
  }
  g.globalAlpha = 1;

  const rrSuffix = s.rr > 0 && Number.isFinite(s.rr) ? ` (${s.rr.toFixed(1)}R)` : "";
  const rows = [
    { y: tg, t: "TP", p: s.target, c: th.buy, suffix: rrSuffix, valid: tpValid },
    { y: ex, t: "Entry", p: s.entry, c: th.pink, suffix: "", valid: true },
    { y: st, t: "SL", p: s.stop, c: th.sell, suffix: "", valid: slValid },
  ]
    .filter((r) => r.valid)
    .sort((a, b) => a.y - b.y);

  const ty = rows.map((r) => Math.min(m.bottom - 12, Math.max(m.top + 12, r.y)));
  for (let i = 1; i < ty.length; i++) ty[i] = Math.max(ty[i], ty[i - 1] + 20);
  if (ty.length && ty[ty.length - 1] > m.bottom - 12) {
    ty[ty.length - 1] = m.bottom - 12;
    for (let i = ty.length - 2; i >= 0; i--) ty[i] = Math.min(ty[i], ty[i + 1] - 20);
  }

  rows.forEach((r, i) => {
    const outAbove = r.y < m.top + 2;
    const outBelow = r.y > m.bottom - 2;
    const lineStart = r.t === "Entry" ? m.left : x0;
    const drawY = outAbove ? m.top + 2 : outBelow ? m.bottom - 2 : r.y;

    g.save();
    g.strokeStyle = r.c;
    g.lineWidth = r.t === "Entry" ? 2 : 1.6;
    if (outAbove || outBelow) g.setLineDash([4, 3]);
    g.beginPath();
    g.moveTo(lineStart, drawY);
    g.lineTo(m.right, drawY);
    g.stroke();

    // If collision avoidance nudged the pill away from the line, draw a thin connector tick so the line stays clear
    if (!outAbove && !outBelow && Math.abs(ty[i] - drawY) > 4) {
      g.setLineDash([2, 2]);
      g.lineWidth = 1;
      g.beginPath();
      g.moveTo(m.right - 8, drawY);
      g.lineTo(m.right - 8, ty[i]);
      g.stroke();
    }
    g.restore();

    const arrow = outAbove ? "↑ " : outBelow ? "↓ " : "";
    tag(g, `${arrow}${r.t} ${r.p.toFixed(m.decimals)}${r.suffix}`, m.right - 4, ty[i], r.c, th.tagText);
  });

  for (const d of s.dots) {
    const x = m.x(d.i);
    const y = m.y(d.p);
    g.fillStyle = th.pink;
    g.strokeStyle = th.bg;
    g.lineWidth = 2;
    g.beginPath();
    g.arc(x, y, 5, 0, Math.PI * 2);
    g.fill();
    g.stroke();
    const above = s.direction === "SELL";
    const w = g.measureText(d.label).width + 10;
    const limit = m.right - 122 - w;
    tag(
      g,
      d.label,
      Math.max(m.left + 2, x + 8 > limit ? Math.min(limit, x - 10 - w) : x + 8),
      Math.min(m.bottom - 12, Math.max(m.top + 12, y + (above ? -16 : 16))),
      th.ink,
      th.tagText,
      "left",
    );
  }
  g.restore();
}

/**
 * Institutional Drawing Renderer for Pages 1–154 Registry Setups (APA, TL 1-2-3, H4+2H, LKZ, CRT, Fibo, Master).
 */
export function drawAnnotations(
  g: CanvasRenderingContext2D,
  annotations: DrawingAnnotation[],
  m: Mapper,
  setup?: SetupResult | null,
  layers: LayerVisibility = DEFAULT_LAYERS,
) {
  const th = m.theme ?? LIGHT_THEME;
  g.save();
  g.beginPath();
  g.rect(m.left, m.top, m.right - m.left, m.bottom - m.top);
  g.clip();
  g.font = "600 11px Archivo, system-ui, sans-serif";
  g.textBaseline = "middle";
  g.lineCap = "round";

  const usedTagY: { x: number; y: number }[] = [];
  const placeY = (rawY: number, xPos: number) => {
    let y = Math.min(m.bottom - 12, Math.max(m.top + 12, rawY));
    for (let guard = 0; guard < 12; guard++) {
      const hit = usedTagY.some((u) => Math.abs(u.y - y) < 19 && Math.abs(u.x - xPos) < 140);
      if (!hit) break;
      y = y + 20 <= m.bottom - 12 ? y + 20 : Math.max(m.top + 12, y - 20);
    }
    usedTagY.push({ x: xPos, y });
    return y;
  };

  for (const d of annotations) {
    if (!layers[d.category]) continue;
    const col = colorFor(d.colorRole, th);

    if ((d.type === "ZONE" || d.type === "RECTANGLE" || d.type === "SESSION_RANGE") && d.top !== undefined && d.bottom !== undefined) {
      const a0 = d.anchors[0];
      const a1 = d.anchors[1];
      const x1 = Math.max(m.left, a0 ? m.x(a0.index) : m.left);
      const x2 = d.type === "SESSION_RANGE" && a1 && a1.index > (a0?.index ?? 0) ? m.x(a1.index) : m.right;
      const yTop = m.y(d.top);
      const yBot = m.y(d.bottom);
      g.save();
      g.globalAlpha = d.type === "SESSION_RANGE" ? 0.09 : 0.14;
      g.fillStyle = col;
      g.fillRect(x1, Math.min(yTop, yBot), Math.max(8, x2 - x1), Math.max(2, Math.abs(yBot - yTop)));
      g.globalAlpha = 0.7;
      g.strokeStyle = col;
      g.lineWidth = 1;
      if (d.type === "SESSION_RANGE") g.setLineDash([4, 4]);
      g.strokeRect(x1, Math.min(yTop, yBot), Math.max(8, x2 - x1), Math.max(2, Math.abs(yBot - yTop)));
      g.restore();
      const ly = placeY(Math.min(yTop, yBot) + 10, x1 + 4);
      tag(g, d.label, Math.min(m.right - 90, x1 + 4), ly, col, th.tagText, "left");
      continue;
    }

    if (d.type === "FIB_GRID" && d.anchors.length >= 2 && d.ratios?.length) {
      const a0 = d.anchors[0];
      const a1 = d.anchors[1];
      const xStart = Math.max(m.left, Math.min(m.x(a0.index), m.x(a1.index)));
      const xEnd = m.right - 6;
      const span = a1.price - a0.price;
      for (const r of d.ratios) {
        const lvlPrice = a1.price - r * span;
        const yl = m.y(lvlPrice);
        if (yl < m.top || yl > m.bottom) continue;
        const isKey = r >= 0.618 && r <= 0.822;
        g.save();
        g.strokeStyle = isKey ? th.pink : col;
        g.globalAlpha = isKey ? 0.85 : 0.45;
        g.lineWidth = isKey ? 1.4 : 1;
        g.setLineDash(isKey ? [] : [3, 3]);
        g.beginPath();
        g.moveTo(xStart, yl);
        g.lineTo(xEnd, yl);
        g.stroke();
        g.restore();
        if (r === 0 || r === 0.25 || r === 0.618 || r === 0.786 || r === 1) {
          g.save();
          g.fillStyle = isKey ? th.pink : th.soft;
          g.fillText(`${r}`, xStart + 4, yl - 7);
          g.restore();
        }
      }
      continue;
    }

    if ((d.type === "DIAGONAL_LINE" || d.type === "EXTENDED_TRENDLINE") && d.anchors.length >= 2) {
      const a0 = d.anchors[0];
      const a1 = d.anchors[1];
      const x1 = m.x(a0.index);
      const y1 = m.y(a0.price);
      const targetIdx =
        d.type === "EXTENDED_TRENDLINE" && m.lastIndex !== undefined
          ? Math.max(a1.index, m.lastIndex + 4)
          : a1.index;
      const pEnd = d.slope !== undefined ? a0.price + d.slope * (targetIdx - a0.index) : a1.price;
      const x2 = m.x(targetIdx);
      const y2 = m.y(pEnd);
      g.save();
      if (d.style === "dashed") g.setLineDash([6, 4]);
      for (const pass of [0, 1]) {
        g.strokeStyle = pass ? col : th.halo;
        g.lineWidth = pass ? 2 : 4.2;
        g.beginPath();
        g.moveTo(x1, y1);
        g.lineTo(x2, y2);
        g.stroke();
      }
      g.restore();
      if (d.label) {
        const midX = Math.max(m.left + 8, Math.min(m.right - 90, (x1 + x2) / 2));
        const midY = placeY((y1 + y2) / 2 - 12, midX);
        tag(g, d.label, midX, midY, col, th.tagText, "left");
      }
      continue;
    }

    if (d.type === "HORIZONTAL_LINE" && d.anchors.length >= 1) {
      const a0 = d.anchors[0];
      const xStart = Math.max(m.left, a0.index > 0 ? m.x(a0.index) : m.left);
      const y = m.y(a0.price);
      g.save();
      g.strokeStyle = col;
      g.lineWidth = d.style === "double" ? 1.5 : 1.8;
      if (d.style === "dashed") g.setLineDash([5, 4]);
      g.beginPath();
      g.moveTo(xStart, y);
      g.lineTo(m.right, y);
      g.stroke();
      if (d.style === "double") {
        g.beginPath();
        g.moveTo(xStart, y + 3.5);
        g.lineTo(m.right, y + 3.5);
        g.stroke();
      }
      g.restore();
      const ly = placeY(y, m.right - 4);
      tag(g, `${d.label} ${a0.price.toFixed(m.decimals)}`, m.right - 4, ly, col, th.tagText, "right");
      continue;
    }

    if (d.type === "CANDLE_HIGHLIGHT" && d.anchors.length >= 1) {
      const a0 = d.anchors[0];
      const cx = m.x(a0.index);
      const cy = m.y(a0.price);
      g.save();
      g.strokeStyle = th.pink;
      g.lineWidth = 2;
      g.beginPath();
      g.arc(cx, cy, 10, 0, Math.PI * 2);
      g.stroke();
      g.restore();
      const ly = placeY(cy - 18, cx);
      tag(g, d.label, Math.max(m.left + 4, Math.min(m.right - 130, cx - 20)), ly, th.pink, th.tagText, "left");
      continue;
    }

    if (d.type === "STRUCTURAL_POINT" && d.anchors.length >= 1) {
      const a0 = d.anchors[0];
      const x = m.x(a0.index);
      const y = m.y(a0.price);
      g.save();
      g.fillStyle = col;
      g.strokeStyle = th.bg;
      g.lineWidth = 2;
      g.beginPath();
      g.arc(x, y, 4.5, 0, Math.PI * 2);
      g.fill();
      g.stroke();
      g.restore();
      if (!d.label) continue;
      const offset = d.colorRole === "sell" ? -15 : 15;
      const ly = placeY(y + offset, x);
      const w = g.measureText(d.label).width + 10;
      const lx = Math.max(m.left + 2, Math.min(m.right - w - 8, x - w / 2));
      tag(g, d.label, lx, ly, col, th.tagText, "left");
    }
  }

  if (layers.planning && setup && setup.planning.entry !== null) {
    const x0 = Math.max(m.left, m.right - (m.right - m.left) * 0.28);
    const ey = m.y(setup.planning.entry);
    const sl = setup.planning.stopLoss;
    const tp = setup.planning.takeProfits[0]?.price ?? null;

    if (sl !== null) {
      const sy = m.y(sl);
      g.save();
      g.globalAlpha = 0.14;
      g.fillStyle = th.sell;
      g.fillRect(x0, Math.min(ey, sy), m.right - x0, Math.abs(sy - ey));
      g.globalAlpha = 1;
      g.strokeStyle = th.sell;
      g.lineWidth = 1.5;
      g.beginPath();
      g.moveTo(x0, sy);
      g.lineTo(m.right, sy);
      g.stroke();
      tag(g, `SL ${sl.toFixed(m.decimals)}`, m.right - 4, placeY(sy, m.right - 4), th.sell, th.tagText);
      g.restore();
    }
    if (tp !== null) {
      const ty = m.y(tp);
      g.save();
      g.globalAlpha = 0.14;
      g.fillStyle = th.buy;
      g.fillRect(x0, Math.min(ey, ty), m.right - x0, Math.abs(ty - ey));
      g.globalAlpha = 1;
      g.strokeStyle = th.buy;
      g.lineWidth = 1.5;
      g.beginPath();
      g.moveTo(x0, ty);
      g.lineTo(m.right, ty);
      g.stroke();
      tag(g, `TP1 ${tp.toFixed(m.decimals)}`, m.right - 4, placeY(ty, m.right - 4), th.buy, th.tagText);
      g.restore();
    }
    g.save();
    g.strokeStyle = th.pink;
    g.lineWidth = 1.8;
    g.setLineDash([4, 3]);
    g.beginPath();
    g.moveTo(x0, ey);
    g.lineTo(m.right, ey);
    g.stroke();
    tag(g, `ENTRY ${setup.planning.entry.toFixed(m.decimals)}`, m.right - 4, placeY(ey, m.right - 4), th.pink, th.tagText);
    g.restore();
  }

  g.restore();
}
