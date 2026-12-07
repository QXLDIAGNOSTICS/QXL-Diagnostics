"use client";

import React, { useCallback, useEffect, useState } from "react";
import dynamic from "next/dynamic";
import { Loader2, MapPin, RefreshCw } from "lucide-react";
import { collectApi, human, km, type Collector, type LiveJob } from "@/lib/collectApi";
import { btnGhostCls, ErrorNote, errorText, jobTone, Panel, Pill, SpentVsExpected, TripSummary, when } from "@/components/collect/ui";
import type { FocusTarget } from "@/components/collect/LiveMap";

const LiveMap = dynamic(() => import("@/components/collect/LiveMap"), {
  ssr: false,
  loading: () => (
    <div className="flex h-[520px] items-center justify-center rounded-xl border border-slate-200 dark:border-gray-800">
      <Loader2 className="h-6 w-6 animate-spin text-slate-400" />
    </div>
  ),
});

const ago = (iso: string) => {
  const mins = Math.round((Date.now() - new Date(iso).getTime()) / 60000);
  if (mins < 1) return "just now";
  if (mins < 60) return `${mins} min ago`;
  return when(iso);
};

const POLL_MS = 10000;

const stageLabel = (j: LiveJob) =>
  j.trip?.stale ? "Stuck" : j.is_delayed ? "Delayed" : j.stage === "handover" ? "Taking samples to lab" : human(j.status);

