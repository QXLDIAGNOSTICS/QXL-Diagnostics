"use client";

import React, { useCallback, useEffect, useRef, useState } from "react";
import { CheckCircle2, Loader2, PackageCheck, PauseCircle, Plus, ScanBarcode, Trash2, XCircle } from "lucide-react";
import { collectApi, human, when, type Dropoff, type ManifestView, type SpecimenView } from "@/lib/collectApi";
import { btnCls, btnGhostCls, ErrorNote, errorText, inputCls, Panel, Pill } from "@/components/collect/ui";

const specimenTone = (s: string) =>
  s === "accepted" ? "green" : s === "rejected" || s === "missing" || s === "damaged" ? "red" : s === "on_hold" ? "amber" : "blue";

export default function LabReceivingPage() {
  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-2xl font-bold text-slate-900 dark:text-white">Lab receiving</h1>
        <p className="text-sm text-slate-500">
          Scan each tube to check it in, confirm the patient on the label, then accept, reject or hold it. Rejecting a
          specimen opens a recollection for dispatch automatically. Tubes a referral lab sends in itself are registered
          under Referral drop-offs.
        </p>
      </div>
      <SpecimenDesk />
      <Manifests />
      <Dropoffs />
    </div>
  );
}

function SpecimenDesk() {
  const [code, setCode] = useState("");
  const [specimen, setSpecimen] = useState<SpecimenView | null>(null);
  const [reasons, setReasons] = useState<string[]>([]);
  const [reason, setReason] = useState("");
  const [notes, setNotes] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [note, setNote] = useState<string | null>(null);
  const input = useRef<HTMLInputElement>(null);

  useEffect(() => {
    collectApi.rejectionReasons().then(setReasons).catch(() => setReasons([]));
    input.current?.focus();
  }, []);

  const lookup = async (barcode: string) => {
    const value = barcode.trim().toUpperCase();
    if (!value) return;
    setBusy(true);
    setError(null);
    setNote(null);
    setReason("");
    setNotes("");
    try {
      setSpecimen(await collectApi.specimen(value));
    } catch (e) {
      setSpecimen(null);
      setError(errorText(e));
    } finally {
      setBusy(false);
      setCode("");
      input.current?.focus();
    }
  };

  const act = async (fn: () => Promise<string | void>) => {
    if (!specimen) return;
    setBusy(true);
    setError(null);
    try {
      const msg = await fn();
      setSpecimen(await collectApi.specimen(specimen.barcode));
      setNote(msg || null);
    } catch (e) {
      setError(errorText(e));
    } finally {
      setBusy(false);
      input.current?.focus();
    }
  };

  const decide = (decision: "accept" | "reject" | "hold") =>
    act(async () => {
      const r = await collectApi.decide(specimen!.barcode, decision, reason || undefined, notes || undefined);
      if (r.recollection_opened && specimen?.referral?.mode === "dropoff")
        return `Specimen rejected — ${specimen.referral.lab_name ?? "the referring lab"} was asked to send a fresh sample.`;
      return r.recollection_opened ? "Specimen rejected — a recollection job was opened for dispatch." : `Specimen ${human(r.status).toLowerCase()}.`;
    });

  const canReceive = specimen && ["collected", "handed_over", "in_transit"].includes(specimen.status);
  const canDecide = specimen && ["received", "on_hold"].includes(specimen.status);

  return (
    <Panel title="Scan a specimen">
      <form
        className="flex flex-wrap gap-2"
        onSubmit={(e) => {
          e.preventDefault();
          lookup(code);
        }}
      >
        <div className="relative">
          <ScanBarcode className="pointer-events-none absolute left-2.5 top-2.5 h-4 w-4 text-slate-400" />
          <input
            ref={input}
            className={`${inputCls} w-72 pl-8 font-mono`}
            placeholder="Scan or type the barcode"
            value={code}
            onChange={(e) => setCode(e.target.value)}
            aria-label="Specimen barcode"
            autoComplete="off"
          />
        </div>
        <button className={btnCls} disabled={busy || !code.trim()}>
          {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : "Look up"}
        </button>
      </form>

      <div className="mt-3 space-y-3">
        <ErrorNote message={error} />
        {note && <p className="rounded-lg bg-emerald-50 px-3 py-2 text-sm text-emerald-800 dark:bg-emerald-950/40 dark:text-emerald-300">{note}</p>}
      </div>

      {specimen && (
        <div className="mt-4 grid gap-5 lg:grid-cols-2">
          <div className="space-y-3 text-sm">
            <div className="flex items-center gap-3">
              <span className="font-mono text-lg font-bold">{specimen.barcode}</span>
              <Pill tone={specimenTone(specimen.status)}>{human(specimen.status)}</Pill>
            </div>
            <div className="rounded-lg border border-slate-200 p-3 dark:border-gray-800">
              <div className="text-xs font-semibold uppercase text-slate-500">Patient — check against the tube label</div>
              <div className="text-base font-semibold">{specimen.visit.patient_name}</div>
              <div className="text-slate-600 dark:text-gray-300">
                DOB {specimen.visit.patient_dob ?? "—"} · {human(specimen.visit.patient_gender) || "—"} · Visit {specimen.visit.reference}
              </div>
              {specimen.referral && (
                <div className="mt-1">
                  <Pill tone="blue">
                    Referral · {specimen.referral.lab_name}
                    {specimen.referral.lab_patient_ref ? ` · lab ID ${specimen.referral.lab_patient_ref}` : ""}
                  </Pill>
                </div>
              )}
            </div>
            <div>
              <span className="font-semibold">{specimen.container_type}</span>
              {specimen.sample_type ? ` · ${specimen.sample_type}` : ""}
              {specimen.volume_ml ? ` · ${specimen.volume_ml} ml` : ""} · collected {when(specimen.collected_at)}
              {specimen.observations && <div className="text-slate-600 dark:text-gray-300">Collector note: {specimen.observations}</div>}
            </div>
            {specimen.manifest && (
              <div className="text-slate-600 dark:text-gray-300">
                Manifest {specimen.manifest.reference} ({human(specimen.manifest.status)})
                {specimen.manifest.seal_intact === false && <Pill tone="red">Seal broken</Pill>}
                {specimen.manifest.temperature_note ? ` · ${specimen.manifest.temperature_note}` : ""}
              </div>
            )}
            <div>
              <div className="mb-1 font-semibold">Tests on this tube</div>
              <ul className="space-y-0.5">
                {specimen.tests.map((t) => (
                  <li key={t.booking_id} className="flex justify-between">
                    <span>{t.name}</span>
                    <span className="text-slate-500">{human(t.lab_status)}</span>
                  </li>
                ))}
              </ul>
            </div>
            {specimen.decision_reason && (
              <p>
                Decision: {human(specimen.decision_reason)}
                {specimen.decision_notes ? ` — ${specimen.decision_notes}` : ""}
              </p>
            )}
          </div>

          <div className="space-y-3">
            {canReceive && (
              <button className={btnCls} disabled={busy} onClick={() => act(async () => { await collectApi.receiveSpecimen(specimen.barcode); return "Received at lab."; })}>
                <PackageCheck className="h-4 w-4" /> Receive at lab
              </button>
            )}
            {canDecide && (
              <div className="space-y-2 rounded-lg border border-slate-200 p-3 dark:border-gray-800">
                <div className="font-semibold">Quality check</div>
                <div className="flex flex-wrap gap-2">
                  <select className={inputCls} value={reason} onChange={(e) => setReason(e.target.value)} aria-label="Reason">
                    <option value="">Reason (for reject / hold)…</option>
                    {reasons.map((r) => (
                      <option key={r} value={r}>
                        {human(r)}
                      </option>
                    ))}
                  </select>
                  <input className={`${inputCls} flex-1`} placeholder="Notes" value={notes} onChange={(e) => setNotes(e.target.value)} />
                </div>
                <div className="flex flex-wrap gap-2">
                  <button className={btnCls} disabled={busy} onClick={() => decide("accept")}>
                    <CheckCircle2 className="h-4 w-4" /> Accept
                  </button>
                  <button className={btnGhostCls} disabled={busy || !reason} onClick={() => decide("hold")}>
                    <PauseCircle className="h-4 w-4" /> Hold
                  </button>
                  <button
                    className={btnGhostCls}
                    disabled={busy || !reason}
                    onClick={() => {
                      if (window.confirm(`Reject ${specimen.barcode} (${human(reason)})? The patient will be asked for a new sample.`)) decide("reject");
                    }}
                  >
                    <XCircle className="h-4 w-4" /> Reject
                  </button>
                </div>
              </div>
            )}
            <div>
              <div className="mb-1 text-sm font-semibold">Chain of custody</div>
              <ol className="space-y-1 border-l border-slate-200 pl-4 text-sm dark:border-gray-800">
                {specimen.history.map((h, i) => (
                  <li key={i}>
                    <span className="font-medium">{human(h.event)}</span>{" "}
                    <span className="text-slate-500">
                      {when(h.at)}
                      {h.actor_role ? ` · ${human(h.actor_role)}` : ""}
                      {h.to ? ` → ${human(h.to)}` : ""}
                    </span>
                  </li>
                ))}
              </ol>
            </div>
          </div>
        </div>
      )}
    </Panel>
  );
}

