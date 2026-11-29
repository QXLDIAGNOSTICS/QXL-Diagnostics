"use client";

import React, { useCallback, useEffect, useMemo, useState } from "react";
import { Ban, Loader2, RefreshCw, Trash2 } from "lucide-react";
import { api, type Center } from "@/lib/api";
import {
  collectApi,
  todayIso,
  type ServiceZone,
  type SlotBoardRow,
  type SlotConfig,
  type SlotRule,
  type SlotRuleInput,
} from "@/lib/collectApi";
import { btnCls, btnGhostCls, ErrorNote, errorText, inputCls, Panel, Pill } from "@/components/collect/ui";

type Scope = "home" | "centre";
const DAYS = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"]; // index = Python weekday()

export default function SlotsPage() {
  const [scope, setScope] = useState<Scope>("home");
  const [zones, setZones] = useState<ServiceZone[]>([]);
  const [centers, setCenters] = useState<Center[]>([]);
  const [config, setConfig] = useState<SlotConfig | null>(null);
  const [target, setTarget] = useState("");
  const [date, setDate] = useState(todayIso());
  const [board, setBoard] = useState<SlotBoardRow[] | null>(null);
  const [rules, setRules] = useState<SlotRule[]>([]);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    (async () => {
      try {
        const [z, c, cfg] = await Promise.all([
          collectApi.zones(),
          api.centers.list().catch(() => [] as Center[]),
          collectApi.slotConfig(),
        ]);
        setZones(z.filter((x) => x.is_active));
        setCenters(c);
        setConfig(cfg);
      } catch (e) {
        setError(errorText(e));
      }
    })();
  }, []);

  // The selection only counts when it belongs to the current tab.
  const targetValid = scope === "home" ? zones.some((z) => z.code === target) : centers.some((c) => c.id === target);

  // Pick the first zone/centre when the tab changes or the lists arrive.
  useEffect(() => {
    if (targetValid) return;
    const first = scope === "home" ? zones[0]?.code : centers[0]?.id;
    setTarget(first || "");
  }, [scope, zones, centers, targetValid]);

  const targetParams = useMemo(
    () => (scope === "home" ? { zone: target } : { center_id: target }),
    [scope, target],
  );

  const load = useCallback(async () => {
    if (!target || !targetValid) {
      setBoard(null);
      setRules([]);
      return;
    }
    setBusy(true);
    setError(null);
    try {
      const [b, r] = await Promise.all([
        collectApi.slotBoard({ date, scope, ...targetParams }),
        collectApi.slotRules({ scope, ...targetParams }),
      ]);
      setBoard(b.slots);
      setRules(r);
    } catch (e) {
      setError(errorText(e));
    } finally {
      setBusy(false);
    }
  }, [date, scope, target, targetValid, targetParams]);

  useEffect(() => {
    load();
  }, [load]);

  const save = async (body: Partial<SlotRuleInput> & { capacity: number }) => {
    setError(null);
    try {
      await collectApi.saveSlotRule({
        scope,
        zone: scope === "home" ? target : null,
        center_id: scope === "centre" ? target : null,
        rule_date: null,
        weekday: null,
        slot_label: null,
        note: null,
        ...body,
      });
      await load();
    } catch (e) {
      setError(errorText(e));
    }
  };

  const remove = async (id: string) => {
    setError(null);
    try {
      await collectApi.deleteSlotRule(id);
      await load();
    } catch (e) {
      setError(errorText(e));
    }
  };

  const slots = config?.slots ?? [];
  const exceptions = rules.filter((r) => r.rule_date).sort((a, b) => (a.rule_date! < b.rule_date! ? -1 : 1));
  const standard = (weekday: number | null, label: string | null) =>
    rules.find((r) => !r.rule_date && r.weekday === weekday && r.slot_label === label) || null;

  const fallback =
    scope === "home"
      ? `Without a limit, a slot takes ${config?.visits_per_collector_per_slot ?? "—"} visits per collector on shift${
          config?.home_default_per_slot ? ` (or ${config.home_default_per_slot} when no collector is set up)` : ""
        }.`
      : `Without a limit, a slot takes ${config?.centre_default_per_slot ?? "—"} people.`;

  return (
    <div className="space-y-6 p-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-900 dark:text-white">Slots &amp; limits</h1>
        <p className="mt-1 max-w-3xl text-sm text-slate-600 dark:text-gray-400">
          Control how many appointments each slot takes, per home-collection zone and per centre. Limits count people: several
          tests booked by one person for the same slot are one appointment. {fallback}
          {scope === "home" && config ? ` Unpaid online bookings hold their slot for ${config.payment_hold_minutes} minutes.` : ""}
        </p>
      </div>

      <div className="flex flex-wrap items-end gap-3">
        <div className="inline-flex rounded-lg border border-slate-300 p-1 dark:border-gray-700" role="tablist">
          {(["home", "centre"] as const).map((s) => (
            <button
              key={s}
              role="tab"
              aria-selected={scope === s}
              onClick={() => setScope(s)}
              className={`rounded-md px-3 py-1.5 text-sm font-semibold ${
                scope === s ? "bg-slate-900 text-white dark:bg-sky-600" : "text-slate-700 dark:text-gray-300"
              }`}
            >
              {s === "home" ? "Home collection" : "Centre visits"}
            </button>
          ))}
        </div>
        <label className="text-sm">
          <span className="mb-1 block font-medium text-slate-700 dark:text-gray-300">{scope === "home" ? "Zone" : "Centre"}</span>
          <select className={`${inputCls} min-w-64`} value={target} onChange={(e) => setTarget(e.target.value)}>
            {(scope === "home" ? zones.map((z) => [z.code, z.name]) : centers.map((c) => [c.id, c.name])).map(([v, n]) => (
              <option key={v} value={v}>{n}</option>
            ))}
          </select>
        </label>
        <label className="text-sm">
          <span className="mb-1 block font-medium text-slate-700 dark:text-gray-300">Date</span>
          <input type="date" className={inputCls} value={date} onChange={(e) => setDate(e.target.value)} />
        </label>
        <button className={btnGhostCls} onClick={load} disabled={busy}>
          {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : <RefreshCw className="h-4 w-4" />} Refresh
        </button>
      </div>

      <ErrorNote message={error} />
      {!target && <p className="text-sm text-slate-500">No {scope === "home" ? "zones" : "centres"} to show yet.</p>}

      {target && (
        <Panel title={`Bookings on ${new Date(`${date}T00:00`).toLocaleDateString("en-IN", { weekday: "long", day: "numeric", month: "long" })}`}>
          {!board ? (
            <Loader2 className="h-5 w-5 animate-spin text-slate-400" />
          ) : board.length === 0 ? (
            <p className="text-sm text-slate-500">No bookable slots are configured (BOOKING_SLOTS).</p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="text-left text-slate-500 dark:text-gray-400">
                    <th className="py-2 pr-4 font-medium">Slot</th>
                    <th className="py-2 pr-4 font-medium">Booked</th>
                    <th className="py-2 pr-4 font-medium">Limit set by</th>
                    <th className="py-2 font-medium">Change for this date</th>
                  </tr>
                </thead>
                <tbody>
                  {board.map((row) => (
                    <BoardRow
                      key={row.label}
                      row={row}
                      onSet={(capacity) => save({ rule_date: date, slot_label: row.label, capacity })}
                      onClear={row.rule_level?.startsWith("date") && row.rule_id ? () => remove(row.rule_id!) : undefined}
                    />
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </Panel>
      )}

      {target && (
        <Panel title="Standard limits">
          <p className="mb-3 text-sm text-slate-600 dark:text-gray-400">
            Leave a box empty to use the row above it. A weekday row beats “Every day”, and a slot column beats “All slots”. 0
            closes the slot.
          </p>
          <div className="overflow-x-auto">
            <table className="text-sm">
              <thead>
                <tr className="text-left text-slate-500 dark:text-gray-400">
                  <th className="py-2 pr-4 font-medium" />
                  <th className="px-2 py-2 font-medium">All slots</th>
                  {slots.map((s) => (
                    <th key={s} className="whitespace-nowrap px-2 py-2 font-medium">{s}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {[null, 0, 1, 2, 3, 4, 5, 6].map((weekday) => (
                  <tr key={String(weekday)} className="border-t border-slate-100 dark:border-gray-800">
                    <th className="py-2 pr-4 text-left font-semibold text-slate-700 dark:text-gray-300">
                      {weekday === null ? "Every day" : DAYS[weekday]}
                    </th>
                    {[null, ...slots].map((label) => (
                      <td key={String(label)} className="px-2 py-1.5">
                        <LimitCell
                          rule={standard(weekday, label)}
                          label={`${weekday === null ? "Every day" : DAYS[weekday]}, ${label ?? "all slots"}`}
                          onSave={(capacity) => save({ weekday, slot_label: label, capacity })}
                          onClear={(id) => remove(id)}
                        />
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Panel>
      )}

      {target && (
        <Panel title="Dates with special limits">
          <ExceptionForm slots={slots} onAdd={(d, label, capacity, note) => save({ rule_date: d, slot_label: label, capacity, note })} />
          {exceptions.length === 0 ? (
            <p className="mt-3 text-sm text-slate-500">No special dates. Use this for holidays, camps or short-staffed days.</p>
          ) : (
            <ul className="mt-3 divide-y divide-slate-100 dark:divide-gray-800">
              {exceptions.map((r) => (
                <li key={r.id} className="flex flex-wrap items-center justify-between gap-2 py-2 text-sm">
                  <span className="text-slate-800 dark:text-gray-200">
                    <strong>{new Date(`${r.rule_date}T00:00`).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" })}</strong>
                    {" · "}
                    {r.slot_label ?? "All slots"}
                    {" · "}
                    {r.capacity === 0 ? <Pill tone="red">Closed</Pill> : <Pill tone="blue">{r.capacity} per slot</Pill>}
                    {r.note ? <span className="ml-2 text-slate-500">{r.note}</span> : null}
                  </span>
                  <button className={btnGhostCls} onClick={() => remove(r.id)} aria-label={`Remove limit for ${r.rule_date}`}>
                    <Trash2 className="h-4 w-4" /> Remove
                  </button>
                </li>
              ))}
            </ul>
          )}
        </Panel>
      )}
    </div>
  );
}

function BoardRow({ row, onSet, onClear }: { row: SlotBoardRow; onSet: (capacity: number) => void; onClear?: () => void }) {
  const [value, setValue] = useState(String(row.capacity));
  useEffect(() => setValue(String(row.capacity)), [row.capacity]);
  const pct = row.capacity > 0 ? Math.min(100, Math.round((row.booked / row.capacity) * 100)) : 100;
  const full = row.capacity > 0 && row.booked >= row.capacity;
  const source =
    row.source === "rule"
      ? `Your limit (${row.rule_level})`
      : row.source === "collectors"
        ? `${row.collectors_on_shift} collector${row.collectors_on_shift === 1 ? "" : "s"} on shift`
        : "Default";
  return (
    <tr className="border-t border-slate-100 align-middle dark:border-gray-800">
      <td className="whitespace-nowrap py-3 pr-4 font-semibold text-slate-900 dark:text-white">
        {row.label} {row.past && <Pill>Past</Pill>}
      </td>
      <td className="py-3 pr-4">
        <div className="flex items-center gap-3">
          <div className="h-2 w-32 overflow-hidden rounded-full bg-slate-100 dark:bg-gray-800" aria-hidden>
            <div
              className={`h-full rounded-full ${row.capacity === 0 ? "bg-slate-400" : full ? "bg-red-500" : pct >= 75 ? "bg-amber-500" : "bg-emerald-500"}`}
              style={{ width: `${pct}%` }}
            />
          </div>
          <span className="whitespace-nowrap text-slate-700 dark:text-gray-300">
            {row.capacity === 0 ? <Pill tone="red">Closed</Pill> : `${row.booked} / ${row.capacity}`}
            {row.capacity === 0 && row.booked > 0 ? ` · ${row.booked} already booked` : ""}
          </span>
        </div>
      </td>
      <td className="py-3 pr-4 text-slate-600 dark:text-gray-400">{source}</td>
      <td className="py-3">
        <div className="flex flex-wrap items-center gap-2">
          <input
            aria-label={`Limit for ${row.label} on this date`}
            className={`${inputCls} w-20`}
            inputMode="numeric"
            value={value}
            onChange={(e) => setValue(e.target.value.replace(/\D/g, "").slice(0, 3))}
          />
          <button className={btnGhostCls} disabled={value === "" || Number(value) === row.capacity} onClick={() => onSet(Number(value))}>
            Set
          </button>
          <button className={btnGhostCls} disabled={row.capacity === 0} onClick={() => onSet(0)}>
            <Ban className="h-4 w-4" /> Close
          </button>
          {onClear && (
            <button className={btnGhostCls} onClick={onClear}>
              Undo date change
            </button>
          )}
        </div>
      </td>
    </tr>
  );
}

function LimitCell({ rule, label, onSave, onClear }: {
  rule: SlotRule | null;
  label: string;
  onSave: (capacity: number) => void;
  onClear: (id: string) => void;
}) {
  const [value, setValue] = useState(rule ? String(rule.capacity) : "");
  useEffect(() => setValue(rule ? String(rule.capacity) : ""), [rule]);
  const commit = () => {
    if (value === "") {
      if (rule) onClear(rule.id);
    } else if (!rule || Number(value) !== rule.capacity) {
      onSave(Number(value));
    }
  };
  return (
    <input
      aria-label={`Limit: ${label}`}
      className={`${inputCls} w-16 text-center ${rule?.capacity === 0 ? "border-red-400 text-red-700" : ""}`}
      inputMode="numeric"
      placeholder="—"
      value={value}
      onChange={(e) => setValue(e.target.value.replace(/\D/g, "").slice(0, 3))}
      onBlur={commit}
      onKeyDown={(e) => {
        if (e.key === "Enter") (e.target as HTMLInputElement).blur();
      }}
    />
  );
}

function ExceptionForm({ slots, onAdd }: {
  slots: string[];
  onAdd: (date: string, label: string | null, capacity: number, note: string | null) => void;
}) {
  const [d, setD] = useState("");
  const [label, setLabel] = useState("");
  const [capacity, setCapacity] = useState("0");
  const [note, setNote] = useState("");
  return (
    <form
      className="flex flex-wrap items-end gap-2"
      onSubmit={(e) => {
        e.preventDefault();
        if (!d || capacity === "") return;
        onAdd(d, label || null, Number(capacity), note.trim() || null);
        setNote("");
      }}
    >
      <label className="text-sm">
        <span className="mb-1 block font-medium text-slate-700 dark:text-gray-300">Date</span>
        <input type="date" required className={inputCls} value={d} min={todayIso()} onChange={(e) => setD(e.target.value)} />
      </label>
      <label className="text-sm">
        <span className="mb-1 block font-medium text-slate-700 dark:text-gray-300">Slot</span>
        <select className={inputCls} value={label} onChange={(e) => setLabel(e.target.value)}>
          <option value="">All slots</option>
          {slots.map((s) => (
            <option key={s} value={s}>{s}</option>
          ))}
        </select>
      </label>
      <label className="text-sm">
        <span className="mb-1 block font-medium text-slate-700 dark:text-gray-300">Limit (0 = closed)</span>
        <input className={`${inputCls} w-24`} inputMode="numeric" value={capacity} onChange={(e) => setCapacity(e.target.value.replace(/\D/g, "").slice(0, 3))} />
      </label>
      <label className="text-sm">
        <span className="mb-1 block font-medium text-slate-700 dark:text-gray-300">Reason</span>
        <input className={`${inputCls} w-56`} value={note} maxLength={200} onChange={(e) => setNote(e.target.value)} placeholder="Diwali holiday" />
      </label>
      <button className={btnCls} type="submit">Add date</button>
    </form>
  );
}
