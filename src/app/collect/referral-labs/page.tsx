"use client";

import React, { useCallback, useEffect, useState } from "react";
import { Check, Copy, Loader2, Pencil, Plus, RefreshCw, Search, UserMinus } from "lucide-react";
import {
  collectApi,
  human,
  rupees,
  type ReferralBilling,
  type ReferralLab,
  type ReferralLabInput,
  type ReferralMember,
  type ReferralMonth,
} from "@/lib/collectApi";
import { btnCls, btnGhostCls, Drawer, ErrorNote, errorText, inputCls, Panel, Pill } from "@/components/collect/ui";

const thisMonth = () => {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;
};

const monthName = (ym: string) => {
  const [y, m] = ym.split("-").map(Number);
  return new Date(y, m - 1, 1).toLocaleDateString("en-IN", { month: "long", year: "numeric" });
};

const fmtDate = (iso: string) => new Date(iso).toLocaleDateString("en-IN", { day: "numeric", month: "short" });

function CopyCode({ code }: { code: string }) {
  const [copied, setCopied] = useState(false);
  return (
    <button
      type="button"
      className="inline-flex items-center gap-1.5 whitespace-nowrap rounded-md bg-slate-100 px-2 py-1 font-mono text-sm font-semibold tracking-wide text-slate-900 hover:bg-slate-200 dark:bg-gray-800 dark:text-white dark:hover:bg-gray-700"
      onClick={async () => {
        try {
          await navigator.clipboard.writeText(code);
          setCopied(true);
          setTimeout(() => setCopied(false), 1500);
        } catch {
          /* clipboard blocked: the code is still visible */
        }
      }}
      aria-label={`Copy code ${code}`}
      title="Copy code"
    >
      {code}
      {copied ? <Check className="h-3.5 w-3.5 text-emerald-600" /> : <Copy className="h-3.5 w-3.5 text-slate-400" />}
    </button>
  );
}

