"use client";

import React, { useCallback, useEffect, useState } from "react";
import { KeyRound, Loader2, Power, UserPlus } from "lucide-react";
import { collectApi, type Dispatcher } from "@/lib/collectApi";
import { btnCls, btnGhostCls, Drawer, ErrorNote, errorText, inputCls, Panel, Pill } from "@/components/collect/ui";
import { CredentialsDialog } from "@/components/collect/FieldStaff";

/**
 * Dispatcher logins for the admin portal. They have no field profile, so they
 * are never offered as collectors. Administrators only.
 */
export function DispatchersPanel({ currentUserId }: { currentUserId?: string }) {
  const [rows, setRows] = useState<Dispatcher[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [creating, setCreating] = useState(false);
  const [credentials, setCredentials] = useState<{ name: string; login: string; password: string } | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      setRows(await collectApi.dispatchers());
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

  const label = (d: Dispatcher) => d.name || d.phone;

  const reset = async (d: Dispatcher) => {
    if (!window.confirm(`Issue a new temporary password for ${label(d)}? They are signed out everywhere.`)) return;
    setBusyId(d.user_id);
    setError(null);
    try {
      const r = await collectApi.resetDispatcherPassword(d.user_id);
      setCredentials({ name: label(d), login: d.email || d.phone, password: r.temporary_password });
      load();
    } catch (e) {
      setError(errorText(e));
    } finally {
      setBusyId(null);
    }
  };

  const toggle = async (d: Dispatcher) => {
    const disabling = d.account_active !== false;
    let reason: string | undefined;
    if (disabling) {
      const r = window.prompt(`Disable ${label(d)}'s login? They are signed out at once. Reason:`);
      if (r === null) return;
      reason = r || undefined;
    }
    setBusyId(d.user_id);
    setError(null);
    try {
      await collectApi.setDispatcherStatus(d.user_id, !disabling, reason);
      load();
    } catch (e) {
      setError(errorText(e));
    } finally {
      setBusyId(null);
    }
  };

  return (
    <Panel
      title="Dispatchers"
      actions={
        <button className={btnCls} onClick={() => setCreating(true)}>
          <UserPlus className="h-4 w-4" /> Add dispatcher
        </button>
      }
    >
      <p className="mb-3 text-xs text-slate-500">
        Dispatchers sign in to this admin portal to assign visits and watch the live map. They get a one-time temporary
        password and set their own at first sign-in.
      </p>
      <ErrorNote message={error} />
      {loading ? (
        <Loader2 className="mx-auto h-5 w-5 animate-spin text-slate-400" />
      ) : rows.length === 0 ? (
        <p className="text-sm text-slate-500">No dispatchers yet.</p>
      ) : (
        <ul className="divide-y divide-slate-100 dark:divide-gray-800">
          {rows.map((d) => (
            <li key={d.user_id} className="flex flex-wrap items-center justify-between gap-3 py-2.5">
              <div className="min-w-0">
                <div className="font-semibold text-slate-900 dark:text-white">{label(d)}</div>
                <div className="text-xs text-slate-500">
                  {d.phone}
                  {d.email ? ` · ${d.email}` : ""}
                </div>
              </div>
              <div className="flex flex-wrap items-center gap-1.5">
                {d.account_active === false ? <Pill tone="red">Login disabled</Pill> : <Pill tone="green">Active</Pill>}
                {d.must_change_password && d.account_active !== false && <Pill tone="amber">Awaiting first sign-in</Pill>}
                {d.locked && <Pill tone="red">Locked (wrong passwords)</Pill>}
                <button
                  className={btnGhostCls}
                  disabled={busyId !== null || d.account_active === false}
                  onClick={() => reset(d)}
                  aria-label={`New temporary password for ${label(d)}`}
                  title="New temporary password (also unlocks)"
                >
                  <KeyRound className="h-4 w-4" />
                </button>
                <button
                  className={btnGhostCls}
                  disabled={busyId !== null || d.user_id === currentUserId}
                  onClick={() => toggle(d)}
                  aria-label={`${d.account_active === false ? "Enable" : "Disable"} ${label(d)}`}
                  title={d.account_active === false ? "Enable login" : "Disable login"}
                >
                  {busyId === d.user_id ? <Loader2 className="h-4 w-4 animate-spin" /> : <Power className="h-4 w-4" />}
                </button>
              </div>
            </li>
          ))}
        </ul>
      )}

      {creating && (
        <NewDispatcherDrawer
          onClose={() => setCreating(false)}
          onCreated={(d, password) => {
            setCreating(false);
            setCredentials({ name: label(d), login: d.email || d.phone, password });
            load();
          }}
        />
      )}
      {credentials && (
        <CredentialsDialog {...credentials} app="QXL Admin" onClose={() => setCredentials(null)} />
      )}
    </Panel>
  );
}

function NewDispatcherDrawer({
  onClose,
  onCreated,
}: {
  onClose: () => void;
  onCreated: (d: Dispatcher, temporaryPassword: string) => void;
}) {
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [email, setEmail] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (name.trim().length < 2) return setError("Enter the person's full name.");
    if (!/^\+?\d[\d\s-]{9,14}$/.test(phone.trim())) return setError("Enter a valid mobile number.");
    if (!/^\S+@\S+\.\S+$/.test(email.trim())) return setError("Enter a valid email — the second reset code goes there.");
    setBusy(true);
    setError(null);
    try {
      const r = await collectApi.createDispatcher({ name: name.trim(), phone: phone.trim(), email: email.trim() });
      onCreated(r.member, r.temporary_password);
    } catch (err) {
      setError(errorText(err));
    } finally {
      setBusy(false);
    }
  };

  return (
    <Drawer open title="Add dispatcher" onClose={onClose}>
      <form onSubmit={submit} className="space-y-4">
        <label className="flex flex-col gap-1 text-sm">
          <span className="text-xs font-semibold uppercase text-slate-500">Full name</span>
          <input className={inputCls} value={name} onChange={(e) => setName(e.target.value)} autoComplete="off" />
        </label>
        <label className="flex flex-col gap-1 text-sm">
          <span className="text-xs font-semibold uppercase text-slate-500">Mobile number</span>
          <input className={inputCls} value={phone} onChange={(e) => setPhone(e.target.value)} inputMode="tel" placeholder="10-digit mobile" />
          <span className="text-xs text-slate-500">Sign-in codes go here.</span>
        </label>
        <label className="flex flex-col gap-1 text-sm">
          <span className="text-xs font-semibold uppercase text-slate-500">Email</span>
          <input className={inputCls} value={email} onChange={(e) => setEmail(e.target.value)} type="email" />
          <span className="text-xs text-slate-500">The second password-reset code goes here.</span>
        </label>
        <ErrorNote message={error} />
        <div className="flex gap-2">
          <button type="submit" className={btnCls} disabled={busy}>
            {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : <UserPlus className="h-4 w-4" />} Create login
          </button>
          <button type="button" className={btnGhostCls} onClick={onClose}>
            Cancel
          </button>
        </div>
      </form>
    </Drawer>
  );
}
