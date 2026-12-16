"use client";

import React, { useCallback, useEffect, useState } from "react";
import { AlertTriangle, CalendarClock, Loader2, RefreshCw, Search, UserCheck, Users, XCircle } from "lucide-react";
import { ApiError } from "@/lib/api";
import { collectApi, human, km, rupees, todayIso, when, type Alert, type QueueVisit, type VisitDetail, type WorkloadRow } from "@/lib/collectApi";
import { btnCls, btnGhostCls, Drawer, ErrorNote, errorText, inputCls, jobTone, Panel, Pill, SpentVsExpected, TripSummary } from "@/components/collect/ui";

export default function DispatchPage() {
  const [date, setDate] = useState(todayIso());
  const [jobStatus, setJobStatus] = useState("");
  const [q, setQ] = useState("");
  const [visits, setVisits] = useState<QueueVisit[]>([]);
  const [alerts, setAlerts] = useState<Alert[]>([]);
  const [workload, setWorkload] = useState<WorkloadRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [openId, setOpenId] = useState<string | null>(null);

  // Deep link from Home Collections: /collect/dispatch?visit=<id>&date=<yyyy-mm-dd>
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const visit = params.get("visit");
    const day = params.get("date");
    if (day && /^\d{4}-\d{2}-\d{2}$/.test(day)) setDate(day);
    if (visit) setOpenId(visit);
  }, []);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [v, a, w] = await Promise.all([
        collectApi.visits({ date, job_status: jobStatus || undefined, q: q || undefined, limit: 200 }),
        collectApi.alerts(),
        collectApi.workload(date),
      ]);
      setVisits(v.items);
      setAlerts(a);
      setWorkload(w.collectors);
    } catch (e) {
      setError(errorText(e));
    } finally {
      setLoading(false);
    }
  }, [date, jobStatus, q]);

  useEffect(() => {
    load();
    const t = setInterval(load, 30000);
    return () => clearInterval(t);
  }, [load]);

  const unassigned = visits.filter((v) => v.status === "confirmed" && v.job?.status === "unassigned").length;

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 dark:text-white">Dispatch</h1>
          <p className="text-sm text-slate-500">Home collection queue, collector allocation and exceptions.</p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <input type="date" value={date} onChange={(e) => setDate(e.target.value)} className={inputCls} aria-label="Slot date" />
          <select value={jobStatus} onChange={(e) => setJobStatus(e.target.value)} className={inputCls} aria-label="Job status">
            <option value="">All jobs</option>
            {["unassigned", "assigned", "acknowledged", "en_route", "arrived", "collected", "partially_collected", "unsuccessful"].map((s) => (
              <option key={s} value={s}>
                {human(s)}
              </option>
            ))}
          </select>
          <div className="relative">
            <Search className="pointer-events-none absolute left-2.5 top-2.5 h-4 w-4 text-slate-400" />
            <input
              value={q}
              onChange={(e) => setQ(e.target.value)}
              placeholder="Ref, patient, phone, PIN"
              className={`${inputCls} pl-8`}
              aria-label="Search"
            />
          </div>
          <button className={btnGhostCls} onClick={load} disabled={loading}>
            <RefreshCw className={`h-4 w-4 ${loading ? "animate-spin" : ""}`} /> Refresh
          </button>
          {/* Auto-assignment is switched off: every visit is assigned by hand from its drawer.
          <button className={btnCls} disabled={!unassigned || busy !== null} onClick={() => run("day", () => collectApi.autoAssignDay(date))}>
            <Bot className="h-4 w-4" /> Auto-assign {unassigned || ""}
          </button> */}
          {unassigned > 0 && <Pill tone="amber">{unassigned} to assign</Pill>}
        </div>
      </div>

      <ErrorNote message={error} />

      {alerts.length > 0 && (
        <Panel title={`Alerts (${alerts.length})`}>
          <ul className="divide-y divide-slate-100 dark:divide-gray-800">
            {alerts.slice(0, 12).map((a, i) => (
              <li key={i} className="flex items-center gap-3 py-2 text-sm">
                <AlertTriangle className={`h-4 w-4 ${a.severity === "high" ? "text-red-600" : "text-amber-600"}`} />
                <span className="font-semibold">{human(a.type)}</span>
                <span className="text-slate-600 dark:text-gray-300">
                  {[a.reference, a.patient_name, a.slot_label, a.barcode, a.minutes ? `${a.minutes} min` : null, a.distance_m != null ? `${a.distance_m} m from pin` : null, a.note]
                    .filter(Boolean)
                    .join(" · ")}
                </span>
                {a.visit_id && (
                  <button className="ml-auto text-xs font-semibold text-sky-700 hover:underline" onClick={() => setOpenId(a.visit_id!)}>
                    Open
                  </button>
                )}
              </li>
            ))}
          </ul>
        </Panel>
      )}

      <WorkloadPanel rows={workload} date={date} />

      <Panel title={`Visits on ${date} (${visits.length})`}>
        {loading && visits.length === 0 ? (
          <div className="flex justify-center py-10">
            <Loader2 className="h-6 w-6 animate-spin text-slate-400" />
          </div>
        ) : visits.length === 0 ? (
          <p className="py-8 text-center text-sm text-slate-500">No home visits for this date.</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="text-xs uppercase text-slate-500">
                <tr>
                  <th className="py-2 pr-3">Slot</th>
                  <th className="py-2 pr-3">Visit</th>
                  <th className="py-2 pr-3">Area</th>
                  <th className="py-2 pr-3">Tests</th>
                  <th className="py-2 pr-3">Job</th>
                  <th className="py-2 pr-3">Collector</th>
                  <th className="py-2" />
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-gray-800">
                {visits.map((v) => (
                  <tr key={v.id} className="align-top">
                    <td className="py-3 pr-3 whitespace-nowrap font-medium">{v.slot_label}</td>
                    <td className="py-3 pr-3">
                      <button className="font-semibold text-sky-700 hover:underline" onClick={() => setOpenId(v.id)}>
                        {v.reference}
                      </button>
                      <div>{v.patient_name}</div>
                      {v.referral_lab_name && (
                        <div className="mt-0.5">
                          <Pill tone="blue">Referral pickup · {v.referral_lab_name}</Pill>
                        </div>
                      )}
                      <div className="text-xs text-slate-500">
                        {v.payment_mode === "pay_on_visit"
                          ? `Pay at visit ${rupees(v.total_paise)}`
                          : v.payment_mode === "lab_billed"
                            ? "Billed to the lab"
                            : human(v.status)}
                      </div>
                    </td>
                    <td className="py-3 pr-3">
                      {v.locality} · {v.pincode}
                      <div className="text-xs text-slate-500">
                        {v.zone}
                        {v.lat == null && " · no map pin"}
                      </div>
                    </td>
                    <td className="py-3 pr-3 max-w-56 text-xs">{v.tests.join(", ")}</td>
                    <td className="py-3 pr-3">
                      {v.job ? (
                        <div className="space-y-1">
                          <Pill tone={jobTone(v.job.status)}>{human(v.job.status)}</Pill>
                          {v.job.kind === "recollection" && <Pill tone="red">Recollection</Pill>}
                          {v.job.is_delayed && <Pill tone="amber">Delayed</Pill>}
                        </div>
                      ) : (
                        <Pill>{human(v.status)}</Pill>
                      )}
                    </td>
                    <td className="py-3 pr-3">{v.job?.collector_name || "—"}</td>
                    <td className="py-3 whitespace-nowrap">
                      {v.status === "confirmed" && v.job?.status === "unassigned" && (
                        <button className={btnCls} onClick={() => setOpenId(v.id)}>
                          <UserCheck className="h-4 w-4" /> Assign
                        </button>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Panel>

      <VisitDrawer id={openId} onClose={() => setOpenId(null)} onChanged={load} />
    </div>
  );
}

/** Jobs per collector for the day, side by side, to keep assignments balanced. */
function WorkloadPanel({ rows, date }: { rows: WorkloadRow[]; date: string }) {
  if (rows.length === 0) return null;
  const most = Math.max(1, ...rows.map((r) => Math.max(r.assigned, r.max_daily_jobs)));
  return (
    <Panel title={`Collectors on ${date}`} actions={<Users className="h-4 w-4 text-slate-400" aria-hidden />}>
      <div className="overflow-x-auto">
        <table className="w-full text-left text-sm">
          <thead className="text-xs text-slate-500">
            <tr>
              <th className="py-2 pr-3 font-semibold">Collector</th>
              <th className="py-2 pr-3 font-semibold">Jobs assigned</th>
              <th className="py-2 pr-3 font-semibold">To do · on the road · collected · failed</th>
              <th className="py-2 pr-3 font-semibold">Distance</th>
              <th className="py-2 font-semibold">Time on trips</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100 dark:divide-gray-800">
            {rows.map((r) => (
              <tr key={r.user_id}>
                <td className="py-2 pr-3">
                  <div className="font-semibold text-slate-900 dark:text-white">{r.display_name}</div>
                  <div className="text-xs text-slate-500">
                    {r.employee_code} · {r.zone}
                    {r.on_duty ? "" : " · off duty"}
                  </div>
                </td>
                <td className="py-2 pr-3">
                  <div className="flex items-center gap-2">
                    <div className="h-2 w-28 overflow-hidden rounded-full bg-slate-100 dark:bg-gray-800" aria-hidden>
                      <div
                        className={`h-full rounded-full ${r.assigned >= r.max_daily_jobs ? "bg-red-500" : r.assigned >= r.max_daily_jobs * 0.75 ? "bg-amber-500" : "bg-sky-500"}`}
                        style={{ width: `${Math.min(100, (r.assigned / most) * 100)}%` }}
                      />
                    </div>
                    <span className="font-semibold tabular-nums">
                      {r.assigned}
                      <span className="font-normal text-slate-500"> / {r.max_daily_jobs}</span>
                    </span>
                  </div>
                  {Object.keys(r.slots).length > 0 && (
                    <div className="mt-0.5 text-xs text-slate-500">
                      {Object.entries(r.slots)
                        .map(([slot, n]) => `${slot}: ${n}`)
                        .join(", ")}
                    </div>
                  )}
                </td>
                <td className="py-2 pr-3 tabular-nums">
                  {r.to_do} · {r.active} · {r.collected} · <span className={r.unsuccessful ? "font-semibold text-red-600" : ""}>{r.unsuccessful}</span>
                </td>
                <td className="py-2 pr-3 tabular-nums">{r.trips.km_travelled > 0 ? km(r.trips.km_travelled) : "—"}</td>
                <td className="py-2 text-xs">
                  {r.trips.trips_done + r.trips.trips_running > 0 ? (
                    <SpentVsExpected
                      spent={r.trips.spent_min}
                      expected={r.trips.expected_min}
                      compact
                      inProgress={r.trips.trips_running > 0}
                      late={r.trips.late_trips > 0}
                    />
                  ) : (
                    <span className="text-slate-500">No trips yet</span>
                  )}
                  {r.trips.late_trips > 0 && <div className="text-red-600">{r.trips.late_trips} late</div>}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </Panel>
  );
}

function VisitDrawer({
  id,
  onClose,
  onChanged,
}: {
  id: string | null;
  onClose: () => void;
  onChanged: () => void;
}) {
  const [visit, setVisit] = useState<VisitDetail | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [collectorId, setCollectorId] = useState("");
  const [reason, setReason] = useState("");
  const [newDate, setNewDate] = useState("");
  const [slots, setSlots] = useState<{ label: string; available: boolean }[]>([]);
  const [newSlot, setNewSlot] = useState("");
  // Why the chosen collector shouldn't take this visit (double booking, off
  // roster, wrong zone, day limit, missing skill). Overriding needs a reason.
  const [conflict, setConflict] = useState<string[] | null>(null);

  const load = useCallback(async () => {
    if (!id) return;
    setError(null);
    try {
      setVisit(await collectApi.visit(id));
    } catch (e) {
      setError(errorText(e));
    }
  }, [id]);

  useEffect(() => {
    setVisit(null);
    setConflict(null);
    setCollectorId("");
    setNewDate("");
    setNewSlot("");
    load();
    // Keep the trip, job status and collector loads current while it's open.
    const t = setInterval(() => {
      if (document.visibilityState === "visible") load();
    }, 20000);
    return () => clearInterval(t);
  }, [load]);

  useEffect(() => {
    if (!newDate || !visit) return;
    collectApi
      .slots(newDate, visit.address.pincode)
      .then((r) => setSlots(r.slots))
      .catch(() => setSlots([]));
  }, [newDate, visit]);

  const act = async (fn: () => Promise<unknown>) => {
    setBusy(true);
    setError(null);
    try {
      await fn();
      await load();
      onChanged();
    } catch (e) {
      setError(errorText(e));
    } finally {
      setBusy(false);
    }
  };

  const assign = async () => {
    if (!visit) return;
    setBusy(true);
    setError(null);
    setConflict(null);
    try {
      await collectApi.assign(visit.id, collectorId, reason);
      await load();
      onChanged();
    } catch (e) {
      const problems = e instanceof ApiError && e.status === 409 ? (e.detail as { problems?: string[] } | null)?.problems : null;
      if (problems?.length) setConflict(problems);
      else setError(errorText(e));
    } finally {
      setBusy(false);
    }
  };

  const open = visit?.job && ["unassigned", "assigned", "acknowledged", "en_route", "arrived"].includes(visit.job.status);

  return (
    <Drawer open={!!id} title={visit ? `${visit.reference} · ${visit.patient.name}` : "Visit"} onClose={onClose}>
      <ErrorNote message={error} />
      {!visit ? (
        <Loader2 className="mx-auto mt-10 h-6 w-6 animate-spin text-slate-400" />
      ) : (
        <div className="space-y-5 text-sm">
          {visit.referral && (
            <div className="rounded-lg bg-sky-50 px-3 py-2 text-sky-900 dark:bg-sky-950/40 dark:text-sky-200">
              <b>Referred by {visit.referral.lab_name}</b>
              {visit.referral.mode === "pickup" ? " · pick up the labelled tubes at the lab" : " · the lab sends the samples itself"}
              {visit.referral.contact_name || visit.referral.lab_phone ? (
                <div className="text-xs">
                  Lab contact: {[visit.referral.contact_name, visit.referral.lab_phone].filter(Boolean).join(" · ")}
                  {visit.referral.lab_patient_ref ? ` · lab patient ID ${visit.referral.lab_patient_ref}` : ""}
                </div>
              ) : null}
            </div>
          )}
          <div className="grid grid-cols-2 gap-3">
            <Info label="Stage" value={human(visit.stage)} />
            <Info label="Slot" value={`${visit.slot_date} · ${visit.slot_label}`} />
            <Info label="Patient" value={`${visit.patient.name} · ${visit.patient.date_of_birth ?? "—"} · ${visit.patient.phone}`} />
            <Info label="Payment" value={`${human(visit.payment_status)} · ${rupees(visit.total_paise)}`} />
            <Info label="Address" value={visit.address.line} wide />
            {visit.address.instructions && <Info label="Directions" value={visit.address.instructions} wide />}
            <Info label="Collector" value={visit.collector ? `${visit.collector.name} (${visit.collector.employee_code})` : "Not assigned"} />
            <Info label="Job" value={visit.job ? `${visit.job.reference} · ${human(visit.job.status)}` : "—"} />
            {visit.job?.arrival_distance_m != null && (
              <Info
                label="Arrival"
                value={`${visit.job.arrival_distance_m} m from the map pin${visit.job.arrival_note ? ` · “${visit.job.arrival_note}”` : ""}`}
                wide
              />
            )}
          </div>

          {visit.trip && visit.trip.stage !== "not_started" && <TripSummary trip={visit.trip} />}

          {open && (
            <div className="space-y-2 rounded-lg border border-slate-200 p-3 dark:border-gray-800">
              <h3 className="font-semibold">Assign collector</h3>
              <p className="text-xs text-slate-500">
                Choose who goes. Jobs are for {visit.slot_date}; collectors without problems are listed first, least busy first.
              </p>
              <ul className="max-h-72 divide-y divide-slate-100 overflow-y-auto rounded-lg border border-slate-200 dark:divide-gray-800 dark:border-gray-800" role="radiogroup" aria-label="Collector">
                {visit.candidates.map((c) => (
                  <li key={c.user_id}>
                    <label className={`flex cursor-pointer items-start gap-3 px-3 py-2 ${collectorId === c.user_id ? "bg-sky-50 dark:bg-sky-950/40" : "hover:bg-slate-50 dark:hover:bg-gray-800/60"}`}>
                      <input
                        type="radio"
                        name="collector"
                        className="mt-1"
                        checked={collectorId === c.user_id}
                        onChange={() => {
                          setCollectorId(c.user_id);
                          setConflict(null);
                        }}
                      />
                      <span className="min-w-0 flex-1">
                        <span className="flex flex-wrap items-center gap-2">
                          <span className="font-semibold text-slate-900 dark:text-white">{c.display_name}</span>
                          <span className="text-xs text-slate-500">
                            {c.employee_code} · {c.zone}
                          </span>
                          {c.is_current && <Pill tone="blue">Assigned now</Pill>}
                          {!c.on_duty && <Pill>Off duty</Pill>}
                        </span>
                        <span className="mt-0.5 block text-xs text-slate-600 dark:text-gray-300">
                          <b className="tabular-nums">{c.jobs_that_day}</b> of {c.max_daily_jobs} jobs that day · {c.jobs_in_slot} in this slot
                          {c.distance_m != null ? ` · ${(c.distance_m / 1000).toFixed(1)} km away` : ""}
                        </span>
                        {c.problems.length > 0 && <span className="mt-0.5 block text-xs text-amber-700 dark:text-amber-300">{c.problems.join("; ")}</span>}
                      </span>
                    </label>
                  </li>
                ))}
                {visit.candidates.length === 0 && <li className="px-3 py-4 text-center text-xs text-slate-500">No active collectors. Add one on Field Team &amp; Areas.</li>}
              </ul>
              <div className="flex flex-wrap gap-2">
                <input className={inputCls} placeholder="Reason (if reassigning)" value={reason} onChange={(e) => setReason(e.target.value)} />
                <button className={btnCls} disabled={!collectorId || busy} onClick={assign}>
                  <UserCheck className="h-4 w-4" /> Assign
                </button>
                {visit.collector && (
                  <button className={btnGhostCls} disabled={busy} onClick={() => act(() => collectApi.unassign(visit.id, reason))}>
                    Unassign
                  </button>
                )}
              </div>
              {conflict && (
                <div className="space-y-2 rounded-lg border border-amber-300 bg-amber-50 p-3 text-amber-900 dark:border-amber-700 dark:bg-amber-950/40 dark:text-amber-100" role="alert">
                  <p className="font-semibold">This collector shouldn&apos;t take this visit:</p>
                  <ul className="list-disc pl-5">
                    {conflict.map((c) => (
                      <li key={c}>{c}</li>
                    ))}
                  </ul>
                  <p className="text-xs">Choose someone else, or write a reason above and assign anyway. The reason is kept in the visit history.</p>
                  <button
                    className={btnCls}
                    disabled={busy || !reason.trim()}
                    onClick={() =>
                      act(async () => {
                        await collectApi.assign(visit.id, collectorId, reason, true);
                        setConflict(null);
                      })
                    }
                  >
                    Assign anyway
                  </button>
                </div>
              )}
            </div>
          )}

          {visit.status !== "cancelled" && (
            <div className="space-y-2 rounded-lg border border-slate-200 p-3 dark:border-gray-800">
              <h3 className="font-semibold">Reschedule / cancel</h3>
              <div className="flex flex-wrap gap-2">
                <input type="date" className={inputCls} value={newDate} onChange={(e) => setNewDate(e.target.value)} aria-label="New date" />
                <select className={inputCls} value={newSlot} onChange={(e) => setNewSlot(e.target.value)} aria-label="New slot">
                  <option value="">Slot…</option>
                  {slots.map((s) => (
                    <option key={s.label} value={s.label} disabled={!s.available}>
                      {s.label}
                      {s.available ? "" : " (unavailable)"}
                    </option>
                  ))}
                </select>
                <button className={btnGhostCls} disabled={!newDate || !newSlot || busy} onClick={() => act(() => collectApi.reschedule(visit.id, newDate, newSlot))}>
                  <CalendarClock className="h-4 w-4" /> Reschedule
                </button>
                <button
                  className={btnGhostCls}
                  disabled={busy}
                  onClick={() => {
                    const why = window.prompt("Reason for cancelling this visit?");
                    if (why) act(() => collectApi.cancel(visit.id, why));
                  }}
                >
                  <XCircle className="h-4 w-4" /> Cancel visit
                </button>
                {!open && visit.job && ["unsuccessful", "partially_collected"].includes(visit.job.status) && (
                  <button
                    className={btnGhostCls}
                    disabled={busy}
                    onClick={() => {
                      const why = window.prompt("Reason for recollection?");
                      if (why) act(() => collectApi.recollect(visit.id, why));
                    }}
                  >
                    Open recollection
                  </button>
                )}
              </div>
            </div>
          )}

          <div>
            <h3 className="mb-1 font-semibold">Tests</h3>
            <ul className="space-y-1">
              {visit.tests.map((t) => (
                <li key={t.booking_id} className="flex justify-between">
                  <span>{t.name}</span>
                  <span className="text-slate-500">
                    {human(t.lab_status)} · {human(t.payment_status)}
                  </span>
                </li>
              ))}
            </ul>
          </div>

          {visit.specimens.length > 0 && (
            <div>
              <h3 className="mb-1 font-semibold">Specimens</h3>
              <ul className="space-y-1">
                {visit.specimens.map((s, i) => (
                  <li key={i} className="flex justify-between">
                    <span>
                      {s.barcode} · {s.container_type}
                    </span>
                    <span className="text-slate-500">
                      {human(s.status)}
                      {s.decision_reason ? ` (${human(s.decision_reason)})` : ""}
                    </span>
                  </li>
                ))}
              </ul>
            </div>
          )}

          {visit.visit_payments.length > 0 && (
            <div>
              <h3 className="mb-1 font-semibold">Paid at visit</h3>
              {visit.visit_payments.map((p) => (
                <div key={p.id} className="flex items-center justify-between">
                  <span>
                    {rupees(p.amount_paise)} · {p.mode.toUpperCase()} {p.reference ? `· ${p.reference}` : ""} · {when(p.at)}
                  </span>
                  {p.reconciled_at ? (
                    <Pill tone="green">Reconciled</Pill>
                  ) : (
                    <button className={btnGhostCls} disabled={busy} onClick={() => act(() => collectApi.reconcile([p.id]))}>
                      Mark reconciled
                    </button>
                  )}
                </div>
              ))}
            </div>
          )}

          <div>
            <h3 className="mb-1 font-semibold">History</h3>
            <ol className="space-y-1 border-l border-slate-200 pl-4 dark:border-gray-800">
              {visit.timeline.map((e, i) => (
                <li key={i}>
                  <span className="font-medium">{human(e.event)}</span>{" "}
                  <span className="text-slate-500">
                    {when(e.at)}
                    {e.details && Object.keys(e.details).length > 0
                      ? ` · ${Object.entries(e.details)
                          .filter(([, v]) => v !== null && v !== undefined && v !== "" && typeof v !== "object")
                          .map(([k, v]) => `${human(k)}: ${String(v)}`)
                          .join(", ")}`
                      : ""}
                  </span>
                </li>
              ))}
            </ol>
          </div>
        </div>
      )}
    </Drawer>
  );
}

function Info({ label, value, wide }: { label: string; value: string; wide?: boolean }) {
  return (
    <div className={wide ? "col-span-2" : ""}>
      <div className="text-xs font-semibold uppercase text-slate-500">{label}</div>
      <div className="text-slate-900 dark:text-white">{value}</div>
    </div>
  );
}