export default function LivePage() {
  const [jobs, setJobs] = useState<LiveJob[]>([]);
  const [collectors, setCollectors] = useState<Collector[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [updated, setUpdated] = useState<Date | null>(null);
  const [focus, setFocus] = useState<FocusTarget>(null);
  const [selected, setSelected] = useState<string | null>(null);

  const load = useCallback(async () => {
    try {
      const r = await collectApi.live();
      setJobs(r.jobs);
      setCollectors(r.collectors);
      setUpdated(new Date());
      setError(null);
    } catch (e) {
      setError(errorText(e));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
    // Poll while the tab is visible; catch up at once when it comes back.
    const t = setInterval(() => {
      if (document.visibilityState === "visible") load();
    }, POLL_MS);
    const onVisible = () => document.visibilityState === "visible" && load();
    document.addEventListener("visibilitychange", onVisible);
    return () => {
      clearInterval(t);
      document.removeEventListener("visibilitychange", onVisible);
    };
  }, [load]);

  const onDuty = collectors.filter((c) => c.on_duty);
  const picked = jobs.find((j) => j.job_id === selected) ?? null;

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 dark:text-white">Live map</h1>
          <p className="text-sm text-slate-500">
            Collectors share location from the start of a journey until the samples are handed over. Refreshes every 10 seconds
            {updated ? ` · updated ${updated.toLocaleTimeString("en-IN", { timeStyle: "medium" })}` : ""}.
          </p>
        </div>
        <button className={btnGhostCls} onClick={load} disabled={loading}>
          <RefreshCw className={`h-4 w-4 ${loading ? "animate-spin" : ""}`} /> Refresh
        </button>
      </div>

      <ErrorNote message={error} />

      <div className="grid gap-5 xl:grid-cols-[1fr_360px]">
        <div>
          <LiveMap jobs={jobs} collectors={collectors} focus={focus} />
          <p className="mt-2 flex flex-wrap gap-4 text-xs text-slate-500">
            <span className="inline-flex items-center gap-1">
              <span className="inline-block h-3 w-3 rounded-full bg-[#182A5C]" /> Collector
            </span>
            <span className="inline-flex items-center gap-1">
              <span className="inline-block h-3 w-3 rounded-full bg-[#D69A18]" /> Visit
            </span>
            <span className="inline-flex items-center gap-1">
              <span className="inline-block h-3 w-3 rounded-full bg-red-500" /> Delayed visit
            </span>
          </p>
        </div>

        <div className="space-y-5">
          {picked?.trip && (
            <Panel title={`${picked.visit_reference} · ${picked.collector_name ?? "Unassigned"}`} actions={<button className="text-xs font-semibold text-sky-700 hover:underline" onClick={() => setSelected(null)}>Close</button>}>
              <TripSummary trip={picked.trip} />
            </Panel>
          )}

          <Panel title={`Active jobs (${jobs.length})`}>
            {loading ? (
              <Loader2 className="mx-auto h-5 w-5 animate-spin text-slate-400" />
            ) : jobs.length === 0 ? (
              <p className="text-sm text-slate-500">No jobs in progress.</p>
            ) : (
              <ul className="divide-y divide-slate-100 text-sm dark:divide-gray-800">
                {jobs.map((j) => (
                  <li key={j.job_id} className={`py-2 ${selected === j.job_id ? "rounded-lg bg-sky-50 px-2 dark:bg-sky-950/30" : ""}`}>
                    <div className="flex items-center justify-between gap-2">
                      <button className="font-semibold hover:underline" onClick={() => setSelected(j.job_id)}>
                        {j.visit_reference}
                      </button>
                      <Pill tone={j.trip?.stale || j.is_delayed || j.trip?.late ? "red" : j.stage === "handover" ? "green" : jobTone(j.status)}>{stageLabel(j)}</Pill>
                    </div>
                    <div className="text-slate-600 dark:text-gray-300">
                      {j.slot_label} · {j.collector_name || "Unassigned"}
                    </div>
                    {j.trip?.stale ? (
                      <div className="mt-0.5 text-xs font-semibold text-red-700 dark:text-red-300">
                        Open since {j.trip.started_at ? when(j.trip.started_at) : "an earlier day"}: never closed in the app
                      </div>
                    ) : j.trip && j.trip.stage !== "not_started" && (
                      <div className="mt-0.5 text-xs">
                        <b className="tabular-nums">{km(j.trip.km_travelled)}</b> so far ·{" "}
                        <SpentVsExpected
                          spent={j.trip.spent_min}
                          expected={j.trip.expected_min}
                          compact
                          inProgress={j.trip.stage !== "done"}
                          late={j.trip.late}
                          delta={j.trip.delta_min}
                        />
                      </div>
                    )}
                    <div className="flex items-center justify-between text-xs text-slate-500">
                      <span>{j.location ? `Location ${ago(j.location.at)}` : j.last_seen_at ? `Last seen ${ago(j.last_seen_at)}` : "No location yet"}</span>
                      {j.destination.lat != null && j.destination.lng != null && (
                        <button
                          className="inline-flex items-center gap-1 font-semibold text-sky-700 hover:underline"
                          onClick={() => setFocus({ lat: j.destination.lat!, lng: j.destination.lng! })}
                        >
                          <MapPin className="h-3 w-3" /> Show
                        </button>
                      )}
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </Panel>

          <Panel title={`On duty (${onDuty.length})`}>
            {onDuty.length === 0 ? (
              <p className="text-sm text-slate-500">No collectors on duty.</p>
            ) : (
              <ul className="divide-y divide-slate-100 text-sm dark:divide-gray-800">
                {onDuty.map((c) => (
                  <li key={c.user_id} className="flex items-center justify-between gap-2 py-2">
                    <span className="min-w-0">
                      <span className="font-semibold">{c.display_name}</span>{" "}
                      <span className="text-xs text-slate-500">
                        {human(c.role)} · {c.zone} · {c.jobs_today} jobs today
                      </span>
                      {c.today && c.today.trips_done + c.today.trips_running > 0 && (
                        <span className="block text-xs">
                          <b className="tabular-nums">{km(c.today.km_travelled)}</b> today ·{" "}
                          <SpentVsExpected
                            spent={c.today.spent_min}
                            expected={c.today.expected_min}
                            compact
                            inProgress={c.today.trips_running > 0}
                            late={c.today.late_trips > 0}
                          />
                        </span>
                      )}
                    </span>
                    {c.last_location ? (
                      <button
                        className="text-xs font-semibold text-sky-700 hover:underline"
                        onClick={() => setFocus({ lat: c.last_location!.lat, lng: c.last_location!.lng })}
                      >
                        {ago(c.last_location.at)}
                      </button>
                    ) : (
                      <span className="text-xs text-slate-400">No location</span>
                    )}
                  </li>
                ))}
              </ul>
            )}
          </Panel>
        </div>
      </div>
    </div>
  );
}
