"use client";

import React, { useCallback, useEffect, useMemo, useState } from "react";
import dynamic from "next/dynamic";
import Link from "next/link";
import { CircleDot, Hexagon, Loader2, MousePointerClick, Plus, Save, Trash2, Undo2 } from "lucide-react";
import { api, request, type Center } from "@/lib/api";
import { collectApi, rupees, type ServiceZone, feeRuleText, type FeeRule } from "@/lib/collectApi";
import { btnCls, btnGhostCls, ErrorNote, errorText, inputCls, Panel, Pill } from "@/components/collect/ui";
import type { LatLng, OtherFence } from "@/components/collect/ZoneMap";

const ZoneMap = dynamic(() => import("@/components/collect/ZoneMap"), {
  ssr: false,
  loading: () => <div className="h-[460px] w-full animate-pulse rounded-xl bg-slate-100 dark:bg-gray-800" />,
});

type FenceKind = "polygon" | "radius" | "none";

interface Draft {
  id: string | null;
  code: string;
  name: string;
  is_active: boolean;
  fence: FenceKind;
  polygon: LatLng[];
  center: LatLng | null;
  radiusKm: string;
  fee: string;
  lab_center_id: string;
  notes: string;
}

const emptyDraft = (): Draft => ({
  id: null,
  code: "",
  name: "",
  is_active: true,
  fence: "polygon",
  polygon: [],
  center: null,
  radiusKm: "3",
  fee: "",
  lab_center_id: "",
  notes: "",
});

const toDraft = (z: ServiceZone): Draft => ({
  id: z.id,
  code: z.code,
  name: z.name,
  is_active: z.is_active,
  fence: z.polygon && z.polygon.length >= 3 ? "polygon" : z.radius_km ? "radius" : "none",
  polygon: (z.polygon || []) as LatLng[],
  center: z.center_lat != null && z.center_lng != null ? [z.center_lat, z.center_lng] : null,
  radiusKm: z.radius_km ? String(z.radius_km) : "3",
  fee: z.collection_fee_paise != null ? String(z.collection_fee_paise / 100) : "",
  lab_center_id: z.lab_center_id || "",
  notes: z.notes || "",
});

