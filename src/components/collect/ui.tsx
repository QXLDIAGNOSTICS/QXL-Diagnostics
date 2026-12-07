"use client";

import React from "react";
import { X } from "lucide-react";

const TONES: Record<string, string> = {
  green: "bg-emerald-50 text-emerald-700 dark:bg-emerald-950/40 dark:text-emerald-300",
  amber: "bg-amber-50 text-amber-800 dark:bg-amber-950/40 dark:text-amber-300",
  red: "bg-red-50 text-red-700 dark:bg-red-950/40 dark:text-red-300",
  blue: "bg-sky-50 text-sky-800 dark:bg-sky-950/40 dark:text-sky-300",
  gray: "bg-slate-100 text-slate-700 dark:bg-gray-800 dark:text-gray-300",
};

export function Pill({ tone = "gray", children }: { tone?: keyof typeof TONES; children: React.ReactNode }) {
  return <span className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-semibold ${TONES[tone]}`}>{children}</span>;
}

export function jobTone(status?: string | null): keyof typeof TONES {
  switch (status) {
    case "collected":
      return "green";
    case "unassigned":
    case "assigned":
    case "partially_collected":
      return "amber";
    case "unsuccessful":
    case "cancelled":
      return "red";
    case "acknowledged":
    case "en_route":
    case "arrived":
      return "blue";
    default:
      return "gray";
  }
}

export function Panel({ title, actions, children }: { title: string; actions?: React.ReactNode; children: React.ReactNode }) {
  return (
    <section className="rounded-xl border border-slate-200 bg-white p-4 dark:border-gray-800 dark:bg-gray-900">
      <div className="mb-3 flex items-center justify-between gap-3">
        <h2 className="text-base font-semibold text-slate-900 dark:text-white">{title}</h2>
        {actions}
      </div>
      {children}
    </section>
  );
}

export function Drawer({ open, title, onClose, children }: { open: boolean; title: string; onClose: () => void; children: React.ReactNode }) {
  if (!open) return null;
  return (
    <div className="fixed inset-0 z-50 flex justify-end bg-black/30" role="dialog" aria-modal="true" aria-label={title} onClick={onClose}>
      <div
        className="h-full w-full max-w-2xl overflow-y-auto bg-white p-6 shadow-xl dark:bg-gray-900"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="mb-4 flex items-center justify-between">
          <h2 className="text-lg font-bold text-slate-900 dark:text-white">{title}</h2>
          <button onClick={onClose} aria-label="Close" className="rounded-lg p-2 hover:bg-slate-100 dark:hover:bg-gray-800">
            <X className="h-5 w-5" />
          </button>
        </div>
        {children}
      </div>
    </div>
  );
}

export const inputCls =
  "rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-sky-500 dark:border-gray-700 dark:bg-gray-950 dark:text-white";
export const btnCls =
  "inline-flex items-center gap-1.5 rounded-lg bg-slate-900 px-3 py-2 text-sm font-semibold text-white hover:bg-slate-700 disabled:opacity-50 dark:bg-sky-600 dark:hover:bg-sky-500";
export const btnGhostCls =
  "inline-flex items-center gap-1.5 rounded-lg border border-slate-300 px-3 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-50 dark:border-gray-700 dark:text-gray-200 dark:hover:bg-gray-800";

export function ErrorNote({ message }: { message: string | null }) {
  if (!message) return null;
  return (
    <p role="alert" className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700 dark:bg-red-950/40 dark:text-red-300">
      {message}
    </p>
  );
}

/** "3:20 pm" today, "3 Dec, 3:20 pm" on another day. */
export function when(iso: string) {
  const d = new Date(iso);
  const today = new Date().toDateString() === d.toDateString();
  return today
    ? d.toLocaleTimeString("en-IN", { timeStyle: "short" })
    : d.toLocaleString("en-IN", { day: "numeric", month: "short", hour: "numeric", minute: "2-digit" });
}

export function errorText(e: unknown) {
  return e instanceof Error ? e.message : "Something went wrong";
}

/**
 * "Spent 1 h 40 min · expected 1 h 10 min (+30 min)", coloured by how far over.
 * While a trip is still going, spent and expected aren't comparable yet (the
 * expected time covers the whole trip), so the difference is shown only once
 * it's finished, or as soon as it is running late.
 */
export function SpentVsExpected({
  spent,
  expected,
  compact,
  inProgress,
  late,
  delta: lateBy,
}: {
  spent: number | null | undefined;
  expected: number | null | undefined;
  compact?: boolean;
  inProgress?: boolean;
  late?: boolean;
  /** Minutes over what was expected by now (from the server), when late. */
  delta?: number | null;
}) {
  if (spent == null || expected == null) return <span className="text-slate-500">Not started</span>;
  const fmt = (m: number) => {
    const t = Math.round(m);
    return t < 60 ? `${t} min` : `${Math.floor(t / 60)} h${t % 60 ? ` ${t % 60} min` : ""}`;
  };
  const delta = Math.round(inProgress && lateBy != null ? lateBy : spent - expected);
  const tone =
    delta > 15 ? "text-red-700 dark:text-red-300" : delta > 5 ? "text-amber-700 dark:text-amber-300" : "text-emerald-700 dark:text-emerald-300";
  return (
    <span className="whitespace-nowrap">
      {compact ? "" : "Spent "}
      <b className="text-slate-900 dark:text-white">{fmt(spent)}</b>
      {inProgress ? <span className="text-slate-500"> so far</span> : null}
      <span className="text-slate-500"> · expected {fmt(expected)}</span>{" "}
      {!inProgress ? (
        <span className={`font-semibold ${tone}`}>
          ({delta >= 0 ? "+" : "−"}
          {fmt(Math.abs(delta))})
        </span>
      ) : late ? (
        <span className="font-semibold text-red-700 dark:text-red-300">
          {lateBy != null && lateBy > 0 ? `(+${fmt(lateBy)} late)` : "(running late)"}
        </span>
      ) : null}
    </span>
  );
}

type TripLike = {
  stage: string;
  delta_min?: number | null;
  stale?: boolean;
  started_at?: string | null;
  km_travelled: number;
  spent_min: number | null;
  expected_min: number;
  late: boolean;
  legs: {
    key: string;
    label: string;
    running: boolean;
    done: boolean;
    spent_min: number | null;
    expected_min: number | null;
    buffer_min: number | null;
    speed_kmh: number | null;
    estimated: boolean;
    km: number | null;
  }[];
};

/** Whole-trip view: distance, time against a normal day with traffic, and each leg. */
export function TripSummary({ trip }: { trip: TripLike }) {
  const fmt = (m: number | null) => (m == null ? "—" : `${Math.round(m)} min`);
  return (
    <div className="space-y-3 rounded-lg border border-slate-200 p-3 dark:border-gray-800">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h3 className="font-semibold text-slate-900 dark:text-white">Trip</h3>
        {trip.stale ? (
          <Pill tone="red">Stuck</Pill>
        ) : trip.late ? (
          <Pill tone="red">Running late</Pill>
        ) : trip.stage === "done" ? (
          <Pill tone="green">Done</Pill>
        ) : (
          <Pill tone="blue">{trip.stage === "not_started" ? "Not started" : "In progress"}</Pill>
        )}
      </div>
      {trip.stale && (
        <p className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700 dark:bg-red-950/40 dark:text-red-300">
          Open since {trip.started_at ? when(trip.started_at) : "an earlier day"}. The collector never closed this visit in the
          app: ask them to finish it, or reassign it.
        </p>
      )}
      <div className="grid grid-cols-2 gap-3 text-sm">
        <div>
          <div className="text-xs font-semibold text-slate-500">Distance travelled</div>
          <div className="text-lg font-bold text-slate-900 dark:text-white">{trip.km_travelled.toFixed(1)} km</div>
        </div>
        <div>
          <div className="text-xs font-semibold text-slate-500">Time</div>
          <div className="text-sm">
            <SpentVsExpected
              spent={trip.spent_min}
              expected={trip.expected_min}
              compact
              inProgress={trip.stage !== "done"}
              late={trip.late}
              delta={trip.delta_min}
            />
          </div>
        </div>
      </div>
      <ol className="space-y-1.5 text-sm">
        {trip.legs.map((leg) => {
          const over = leg.spent_min != null && leg.expected_min != null && leg.spent_min > leg.expected_min + 5;
          return (
            <li key={leg.key} className="flex flex-wrap items-baseline justify-between gap-x-3">
              <span className="flex items-center gap-2">
                <span
                  className={`h-2 w-2 rounded-full ${leg.done ? "bg-emerald-500" : leg.running ? "animate-pulse bg-sky-500" : "bg-slate-300 dark:bg-gray-700"}`}
                  aria-hidden
                />
                <span className="font-medium">{leg.label}</span>
                {leg.km != null && leg.km > 0 && <span className="text-slate-500">{leg.km.toFixed(1)} km</span>}
              </span>
              <span className={over ? "font-semibold text-amber-700 dark:text-amber-300" : "text-slate-600 dark:text-gray-300"}>
                {fmt(leg.spent_min)} / {fmt(leg.expected_min)}
                {leg.speed_kmh ? <span className="text-xs text-slate-500"> · traffic {leg.speed_kmh} km/h, +{fmt(leg.buffer_min)} buffer</span> : null}
                {leg.estimated ? <span className="text-xs text-slate-500"> · estimate</span> : null}
              </span>
            </li>
          );
        })}
      </ol>
      <p className="text-xs text-slate-500">
        Expected time assumes a normal day: city speed for the time of day, a buffer for parking and finding the door, time at the door by
        number of tests, and the drive to the lab or a courier handover.
      </p>
    </div>
  );
}
