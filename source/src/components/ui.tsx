"use client";
import type { ButtonHTMLAttributes, ReactNode } from "react";
import { cn } from "../utils/cn";
import type { CheckState, ClassicCheckState, SetupStatus, Status } from "../engine/types";
import type { RuleGovernanceKind } from "../engine/registry";

export function Button({
  tone = "plain",
  className,
  ...p
}: ButtonHTMLAttributes<HTMLButtonElement> & { tone?: "solid" | "plain" }) {
  return (
    <button
      type="button"
      className={cn(
        "inline-flex min-h-11 items-center justify-center gap-2 rounded-lg px-4 text-[15px] font-semibold whitespace-nowrap transition-colors",
        tone === "solid"
          ? "bg-ink text-paper hover:opacity-90"
          : "border border-line bg-surface text-ink hover:border-ink",
        className,
      )}
      {...p}
    />
  );
}

export function Select({
  label,
  value,
  onChange,
  options,
}: {
  label: string;
  value: string;
  onChange: (v: string) => void;
  options: { value: string; label: string; group?: string }[];
}) {
  const groups = [...new Set(options.map((o) => o.group))];
  return (
    <label className="block min-w-0">
      <span className="mb-1 block text-sm text-soft">{label}</span>
      <select
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className="h-11 w-full rounded-lg border border-line bg-surface px-3 text-[15px] font-medium text-ink"
      >
        {groups.map((g) => {
          const list = options
            .filter((o) => o.group === g)
            .map((o) => (
              <option key={o.value} value={o.value}>
                {o.label}
              </option>
            ));
          return g ? (
            <optgroup key={g} label={g}>
              {list}
            </optgroup>
          ) : (
            list
          );
        })}
      </select>
    </label>
  );
}

const ICON: Record<ClassicCheckState | CheckState, { d: string; c: string; t: string }> = {
  pass: { d: "M5 10.5l3.4 3.4L15 6.8", c: "text-ink", t: "Met" },
  wait: { d: "M10 5.5V10l3 2", c: "text-soft", t: "Waiting" },
  pending: { d: "M10 5.5V10l3 2", c: "text-soft", t: "Pending" },
  fail: { d: "M6 6l8 8M14 6l-8 8", c: "text-sell", t: "Failed" },
  unknown: { d: "M7.6 7.6a2.4 2.4 0 1 1 3.4 2.2c-.7.4-1 .8-1 1.6M10 14.2v.1", c: "text-soft", t: "Unknown" },
  unclear: { d: "M7.6 7.6a2.4 2.4 0 1 1 3.4 2.2c-.7.4-1 .8-1 1.6M10 14.2v.1", c: "text-soft", t: "Unresolved" },
};

export function StateIcon({ state }: { state: ClassicCheckState | CheckState }) {
  const i = ICON[state];
  return (
    <svg
      viewBox="0 0 20 20"
      className={cn("mt-0.5 size-5 shrink-0", i.c)}
      role="img"
      aria-label={i.t}
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      {(state === "wait" || state === "pending") && <circle cx="10" cy="10" r="7.5" strokeWidth="1.4" />}
      <path d={i.d} />
    </svg>
  );
}

export const STATUS_TEXT: Record<Status, string> = {
  QUALIFIED: "Qualified",
  WAITING: "Waiting",
  FORMING: "Forming",
  INVALIDATED: "Rejected",
  UNCERTAIN: "Unclear photo",
  NO_SETUP: "No setup",
};

export function StatusTag({ status }: { status: Status }) {
  return (
    <span
      className={cn(
        "inline-block rounded-md px-2 py-0.5 text-sm font-semibold whitespace-nowrap",
        status === "QUALIFIED"
          ? "bg-pink text-white"
          : status === "WAITING" || status === "UNCERTAIN"
            ? "bg-ink text-paper"
            : "bg-line text-ink",
      )}
    >
      {STATUS_TEXT[status]}
    </span>
  );
}

export const REGISTRY_STATUS_TEXT: Record<SetupStatus, string> = {
  CONFIRMED: "Confirmed",
  AWAITING_CONFIRMATION: "Awaiting confirmation",
  FORMING: "Forming",
  INVALIDATED: "Invalidated",
  UNCLEAR: "Unclear",
};

export function RegistryStatusTag({ status }: { status: SetupStatus }) {
  return (
    <span
      className={cn(
        "inline-block rounded-md px-2 py-0.5 text-xs font-semibold whitespace-nowrap",
        status === "CONFIRMED"
          ? "bg-pink text-white"
          : status === "AWAITING_CONFIRMATION"
            ? "bg-ink text-paper"
            : status === "FORMING"
              ? "bg-buy/15 text-buy"
              : status === "INVALIDATED"
                ? "bg-sell/15 text-sell"
                : "bg-line text-ink",
      )}
    >
      {REGISTRY_STATUS_TEXT[status]}
    </span>
  );
}

export function GovernanceTag({ kind }: { kind: RuleGovernanceKind }) {
  const label =
    kind === "CONFIRMED"
      ? "Confirmed"
      : kind === "ENGINEERING_ASSUMPTION"
        ? "Assumption"
        : kind === "PROPOSED"
          ? "Proposed"
          : "Unresolved";
  return (
    <span
      className={cn(
        "inline-block rounded px-1.5 py-0.5 text-[11px] font-semibold whitespace-nowrap",
        kind === "CONFIRMED"
          ? "bg-buy/15 text-buy"
          : kind === "ENGINEERING_ASSUMPTION"
            ? "bg-ink/10 text-ink"
            : "bg-sell/15 text-sell",
      )}
    >
      {label}
    </span>
  );
}

export function Notice({ title, children }: { title: string; children?: ReactNode }) {
  return (
    <div role="status" className="rounded-xl border border-line bg-surface p-4">
      <p className="font-semibold text-ink">{title}</p>
      {children && <div className="mt-1 text-[15px] text-soft">{children}</div>}
    </div>
  );
}