export default function ZonesPage() {
  const [zones, setZones] = useState<ServiceZone[]>([]);
  const [centers, setCenters] = useState<Center[]>([]);
  const [draft, setDraft] = useState<Draft | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [testing, setTesting] = useState(false);
  const [testPin, setTestPin] = useState("");
  const [test, setTest] = useState<{ point: LatLng; ok: boolean; text: string } | null>(null);
  const [feeRule, setFeeRule] = useState<FeeRule | null>(null);

  const load = useCallback(async (selectId?: string) => {
    setLoading(true);
    setError(null);
    try {
      const [z, c, f] = await Promise.all([
        collectApi.zones(),
        api.centers.list().catch(() => [] as Center[]),
        collectApi.feeRule().catch(() => null),
      ]);
      setZones(z);
      setCenters(c);
      setFeeRule(f);
      const pick = z.find((x) => x.id === selectId) || null;
      if (pick) setDraft(toDraft(pick));
    } catch (e) {
      setError(errorText(e));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const others: OtherFence[] = useMemo(
    () =>
      zones
        .filter((z) => z.id !== draft?.id && z.is_active && z.has_geofence)
        .map((z) => ({
          name: z.name,
          polygon: (z.polygon as LatLng[]) || null,
          center: z.center_lat != null && z.center_lng != null ? [z.center_lat, z.center_lng] : null,
          radiusKm: z.radius_km,
        })),
    [zones, draft?.id],
  );

  const update = (patch: Partial<Draft>) => setDraft((d) => (d ? { ...d, ...patch } : d));

  const save = async () => {
    if (!draft) return;
    setSaving(true);
    setError(null);
    setNotice(null);
    try {
      if (draft.fence === "polygon" && draft.polygon.length > 0 && draft.polygon.length < 3) {
        throw new Error("A fence needs at least 3 corners. Click the map to add more.");
      }
      if (draft.fence === "radius" && !draft.center) throw new Error("Click the map to place the centre of the radius.");
      const radius = Number(draft.radiusKm);
      if (draft.fence === "radius" && !(radius > 0 && radius <= 100)) throw new Error("Radius must be between 0 and 100 km.");
      const body = {
        name: draft.name.trim() || draft.code,
        is_active: draft.is_active,
        polygon: draft.fence === "polygon" && draft.polygon.length >= 3 ? draft.polygon : null,
        center_lat: draft.fence === "radius" ? draft.center![0] : null,
        center_lng: draft.fence === "radius" ? draft.center![1] : null,
        radius_km: draft.fence === "radius" ? radius : null,
        collection_fee_paise: draft.fee.trim() === "" ? null : Math.round(Number(draft.fee) * 100),
        lab_center_id: draft.lab_center_id || null,
        notes: draft.notes.trim() || null,
      };
      if (body.collection_fee_paise != null && !(body.collection_fee_paise >= 0)) throw new Error("Enter a valid fee.");
      const saved = draft.id
        ? await collectApi.updateZone(draft.id, body)
        : await collectApi.createZone({ ...body, code: draft.code.trim() || draft.name });
      setNotice(`${saved.name} saved.`);
      await load(saved.id);
    } catch (e) {
      setError(errorText(e));
    } finally {
      setSaving(false);
    }
  };

  const runTest = async (p: LatLng) => {
    const pin = testPin.trim();
    if (!/^\d{6}$/.test(pin)) {
      setTest({ point: p, ok: false, text: "Enter the address's 6-digit PIN code first." });
      return;
    }
    try {
      const r = await request<{ serviceable: boolean; zone?: string; zone_name?: string; matched_by?: string }>(
        `/service-areas/check?pincode=${pin}&lat=${p[0]}&lng=${p[1]}`,
      );
      setTest({
        point: p,
        ok: r.serviceable,
        text: r.serviceable
          ? `Served by ${r.zone_name || r.zone} (${r.matched_by === "geofence" ? "inside a fence" : "by PIN code"}).`
          : "Not served — outside every fence, and the PIN isn't listed for an unfenced zone.",
      });
    } catch (e) {
      setTest({ point: p, ok: false, text: errorText(e) });
    }
  };

  return (
    <div className="space-y-6 p-6">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 dark:text-white">Zones &amp; geofences</h1>
          <p className="mt-1 max-w-3xl text-sm text-slate-600 dark:text-gray-400">
            Draw where each zone collects samples at home. When an address has a map pin, it must fall inside a fence to be
            served; addresses without a pin fall back to the zone&apos;s PIN codes (managed under{" "}
            <Link href="/collect/setup" className="font-semibold text-sky-700 underline dark:text-sky-400">
              Field team &amp; areas
            </Link>
            ). Zones without a fence are served by PIN code only.
          </p>
        </div>
        <button className={btnCls} onClick={() => { setDraft(emptyDraft()); setTest(null); }}>
          <Plus className="h-4 w-4" /> New zone
        </button>
      </div>

      <ErrorNote message={error} />
      {notice && (
        <p role="status" className="rounded-lg bg-emerald-50 px-3 py-2 text-sm text-emerald-800 dark:bg-emerald-950/40 dark:text-emerald-300">
          {notice}
        </p>
      )}

      <div className="grid gap-6 lg:grid-cols-[320px_1fr]">
        <Panel title="Zones">
          {loading ? (
            <Loader2 className="h-5 w-5 animate-spin text-slate-400" />
          ) : zones.length === 0 ? (
            <p className="text-sm text-slate-500">No zones yet. Create one, or add a PIN code under Field team &amp; areas.</p>
          ) : (
            <ul className="space-y-2">
              {zones.map((z) => (
                <li key={z.id}>
                  <button
                    onClick={() => { setDraft(toDraft(z)); setTest(null); setNotice(null); }}
                    className={`w-full rounded-lg border px-3 py-2.5 text-left transition ${
                      draft?.id === z.id
                        ? "border-sky-500 bg-sky-50 dark:bg-sky-950/30"
                        : "border-slate-200 hover:bg-slate-50 dark:border-gray-800 dark:hover:bg-gray-800/60"
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-semibold text-slate-900 dark:text-white">{z.name}</span>
                      {!z.is_active ? <Pill tone="red">Off</Pill> : z.has_geofence ? <Pill tone="green">Fenced</Pill> : <Pill tone="amber">PIN only</Pill>}
                    </div>
                    <p className="mt-0.5 text-xs text-slate-500 dark:text-gray-400">
                      {z.code} · {z.pincodes.length} PIN code{z.pincodes.length === 1 ? "" : "s"}
                    </p>
                  </button>
                </li>
              ))}
            </ul>
          )}
        </Panel>

        {draft ? (
          <Panel
            title={draft.id ? `Edit ${draft.name || draft.code}` : "New zone"}
            actions={
              <button className={btnCls} onClick={save} disabled={saving}>
                {saving ? <Loader2 className="h-4 w-4 animate-spin" /> : <Save className="h-4 w-4" />} Save zone
              </button>
            }
          >
            <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
              <label className="text-sm">
                <span className="mb-1 block font-medium text-slate-700 dark:text-gray-300">Name</span>
                <input className={`${inputCls} w-full`} value={draft.name} onChange={(e) => update({ name: e.target.value })} placeholder="Bengaluru West" />
              </label>
              <label className="text-sm">
                <span className="mb-1 block font-medium text-slate-700 dark:text-gray-300">Code</span>
                <input
                  className={`${inputCls} w-full disabled:opacity-60`}
                  value={draft.code}
                  disabled={!!draft.id}
                  onChange={(e) => update({ code: e.target.value })}
                  placeholder="blr-west"
                  title={draft.id ? "The code links PIN codes, collectors and limits, so it can't change." : undefined}
                />
              </label>
              <label className="text-sm">
                <span className="mb-1 block font-medium text-slate-700 dark:text-gray-300">Collection fee (₹)</span>
                <input className={`${inputCls} w-full`} inputMode="decimal" value={draft.fee} onChange={(e) => update({ fee: e.target.value })} placeholder={feeRule ? `Site default: ${rupees(feeRule.default_fee_paise)}` : "Site default"} />
              </label>
              <label className="text-sm">
                <span className="mb-1 block font-medium text-slate-700 dark:text-gray-300">Lab for samples</span>
                <select className={`${inputCls} w-full`} value={draft.lab_center_id} onChange={(e) => update({ lab_center_id: e.target.value })}>
                  <option value="">Not set</option>
                  {centers.map((c) => (
                    <option key={c.id} value={c.id}>{c.name}</option>
                  ))}
                </select>
              </label>
            </div>

            <div className="mt-4 flex flex-wrap items-center gap-2">
              <span className="text-sm font-medium text-slate-700 dark:text-gray-300">Fence:</span>
              {(
                [
                  ["polygon", "Draw an area", Hexagon],
                  ["radius", "Radius", CircleDot],
                  ["none", "No fence (PIN codes only)", null],
                ] as const
              ).map(([kind, label, Icon]) => (
                <button
                  key={kind}
                  onClick={() => { update({ fence: kind }); setTesting(false); }}
                  className={`${kind === draft.fence && !testing ? btnCls : btnGhostCls}`}
                  aria-pressed={kind === draft.fence && !testing}
                >
                  {Icon ? <Icon className="h-4 w-4" /> : null} {label}
                </button>
              ))}
              <button onClick={() => setTesting((t) => !t)} className={testing ? btnCls : btnGhostCls} aria-pressed={testing}>
                <MousePointerClick className="h-4 w-4" /> Test an address
              </button>
              <label className="ml-auto inline-flex items-center gap-2 text-sm text-slate-700 dark:text-gray-300">
                <input type="checkbox" checked={draft.is_active} onChange={(e) => update({ is_active: e.target.checked })} />
                Zone is taking bookings
              </label>
            </div>

            <div className="mt-3 flex flex-wrap items-center gap-2 text-sm text-slate-600 dark:text-gray-400">
              {testing ? (
                <>
                  <span>PIN code</span>
                  <input className={`${inputCls} w-28`} value={testPin} onChange={(e) => setTestPin(e.target.value.replace(/\D/g, "").slice(0, 6))} placeholder="560040" />
                  <span>then click a point on the map. Save first to test unsaved changes.</span>
                </>
              ) : draft.fence === "polygon" ? (
                <>
                  <span>Click the map to add corners; drag a corner to move it; right-click a corner to remove it.</span>
                  <button className={btnGhostCls} disabled={!draft.polygon.length} onClick={() => update({ polygon: draft.polygon.slice(0, -1) })}>
                    <Undo2 className="h-4 w-4" /> Undo
                  </button>
                  <button className={btnGhostCls} disabled={!draft.polygon.length} onClick={() => update({ polygon: [] })}>
                    <Trash2 className="h-4 w-4" /> Clear
                  </button>
                  <span className="font-semibold">{draft.polygon.length} corners</span>
                </>
              ) : draft.fence === "radius" ? (
                <>
                  <span>Click the map to place the centre. Radius (km)</span>
                  <input className={`${inputCls} w-24`} inputMode="decimal" value={draft.radiusKm} onChange={(e) => update({ radiusKm: e.target.value })} />
                </>
              ) : (
                <span>Addresses are served by the PIN codes listed for this zone.</span>
              )}
            </div>

            {test && (
              <p className={`mt-3 rounded-lg px-3 py-2 text-sm ${test.ok ? "bg-emerald-50 text-emerald-800 dark:bg-emerald-950/40 dark:text-emerald-300" : "bg-red-50 text-red-700 dark:bg-red-950/40 dark:text-red-300"}`}>
                {test.text}
              </p>
            )}

            <div className="mt-3">
              <ZoneMap
                mode={testing ? "test" : draft.fence}
                polygon={draft.fence === "polygon" ? draft.polygon : []}
                center={draft.fence === "radius" ? draft.center : null}
                radiusKm={draft.fence === "radius" ? Number(draft.radiusKm) || null : null}
                others={others}
                testPoint={test}
                onPolygonChange={(polygon) => update({ polygon })}
                onCenterChange={(center) => update({ center })}
                onTestPoint={runTest}
              />
            </div>

            <div className="mt-4 grid gap-3 sm:grid-cols-2">
              <div className="text-sm">
                <p className="mb-1 font-medium text-slate-700 dark:text-gray-300">PIN codes in this zone</p>
                <p className="text-slate-600 dark:text-gray-400">
                  {draft.id ? zones.find((z) => z.id === draft.id)?.pincodes.join(", ") || "None yet" : "Save the zone first."}
                </p>
              </div>
              <label className="text-sm">
                <span className="mb-1 block font-medium text-slate-700 dark:text-gray-300">Notes for the team</span>
                <textarea className={`${inputCls} w-full`} rows={2} value={draft.notes} onChange={(e) => update({ notes: e.target.value })} />
              </label>
            </div>
            {draft.fee.trim() !== "" && Number(draft.fee) >= 0 ? (
              <p className="mt-2 text-xs text-slate-500">Patients in this zone pay {rupees(Math.round(Number(draft.fee) * 100))} for home collection unless a PIN code sets its own fee.</p>
            ) : feeRule ? (
              <p className="mt-2 text-xs text-slate-500">
                No fee set for this zone, so the site default applies: {feeRuleText(feeRule)}. Enter 0 to make home collection free here.
              </p>
            ) : null}
          </Panel>
        ) : (
          <Panel title="Select a zone">
            <p className="text-sm text-slate-600 dark:text-gray-400">Pick a zone on the left to draw its fence, or create a new one.</p>
          </Panel>
        )}
      </div>
    </div>
  );
}