function Manifests() {
  const [items, setItems] = useState<ManifestView[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [open, setOpen] = useState<ManifestView | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      setItems(await collectApi.labManifests("in_transit"));
      setError(null);
    } catch (e) {
      setError(errorText(e));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
    const t = setInterval(load, 60000);
    return () => clearInterval(t);
  }, [load]);

  return (
    <Panel title={`Incoming manifests (${items.length})`}>
      <ErrorNote message={error} />
      {loading && items.length === 0 ? (
        <Loader2 className="mx-auto h-5 w-5 animate-spin text-slate-400" />
      ) : items.length === 0 ? (
        <p className="text-sm text-slate-500">Nothing in transit to the lab.</p>
      ) : (
        <ul className="divide-y divide-slate-100 text-sm dark:divide-gray-800">
          {items.map((m) => (
            <li key={m.id} className="flex flex-wrap items-center justify-between gap-2 py-2">
              <span>
                <span className="font-semibold">{m.reference}</span> · {m.specimens.length} specimens ·{" "}
                {m.custodian ? `${m.custodian.name} (${m.custodian.employee_code})` : "—"} · {m.destination?.name ?? "—"} · dispatched{" "}
                {when(m.dispatched_at)}
                {m.container_ref ? ` · box ${m.container_ref}` : ""}
              </span>
              <button className={btnGhostCls} onClick={() => setOpen(m)}>
                Check in
              </button>
            </li>
          ))}
        </ul>
      )}
      {open && (
        <ManifestCheckIn
          key={open.id}
          manifest={open}
          onDone={() => {
            setOpen(null);
            load();
          }}
          onCancel={() => setOpen(null)}
        />
      )}
    </Panel>
  );
}