export default function ReferralLabsPage() {
  const [labs, setLabs] = useState<ReferralLab[]>([]);
  const [q, setQ] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [editing, setEditing] = useState<ReferralLab | "new" | null>(null);
  const [month, setMonth] = useState(thisMonth());
  const [billing, setBilling] = useState<ReferralBilling | null>(null);

  const load = useCallback(async (term?: string) => {
    setLoading(true);
    try {
      setLabs(await collectApi.referralLabs(term));
      setError(null);
    } catch (e) {
      setError(errorText(e));
    } finally {
      setLoading(false);
    }
  }, []);

  const loadBilling = useCallback(async (ym: string) => {
    try {
      setBilling(await collectApi.referralBilling(ym));
    } catch (e) {
      setError(errorText(e));
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  useEffect(() => {
    loadBilling(month);
  }, [loadBilling, month]);

  const saved = (lab: ReferralLab) => {
    setEditing(lab);
    load(q || undefined);
    loadBilling(month);
  };

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-2xl font-bold text-slate-900 dark:text-white">Referral labs</h1>
        <p className="text-sm text-slate-500">
          Partner labs that send their patients&apos; samples to QXL. Give each lab its code: their staff enter it in the
          QXL app (Account → Add Referral Lab) to start referring patients. Orders are billed to the lab monthly at its
          discount.
        </p>
      </div>

      <ErrorNote message={error} />

      <Panel
        title="Labs"
        actions={
          <button className={btnCls} onClick={() => setEditing("new")}>
            <Plus className="h-4 w-4" /> Add referral lab
          </button>
        }
      >
        <form
          className="mb-3 flex max-w-md items-center gap-2"
          onSubmit={(e) => {
            e.preventDefault();
            load(q || undefined);
          }}
        >
          <div className="relative flex-1">
            <Search className="pointer-events-none absolute left-2.5 top-2.5 h-4 w-4 text-slate-400" />
            <input
              className={`${inputCls} w-full pl-8`}
              placeholder="Search by name, code or locality"
              value={q}
              onChange={(e) => setQ(e.target.value)}
              aria-label="Search referral labs"
            />
          </div>
          <button className={btnGhostCls} type="submit">
            Search
          </button>
        </form>
        {loading ? (
          <Loader2 className="mx-auto h-5 w-5 animate-spin text-slate-400" />
        ) : labs.length === 0 ? (
          <p className="text-sm text-slate-500">
            {q ? "No labs match that search." : "No referral labs yet. Add one to give it a code."}
          </p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[760px] text-sm">
              <thead>
                <tr className="border-b border-slate-200 text-left text-xs font-semibold text-slate-500 dark:border-gray-800">
                  <th className="py-2 pr-3">Lab</th>
                  <th className="py-2 pr-3">Code</th>
                  <th className="py-2 pr-3">Discount</th>
                  <th className="py-2 pr-3">Staff in app</th>
                  <th className="py-2 pr-3">This month</th>
                  <th className="py-2 pr-3">Status</th>
                  <th className="py-2" />
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-gray-800">
                {labs.map((lab) => (
                  <tr key={lab.id} className="align-middle">
                    <td className="py-2.5 pr-3">
                      <div className="font-semibold text-slate-900 dark:text-white">{lab.name}</div>
                      <div className="text-xs text-slate-500">
                        {lab.locality}, {lab.pincode}
                        {lab.contact_name ? ` · ${lab.contact_name}` : ""}
                      </div>
                    </td>
                    <td className="py-2.5 pr-3">
                      <CopyCode code={lab.code} />
                    </td>
                    <td className="py-2.5 pr-3 tabular-nums">{lab.discount_percent}%</td>
                    <td className="py-2.5 pr-3 tabular-nums">{lab.members}</td>
                    <td className="py-2.5 pr-3 tabular-nums">
                      {lab.orders_this_month} {lab.orders_this_month === 1 ? "order" : "orders"}
                      <div className="text-xs text-slate-500">{rupees(lab.billed_this_month_paise)} billed</div>
                    </td>
                    <td className="py-2.5 pr-3">
                      {lab.is_active ? <Pill tone="green">Active</Pill> : <Pill tone="red">Paused</Pill>}
                    </td>
                    <td className="py-2.5 text-right">
                      <button className={btnGhostCls} onClick={() => setEditing(lab)} aria-label={`Open ${lab.name}`}>
                        <Pencil className="h-4 w-4" /> Open
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Panel>

      <Panel
        title={`Monthly billing · ${monthName(month)}`}
        actions={
          <input
            type="month"
            className={inputCls}
            value={month}
            max={thisMonth()}
            onChange={(e) => e.target.value && setMonth(e.target.value)}
            aria-label="Billing month"
          />
        }
      >
        {!billing ? (
          <Loader2 className="mx-auto h-5 w-5 animate-spin text-slate-400" />
        ) : billing.labs.every((l) => l.orders === 0) ? (
          <p className="text-sm text-slate-500">No referral orders in {monthName(month)}.</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[520px] text-sm">
              <thead>
                <tr className="border-b border-slate-200 text-left text-xs font-semibold text-slate-500 dark:border-gray-800">
                  <th className="py-2 pr-3">Lab</th>
                  <th className="py-2 pr-3">Discount</th>
                  <th className="py-2 pr-3 text-right">Orders</th>
                  <th className="py-2 text-right">To bill</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-gray-800">
                {billing.labs
                  .filter((l) => l.orders > 0)
                  .map((l) => (
                    <tr key={l.lab_id}>
                      <td className="py-2 pr-3 font-medium text-slate-900 dark:text-white">{l.name}</td>
                      <td className="py-2 pr-3 tabular-nums">{l.discount_percent}%</td>
                      <td className="py-2 pr-3 text-right tabular-nums">{l.orders}</td>
                      <td className="py-2 text-right font-semibold tabular-nums">{rupees(l.billed_paise)}</td>
                    </tr>
                  ))}
              </tbody>
              <tfoot>
                <tr className="border-t border-slate-200 font-semibold dark:border-gray-800">
                  <td className="py-2 pr-3" colSpan={2}>
                    Total
                  </td>
                  <td className="py-2 pr-3 text-right tabular-nums">{billing.total_orders}</td>
                  <td className="py-2 text-right tabular-nums">{rupees(billing.total_billed_paise)}</td>
                </tr>
              </tfoot>
            </table>
            <p className="mt-2 text-xs text-slate-500">
              Orders count in the month of their pickup or drop-off date. Cancelled orders aren&apos;t billed.
            </p>
          </div>
        )}
      </Panel>

      {editing && (
        <LabDrawer
          lab={editing === "new" ? null : editing}
          onClose={() => setEditing(null)}
          onSaved={saved}
        />
      )}
    </div>
  );
}

type Draft = Record<
  "name" | "code" | "contact_name" | "phone" | "email" | "house" | "street" | "locality" | "city" | "pincode" | "landmark" | "lat" | "lng" | "discount_percent" | "notes",
  string
>;

const toDraft = (lab: ReferralLab | null): Draft => ({
  name: lab?.name ?? "",
  code: lab?.code ?? "",
  contact_name: lab?.contact_name ?? "",
  phone: lab?.phone ?? "",
  email: lab?.email ?? "",
  house: lab?.house ?? "",
  street: lab?.street ?? "",
  locality: lab?.locality ?? "",
  city: lab?.city ?? "Bengaluru",
  pincode: lab?.pincode ?? "",
  landmark: lab?.landmark ?? "",
  lat: lab?.lat != null ? String(lab.lat) : "",
  lng: lab?.lng != null ? String(lab.lng) : "",
  discount_percent: lab ? String(lab.discount_percent) : "0",
  notes: lab?.notes ?? "",
});

function LabDrawer({
  lab,
  onClose,
  onSaved,
}: {
  lab: ReferralLab | null;
  onClose: () => void;
  onSaved: (lab: ReferralLab) => void;
}) {
  const [draft, setDraft] = useState<Draft>(() => toDraft(lab));
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [current, setCurrent] = useState<ReferralLab | null>(lab);

  useEffect(() => {
    setDraft(toDraft(lab));
    setCurrent(lab);
  }, [lab]);

  const set = (key: keyof Draft) => (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) =>
    setDraft((d) => ({ ...d, [key]: e.target.value }));

  const save = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setNotice(null);
    const lat = draft.lat.trim();
    const lng = draft.lng.trim();
    if (Boolean(lat) !== Boolean(lng)) {
      setError("Enter both latitude and longitude, or neither.");
      return;
    }
    if (!/^\d{6}$/.test(draft.pincode.trim())) {
      setError("Enter a valid 6-digit PIN code.");
      return;
    }
    const discount = Number(draft.discount_percent || 0);
    if (Number.isNaN(discount) || discount < 0 || discount > 90) {
      setError("Discount must be between 0 and 90%.");
      return;
    }
    const body: ReferralLabInput = {
      name: draft.name.trim(),
      contact_name: draft.contact_name.trim() || null,
      phone: draft.phone.trim() || null,
      email: draft.email.trim() || null,
      house: draft.house.trim(),
      street: draft.street.trim() || null,
      locality: draft.locality.trim(),
      city: draft.city.trim() || "Bengaluru",
      pincode: draft.pincode.trim(),
      landmark: draft.landmark.trim() || null,
      lat: lat ? Number(lat) : null,
      lng: lng ? Number(lng) : null,
      discount_percent: discount,
      notes: draft.notes.trim() || null,
    };
    const code = draft.code.trim().toUpperCase();
    if (!current || code !== current.code) body.code = code || undefined;
    setSaving(true);
    try {
      const out = current ? await collectApi.updateReferralLab(current.id, body) : await collectApi.createReferralLab(body);
      setCurrent(out);
      setDraft(toDraft(out));
      setNotice(current ? "Saved." : `Lab added. Its code is ${out.code}.`);
      onSaved(out);
    } catch (err) {
      setError(errorText(err));
    } finally {
      setSaving(false);
    }
  };

  const regenerate = async () => {
    if (!current) return;
    if (!window.confirm(`Give ${current.name} a new code? The old code stops working for new connections; staff already connected stay connected.`)) return;
    setError(null);
    try {
      const out = await collectApi.regenerateReferralCode(current.id);
      setCurrent(out);
      setDraft(toDraft(out));
      setNotice(`New code: ${out.code}`);
      onSaved(out);
    } catch (err) {
      setError(errorText(err));
    }
  };

  const toggleActive = async () => {
    if (!current) return;
    const pausing = current.is_active;
    if (pausing && !window.confirm(`Pause ${current.name}? Its staff can't send new referrals until you resume it. Orders already sent continue.`)) return;
    setError(null);
    try {
      const out = await collectApi.updateReferralLab(current.id, { is_active: !pausing });
      setCurrent(out);
      setNotice(pausing ? "Lab paused." : "Lab active again.");
      onSaved(out);
    } catch (err) {
      setError(errorText(err));
    }
  };

  const field = (key: keyof Draft, label: string, props: React.InputHTMLAttributes<HTMLInputElement> = {}) => (
    <label className="block text-sm">
      <span className="mb-1 block font-medium text-slate-700 dark:text-gray-300">{label}</span>
      <input className={`${inputCls} w-full`} value={draft[key]} onChange={set(key)} {...props} />
    </label>
  );

  return (
    <Drawer open title={current ? current.name : "Add referral lab"} onClose={onClose}>
      <form onSubmit={save} className="space-y-4">
        {current && (
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-200 p-3 dark:border-gray-800">
            <div>
              <div className="text-xs font-medium text-slate-500">Referral lab code</div>
              <CopyCode code={current.code} />
            </div>
            <div className="flex flex-wrap gap-2">
              {current.is_active ? <Pill tone="green">Active</Pill> : <Pill tone="red">Paused</Pill>}
              <button type="button" className={btnGhostCls} onClick={regenerate}>
                <RefreshCw className="h-4 w-4" /> New code
              </button>
              <button type="button" className={btnGhostCls} onClick={toggleActive}>
                {current.is_active ? "Pause lab" : "Resume lab"}
              </button>
            </div>
          </div>
        )}

        <div className="grid gap-3 sm:grid-cols-2">
          <div className="sm:col-span-2">{field("name", "Lab name", { required: true, maxLength: 160 })}</div>
          {field("contact_name", "Contact person", { maxLength: 120 })}
          {field("phone", "Contact mobile", { inputMode: "tel", maxLength: 14, placeholder: "10-digit mobile" })}
          <div className="sm:col-span-2">{field("email", "Email (for invoices)", { type: "email", maxLength: 254 })}</div>
          <div className="sm:col-span-2">{field("house", "Building and street", { required: true, maxLength: 200 })}</div>
          {field("street", "Area / road", { maxLength: 200 })}
          {field("locality", "Locality", { required: true, maxLength: 120 })}
          {field("city", "City", { maxLength: 60 })}
          {field("pincode", "PIN code", { required: true, inputMode: "numeric", maxLength: 6, pattern: "\\d{6}" })}
          <div className="sm:col-span-2">{field("landmark", "Landmark", { maxLength: 200 })}</div>
          {field("lat", "Latitude", { inputMode: "decimal", placeholder: "12.9716" })}
          {field("lng", "Longitude", { inputMode: "decimal", placeholder: "77.5946" })}
          <p className="text-xs text-slate-500 sm:col-span-2">
            The pickup address. Collectors navigate to the map point, and pickups are offered only where QXL already
            collects (Zones &amp; Geofences). Labs outside those areas can still send samples themselves.
          </p>
          {field("discount_percent", "Discount off catalogue price (%)", { type: "number", min: 0, max: 90, step: 0.5 })}
          {field("code", current ? "Change code" : "Code (leave blank to generate)", {
            maxLength: 16,
            placeholder: "SUNRISE24",
            style: { textTransform: "uppercase" },
          })}
          <label className="block text-sm sm:col-span-2">
            <span className="mb-1 block font-medium text-slate-700 dark:text-gray-300">Internal notes</span>
            <textarea className={`${inputCls} w-full`} rows={2} maxLength={2000} value={draft.notes} onChange={set("notes")} />
          </label>
        </div>

        <ErrorNote message={error} />
        {notice && (
          <p role="status" className="rounded-lg bg-emerald-50 px-3 py-2 text-sm text-emerald-800 dark:bg-emerald-950/40 dark:text-emerald-300">
            {notice}
          </p>
        )}
        <div className="flex gap-2">
          <button className={btnCls} type="submit" disabled={saving}>
            {saving && <Loader2 className="h-4 w-4 animate-spin" />}
            {current ? "Save changes" : "Add lab"}
          </button>
          <button className={btnGhostCls} type="button" onClick={onClose}>
            Close
          </button>
        </div>
      </form>

      {current && (
        <div className="mt-6 space-y-6">
          <Members lab={current} onChanged={() => onSaved(current)} />
          <Orders lab={current} />
        </div>
      )}
    </Drawer>
  );
}

function Members({ lab, onChanged }: { lab: ReferralLab; onChanged: () => void }) {
  const [rows, setRows] = useState<ReferralMember[] | null>(null);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    try {
      setRows(await collectApi.referralMembers(lab.id));
    } catch (e) {
      setError(errorText(e));
    }
  }, [lab.id]);

  useEffect(() => {
    load();
  }, [load]);

  const remove = async (m: ReferralMember) => {
    if (!window.confirm(`Disconnect ${m.name || m.phone} from ${lab.name}? They can reconnect only with the current code.`)) return;
    try {
      await collectApi.removeReferralMember(lab.id, m.user_id);
      load();
      onChanged();
    } catch (e) {
      setError(errorText(e));
    }
  };

  return (
    <section>
      <h3 className="mb-2 text-sm font-semibold text-slate-900 dark:text-white">Staff connected in the app</h3>
      <ErrorNote message={error} />
      {!rows ? (
        <Loader2 className="h-4 w-4 animate-spin text-slate-400" />
      ) : rows.length === 0 ? (
        <p className="text-sm text-slate-500">Nobody yet. Share the code with the lab; staff add it under Account → Add Referral Lab.</p>
      ) : (
        <ul className="divide-y divide-slate-100 rounded-xl border border-slate-200 dark:divide-gray-800 dark:border-gray-800">
          {rows.map((m) => (
            <li key={m.user_id} className="flex items-center justify-between gap-3 px-3 py-2">
              <div className="min-w-0">
                <div className="font-medium text-slate-900 dark:text-white">{m.name || m.phone}</div>
                <div className="text-xs text-slate-500">
                  {m.phone}
                  {m.email ? ` · ${m.email}` : ""} · since {fmtDate(m.connected_at)}
                </div>
              </div>
              <button className={btnGhostCls} onClick={() => remove(m)} aria-label={`Disconnect ${m.name || m.phone}`}>
                <UserMinus className="h-4 w-4" />
              </button>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}

const ORDER_STATUS: Record<string, { label: string; tone: "green" | "amber" | "red" | "blue" | "gray" }> = {
  confirmed: { label: "Open", tone: "blue" },
  completed: { label: "Samples in", tone: "green" },
  cancelled: { label: "Cancelled", tone: "red" },
};

function Orders({ lab }: { lab: ReferralLab }) {
  const [month, setMonth] = useState(thisMonth());
  const [data, setData] = useState<ReferralMonth | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let live = true;
    setData(null);
    collectApi
      .referralOrders(lab.id, month)
      .then((d) => live && setData(d))
      .catch((e) => live && setError(errorText(e)));
    return () => {
      live = false;
    };
  }, [lab.id, month]);

  return (
    <section>
      <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
        <h3 className="text-sm font-semibold text-slate-900 dark:text-white">Referred orders</h3>
        <input
          type="month"
          className={inputCls}
          value={month}
          onChange={(e) => e.target.value && setMonth(e.target.value)}
          aria-label="Orders month"
        />
      </div>
      <ErrorNote message={error} />
      {!data ? (
        <Loader2 className="h-4 w-4 animate-spin text-slate-400" />
      ) : (
        <>
          <dl className="mb-3 grid grid-cols-2 gap-2 sm:grid-cols-4">
            {[
              ["Orders", String(data.summary.orders)],
              ["Catalogue value", rupees(data.summary.catalogue_paise)],
              [`Discount (${lab.discount_percent}%)`, rupees(data.summary.discount_paise)],
              ["To bill", rupees(data.summary.billed_paise)],
            ].map(([k, v]) => (
              <div key={k} className="rounded-lg bg-slate-50 px-3 py-2 dark:bg-gray-800/60">
                <dt className="text-xs text-slate-500">{k}</dt>
                <dd className="font-semibold tabular-nums text-slate-900 dark:text-white">{v}</dd>
              </div>
            ))}
          </dl>
          {data.orders.length === 0 ? (
            <p className="text-sm text-slate-500">No orders in {monthName(month)}.</p>
          ) : (
            <ul className="divide-y divide-slate-100 rounded-xl border border-slate-200 dark:divide-gray-800 dark:border-gray-800">
              {data.orders.map((o) => {
                const st = ORDER_STATUS[o.status] ?? { label: human(o.status), tone: "gray" as const };
                return (
                  <li key={o.id} className="flex flex-wrap items-start justify-between gap-2 px-3 py-2">
                    <div className="min-w-0">
                      <div className="font-medium text-slate-900 dark:text-white">
                        {o.patient_name}
                        {o.lab_patient_ref ? <span className="text-slate-500"> · {o.lab_patient_ref}</span> : null}
                      </div>
                      <div className="text-xs text-slate-500">
                        {o.reference} · {o.mode === "pickup" ? `QXL pickup ${fmtDate(o.slot_date)}, ${o.slot_label}` : `Lab drop-off by ${fmtDate(o.slot_date)}`}
                      </div>
                      <div className="text-xs text-slate-500">{o.tests.join(", ")}</div>
                    </div>
                    <div className="flex items-center gap-2">
                      <Pill tone={st.tone}>{st.label}</Pill>
                      <span className="text-sm font-semibold tabular-nums">{rupees(o.billed_paise)}</span>
                    </div>
                  </li>
                );
              })}
            </ul>
          )}
        </>
      )}
    </section>
  );
}
