"use client";
import { useEffect, useRef, useState, type PointerEvent } from "react";
import type { DrawingAnnotation, Setup, SetupResult } from "../engine/types";
import { yAt } from "../vision/axis";
import type { Reading } from "../vision/photo";
import type { Rect } from "../vision/reader";
import { COLORS, drawAnnotations, drawSetup } from "./plot";

export interface Edit {
  plot: Rect;
  y1: number;
  y2: number;
}

interface Props {
  reading: Reading;
  setup: Setup | null;
  registrySetup?: SetupResult | null;
  /** PDF drawing selected in the scanner, painted on the photo with the same mapper */
  pdfDrawings?: DrawingAnnotation[];
  outlines: boolean;
  edit: Edit | null;
  onEdit: (e: Edit) => void;
  picking: "up" | "down" | null;
  onPick: (x: number, y: number) => void;
}

type Handle = "x0" | "x1" | "y0" | "y1" | "p1" | "p2";

export function PhotoCanvas({ reading, setup, registrySetup = null, pdfDrawings = [], outlines, edit, onEdit, picking, onPick }: Props) {
  const wrap = useRef<HTMLDivElement>(null);
  const ref = useRef<HTMLCanvasElement>(null);
  const [width, setWidth] = useState(0);
  const drag = useRef<Handle | null>(null);
  const { photo, plot, read, scale } = reading;
  const full = !!edit || !!picking;

  const W = photo.canvas.width;
  const H = photo.canvas.height;
  const view: Rect = full
    ? { x0: 0, y0: 0, x1: W, y1: H }
    : { x0: plot.x0, y0: plot.y0, x1: W, y1: Math.min(H, plot.y1 + H * 0.03) };
  const k = width / (view.x1 - view.x0 || 1);
  const height = Math.round((view.y1 - view.y0) * k);

  useEffect(() => {
    const el = wrap.current;
    if (!el) return;
    const ro = new ResizeObserver(() => setWidth(el.clientWidth));
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  useEffect(() => {
    const cv = ref.current;
    if (!cv || !width) return;
    const dpr = Math.min(3, window.devicePixelRatio || 1);
    cv.width = Math.round(width * dpr);
    cv.height = Math.round(height * dpr);
    const g = cv.getContext("2d") as CanvasRenderingContext2D;
    g.setTransform(dpr, 0, 0, dpr, 0, 0);
    g.imageSmoothingQuality = "high";
    g.drawImage(photo.canvas, view.x0, view.y0, view.x1 - view.x0, view.y1 - view.y0, 0, 0, width, height);
    const X = (x: number) => (x - view.x0) * k;
    const Y = (y: number) => (y - view.y0) * k;

    if (read && outlines && !picking) {
      for (const c of read.candles) {
        g.strokeStyle = g.fillStyle = c.up ? COLORS.buy : COLORS.sell;
        const w = Math.max(1.5, read.bodyWidth * k);
        const cx = X(c.cx);
        g.lineWidth = 1;
        g.beginPath();
        g.moveTo(cx, Y(c.hi));
        g.lineTo(cx, Y(c.lo));
        g.stroke();
        g.fillRect(cx - w / 2, Y(c.top), w, Math.max(1, (c.bot - c.top) * k));
      }
    }
    if ((setup || registrySetup || pdfDrawings.length) && read && scale && !full) {
      const cs = read.candles;
      const last = cs.length - 1;
      const mapper = {
        x: (i: number) => X(i <= last ? cs[Math.max(0, i)].cx : cs[last].cx + (i - last) * read.pitch),
        y: (p: number) => Y(yAt(scale, p)),
        left: 0,
        right: X(plot.x1),
        top: 0,
        bottom: height,
        decimals: scale.decimals || 2,
        lastIndex: last,
      };
      if (setup) drawSetup(g, setup, mapper);
      if (registrySetup) drawAnnotations(g, registrySetup.drawings, mapper, registrySetup);
      if (pdfDrawings.length) drawAnnotations(g, pdfDrawings, mapper);
    }
    if (edit) {
      const p = edit.plot;
      g.fillStyle = "rgba(22,32,43,.45)";
      g.fillRect(0, 0, width, Y(p.y0));
      g.fillRect(0, Y(p.y1), width, height - Y(p.y1));
      g.fillRect(0, Y(p.y0), X(p.x0), Y(p.y1) - Y(p.y0));
      g.fillRect(X(p.x1), Y(p.y0), width - X(p.x1), Y(p.y1) - Y(p.y0));
      g.strokeStyle = COLORS.pink;
      g.lineWidth = 2;
      g.strokeRect(X(p.x0), Y(p.y0), X(p.x1) - X(p.x0), Y(p.y1) - Y(p.y0));
      const knob = (x: number, y: number, t = "") => {
        g.fillStyle = COLORS.pink;
        g.strokeStyle = "#fff";
        g.beginPath();
        g.arc(x, y, 11, 0, 7);
        g.fill();
        g.stroke();
        g.fillStyle = "#fff";
        g.font = "700 13px Archivo, system-ui, sans-serif";
        g.textAlign = "center";
        g.textBaseline = "middle";
        g.fillText(t, x, y + 0.5);
        g.textAlign = "left";
      };
      const mx = (X(p.x0) + X(p.x1)) / 2;
      const my = (Y(p.y0) + Y(p.y1)) / 2;
      knob(Math.max(12, X(p.x0)), my);
      knob(X(p.x1), my);
      knob(mx, Y(p.y0));
      knob(mx, Math.min(height - 12, Y(p.y1)));
      g.setLineDash([6, 4]);
      for (const y of [edit.y1, edit.y2]) {
        g.beginPath();
        g.moveTo(0, Y(y));
        g.lineTo(width, Y(y));
        g.stroke();
      }
      g.setLineDash([]);
      knob(width * 0.25, Y(edit.y1), "A");
      knob(width * 0.25, Y(edit.y2), "B");
    }
  });

  const at = (e: PointerEvent) => {
    const r = (ref.current as HTMLCanvasElement).getBoundingClientRect();
    return { x: view.x0 + (e.clientX - r.left) / k, y: view.y0 + (e.clientY - r.top) / k };
  };
  const down = (e: PointerEvent) => {
    const q = at(e);
    if (picking) return onPick(q.x, q.y);
    if (!edit) return;
    const p = edit.plot;
    const mx = (p.x0 + p.x1) / 2;
    const my = (p.y0 + p.y1) / 2;
    const a = (view.x1 - view.x0) * 0.25;
    const knobs: [Handle, number, number][] = [
      ["p1", a, edit.y1],
      ["p2", a, edit.y2],
      ["x0", p.x0, my],
      ["x1", p.x1, my],
      ["y0", mx, p.y0],
      ["y1", mx, p.y1],
    ];
    let best: Handle | null = null;
    let d = 34 / k;
    for (const [h, x, y] of knobs) {
      const v = Math.hypot(q.x - x, q.y - y);
      if (v < d) {
        d = v;
        best = h;
      }
    }
    drag.current = best;
    if (best) (e.target as Element).setPointerCapture(e.pointerId);
  };
  const move = (e: PointerEvent) => {
    const h = drag.current;
    if (!h || !edit) return;
    const q = at(e);
    const p = { ...edit.plot };
    const cx = Math.min(W, Math.max(0, q.x));
    const cy = Math.min(H, Math.max(0, q.y));
    if (h === "p1") return onEdit({ ...edit, y1: cy });
    if (h === "p2") return onEdit({ ...edit, y2: cy });
    if (h === "x0") p.x0 = Math.min(cx, p.x1 - 60);
    if (h === "x1") p.x1 = Math.max(cx, p.x0 + 60);
    if (h === "y0") p.y0 = Math.min(cy, p.y1 - 60);
    if (h === "y1") p.y1 = Math.max(cy, p.y0 + 60);
    onEdit({ ...edit, plot: p });
  };

  return (
    <div ref={wrap} className="overflow-hidden rounded-xl border border-line bg-surface">
      <canvas
        ref={ref}
        role="img"
        aria-label={read ? `Your chart with ${read.candles.length} measured candles drawn on top` : "Your chart"}
        style={{ width: "100%", height, touchAction: edit ? "none" : "auto", cursor: picking ? "crosshair" : undefined, display: "block" }}
        onPointerDown={down}
        onPointerMove={move}
        onPointerUp={() => (drag.current = null)}
        onPointerCancel={() => (drag.current = null)}
      />
    </div>
  );
}