function ManifestCheckIn({ manifest, onDone, onCancel }: { manifest: ManifestView; onDone: () => void; onCancel: () => void }) {
  const [scanned, setScanned] = useState<string[]>([]);
  const [code, setCode] = useState("");
  const [seal, setSeal] = useState<"yes" | "no" | "">("");
  const [temp, setTemp] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<{ received: number; missing: string[]; unexpected: string[] } | null>(null);
  const expected = new Set(manifest.specimens.map((s) => s.barcode));

  const add = () => {
    const v = code.trim().toUpperCase();
    if (v && !scanned.includes(v)) setScanned([...scanned, v]);
    setCode("");
  };

  const submit = async () => {
    const missing = [...expected].filter((b) => !scanned.includes(b));
    if (missing.length && !window.confirm(`${missing.length} specimen(s) not scanned will be marked missing. Continue?`)) return;
    setBusy(true);
    setError(null);
    try {
      setResult(await collectApi.receiveManifest(manifest.id, scanned, seal === "" ? null : seal === "yes", temp.trim() || null));
    } catch (e) {
      setError(errorText(e));
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="mt-4 space-y-3 rounded-lg border border-slate-200 p-4 text-sm dark:border-gray-800">
      <h3 className="font-semibold">Check in {manifest.reference}</h3>
      <ErrorNote message={error} />
      {result ? (
        <div className="space-y-2">
          <p>
            Received {result.received} specimen(s).
            {result.missing.length > 0 && <span className="text-red-700"> Missing: {result.missing.join(", ")}.</span>}
            {result.unexpected.length > 0 && <span className="text-amber-700"> Not on this manifest: {result.unexpected.join(", ")}.</span>}
          </p>
          <p className="text-slate-500">Now accept or reject each tube from the scan box above.</p>
          <button className={btnCls} onClick={onDone}>
            Done
          </button>
        </div>
      ) : (
        <>
          <form
            className="flex gap-2"
            onSubmit={(e) => {
              e.preventDefault();
              add();
            }}
          >
            <input
              autoFocus
              className={`${inputCls} w-72 font-mono`}
              placeholder="Scan each tube"
              value={code}
              onChange={(e) => setCode(e.target.value)}
              aria-label="Scan tube"
              autoComplete="off"
            />
            <button className={btnGhostCls}>Add</button>
          </form>
          <ul className="grid gap-1 sm:grid-cols-2">
            {manifest.specimens.map((s) => (
              <li key={s.barcode} className="flex items-center gap-2">
                {scanned.includes(s.barcode) ? (
                  <CheckCircle2 className="h-4 w-4 text-emerald-600" />
                ) : (
                  <span className="inline-block h-4 w-4 rounded-full border border-slate-300" />
                )}
                <span className="font-mono">{s.barcode}</span> <span className="text-slate-500">{s.container_type}</span>
              </li>
            ))}
            {scanned
              .filter((b) => !expected.has(b))
              .map((b) => (
                <li key={b} className="flex items-center gap-2 text-amber-700">
                  <XCircle className="h-4 w-4" /> <span className="font-mono">{b}</span> not on manifest
                </li>
              ))}
          </ul>
          <div className="flex flex-wrap gap-3">
            <select className={inputCls} value={seal} onChange={(e) => setSeal(e.target.value as "yes" | "no" | "")} aria-label="Seal">
              <option value="">Seal — not checked</option>
              <option value="yes">Seal intact</option>
              <option value="no">Seal broken / tampered</option>
            </select>
            <input className={`${inputCls} flex-1`} placeholder="Temperature / condition note" value={temp} onChange={(e) => setTemp(e.target.value)} />
          </div>
          <div className="flex gap-2">
            <button className={btnCls} onClick={submit} disabled={busy || scanned.length === 0}>
              {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : <PackageCheck className="h-4 w-4" />} Receive {scanned.filter((b) => expected.has(b)).length}/
              {expected.size}
            </button>
            <button className={btnGhostCls} onClick={onCancel}>
              Cancel
            </button>
          </div>
        </>
      )}
    </div>
  );
}

const CONTAINERS = ["EDTA", "SST", "Plain", "Fluoride", "Citrate", "Heparin", "Urine container", "Stool container", "Swab"];

type TubeDraft = { barcode: string; container_type: string; booking_ids: string[] };

const blankTube = (bookingIds: string[] = []): TubeDraft => ({ barcode: "", container_type: "", booking_ids: bookingIds });

function Dropoffs() {
  const [items, setItems] = useState<Dropoff[]>([]);
  const [q, setQ] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [open, setOpen] = useState<string | null>(null);
  const [note, setNote] = useState<string | null>(null);

  const load = useCallback(async (term?: string) => {
    setLoading(true);
    try {
      setItems(await collectApi.dropoffs(term));
      setError(null);
    } catch (e) {
      setError(errorText(e));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  return (
    <Panel title={`Referral drop-offs awaiting samples (${items.length})`}>
      <p className="mb-3 text-xs text-slate-500">
        Orders a partner lab sent with &ldquo;We&rsquo;ll send the samples&rdquo;. When their tubes arrive, check the
        patient on each label, scan it here and tick the tests in it. Registered tubes are received at once; accept or
        reject them above as usual.
      </p>
      <form
        className="mb-3 flex max-w-md gap-2"
        onSubmit={(e) => {
          e.preventDefault();
          load(q || undefined);
        }}
      >
        <input
          className={`${inputCls} flex-1`}
          placeholder="Reference, patient or lab patient ID"
          value={q}
          onChange={(e) => setQ(e.target.value)}
          aria-label="Search drop-offs"
        />
        <button className={btnGhostCls} type="submit">
          Search
        </button>
      </form>
      <ErrorNote message={error} />
      {note && <p className="mb-2 rounded-lg bg-emerald-50 px-3 py-2 text-sm text-emerald-800 dark:bg-emerald-950/40 dark:text-emerald-300">{note}</p>}
      {loading && items.length === 0 ? (
        <Loader2 className="mx-auto h-5 w-5 animate-spin text-slate-400" />
      ) : items.length === 0 ? (
        <p className="text-sm text-slate-500">{q ? "No drop-offs match that search." : "No referral samples expected."}</p>
      ) : (
        <ul className="divide-y divide-slate-100 text-sm dark:divide-gray-800">
          {items.map((d) => {
            const covered = new Set(d.tubes.flatMap((t) => t.booking_ids));
            const waiting = d.bookings.filter((b) => !covered.has(b.booking_id));
            return (
              <li key={d.id} className="py-3">
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div className="min-w-0">
                    <div className="font-semibold text-slate-900 dark:text-white">
                      {d.patient_name}
                      <span className="font-normal text-slate-500">
                        {" "}
                        · {d.patient_dob ?? "DOB —"} · {human(d.patient_gender) || "—"}
                        {d.lab_patient_ref ? ` · lab ID ${d.lab_patient_ref}` : ""}
                      </span>
                    </div>
                    <div className="text-xs text-slate-500">
                      {d.reference} · from <b>{d.lab_name}</b> · expected by {d.slot_date}
                    </div>
                    <div className="mt-1 flex flex-wrap gap-1">
                      {d.bookings.map((b) => (
                        <Pill key={b.booking_id} tone={covered.has(b.booking_id) ? "green" : "amber"}>
                          {b.name}
                          {covered.has(b.booking_id) ? " ✓" : ""}
                        </Pill>
                      ))}
                    </div>
                    {d.tubes.length > 0 && (
                      <div className="mt-1 text-xs text-slate-500">
                        Tubes in: {d.tubes.map((t) => `${t.barcode} (${t.container_type}, ${human(t.status).toLowerCase()})`).join(", ")}
                      </div>
                    )}
                    {d.notes && <div className="mt-1 text-xs text-slate-600 dark:text-gray-300">Note from the lab: {d.notes}</div>}
                  </div>
                  {open !== d.id && (
                    <button className={btnCls} onClick={() => setOpen(d.id)}>
                      <ScanBarcode className="h-4 w-4" /> Register tubes
                    </button>
                  )}
                </div>
                {open === d.id && (
                  <RegisterTubes
                    dropoff={d}
                    waiting={waiting.map((b) => b.booking_id)}
                    onCancel={() => setOpen(null)}
                    onDone={(msg) => {
                      setOpen(null);
                      setNote(msg);
                      load(q || undefined);
                    }}
                  />
                )}
              </li>
            );
          })}
        </ul>
      )}
    </Panel>
  );
}

function RegisterTubes({
  dropoff,
  waiting,
  onCancel,
  onDone,
}: {
  dropoff: Dropoff;
  waiting: string[];
  onCancel: () => void;
  onDone: (message: string) => void;
}) {
  const [tubes, setTubes] = useState<TubeDraft[]>([blankTube(waiting.length === 1 ? waiting : [])]);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const first = useRef<HTMLInputElement>(null);

  useEffect(() => {
    first.current?.focus();
  }, []);

  const update = (i: number, patch: Partial<TubeDraft>) => setTubes((ts) => ts.map((t, j) => (j === i ? { ...t, ...patch } : t)));

  const toggleTest = (i: number, id: string) =>
    update(i, {
      booking_ids: tubes[i].booking_ids.includes(id) ? tubes[i].booking_ids.filter((x) => x !== id) : [...tubes[i].booking_ids, id],
    });

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    const clean = tubes.map((t) => ({ ...t, barcode: t.barcode.trim().toUpperCase(), container_type: t.container_type.trim() }));
    const bad = clean.findIndex((t) => !t.barcode || !t.container_type || t.booking_ids.length === 0);
    if (bad >= 0) {
      setError(`Tube ${bad + 1}: scan the label, choose the container and tick at least one test.`);
      return;
    }
    setBusy(true);
    try {
      const r = await collectApi.registerDropoffTubes(dropoff.id, clean);
      onDone(
        r.complete
          ? `${dropoff.reference}: all samples in (${r.registered.join(", ")}). Accept or reject them under Scan a specimen.`
          : `${dropoff.reference}: registered ${r.registered.join(", ")}. Still waiting for ${r.missing_tests.join(", ")}.`,
      );
    } catch (err) {
      setError(errorText(err));
    } finally {
      setBusy(false);
    }
  };

  return (
    <form onSubmit={submit} className="mt-3 space-y-3 rounded-xl border border-slate-200 p-3 dark:border-gray-800">
      <datalist id={`containers-${dropoff.id}`}>
        {CONTAINERS.map((c) => (
          <option key={c} value={c} />
        ))}
      </datalist>
      {tubes.map((t, i) => (
        <fieldset key={i} className="space-y-2 rounded-lg bg-slate-50 p-3 dark:bg-gray-800/50">
          <legend className="sr-only">Tube {i + 1}</legend>
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-xs font-semibold text-slate-500">Tube {i + 1}</span>
            <div className="relative">
              <ScanBarcode className="pointer-events-none absolute left-2.5 top-2.5 h-4 w-4 text-slate-400" />
              <input
                ref={i === 0 ? first : undefined}
                className={`${inputCls} w-56 pl-8 font-mono`}
                placeholder="Scan the tube label"
                value={t.barcode}
                onChange={(e) => update(i, { barcode: e.target.value })}
                aria-label={`Tube ${i + 1} barcode`}
                autoComplete="off"
              />
            </div>
            <input
              className={`${inputCls} w-44`}
              list={`containers-${dropoff.id}`}
              placeholder="Container"
              value={t.container_type}
              onChange={(e) => update(i, { container_type: e.target.value })}
              aria-label={`Tube ${i + 1} container`}
            />
            {tubes.length > 1 && (
              <button
                type="button"
                className={btnGhostCls}
                onClick={() => setTubes((ts) => ts.filter((_, j) => j !== i))}
                aria-label={`Remove tube ${i + 1}`}
              >
                <Trash2 className="h-4 w-4" />
              </button>
            )}
          </div>
          <div className="flex flex-wrap gap-x-4 gap-y-1">
            {dropoff.bookings.map((b) => (
              <label key={b.booking_id} className="inline-flex items-center gap-1.5 text-sm">
                <input type="checkbox" checked={t.booking_ids.includes(b.booking_id)} onChange={() => toggleTest(i, b.booking_id)} />
                {b.name}
              </label>
            ))}
          </div>
        </fieldset>
      ))}
      <ErrorNote message={error} />
      <div className="flex flex-wrap gap-2">
        <button type="button" className={btnGhostCls} onClick={() => setTubes((ts) => [...ts, blankTube()])}>
          <Plus className="h-4 w-4" /> Another tube
        </button>
        <button className={btnCls} disabled={busy}>
          {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : <PackageCheck className="h-4 w-4" />}
          Register {tubes.length > 1 ? `${tubes.length} tubes` : "tube"}
        </button>
        <button type="button" className={btnGhostCls} onClick={onCancel}>
          Cancel
        </button>
      </div>
    </form>
  );
}
