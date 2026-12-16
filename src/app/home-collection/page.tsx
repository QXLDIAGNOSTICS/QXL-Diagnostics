"use client";

import React, { useState, useEffect, useCallback, useRef } from "react";
import Link from "next/link";
import { Truck, Plus, Search, X, Check, MapPin, Calendar, Ban, Loader2 } from "lucide-react";
import { api, ApiError, type Booking, type HealthPackage, type TestCatalogItem } from "@/lib/api";
import PaginationBar from "@/components/admin/PaginationBar";

const PAYMENT_STYLES: Record<string, string> = {
  paid: "bg-emerald-50 text-emerald-700",
  unpaid: "bg-amber-50 text-amber-700",
  pending: "bg-amber-50 text-amber-700",
  failed: "bg-red-50 text-red-700",
  refunded: "bg-gray-100 text-gray-600",
  pay_on_visit: "bg-amber-50 text-amber-700",
  lab_billed: "bg-sky-50 text-sky-700",
};

/** Payment still owed before the booking can be marked completed (the
 * backend refuses it otherwise). Lab-billed referrals are invoiced to the lab. */
const paymentOwed = (b: Booking) =>
  !!b.amount_paise && b.payment_status !== "paid" && b.payment_status !== "lab_billed";

/** One package or test on the visit being scheduled. */
type VisitItem = { kind: "package" | "test"; id: string; name: string; price: number | null };

const STATUS_STYLES: Record<string, string> = {
  pending: "bg-orange-100 text-orange-700",
  confirmed: "bg-blue-100 text-blue-700",
  sample_collected: "bg-blue-100 text-blue-700",
  report_ready: "bg-purple-100 text-purple-700",
  completed: "bg-emerald-100 text-emerald-700",
  cancelled: "bg-red-100 text-red-700",
};

export default function HomeCollectionPage() {
  const [homeCollections, setHomeCollections] = useState<Booking[]>([]);
  const [totalCount, setTotalCount] = useState(0);
  const [packages, setPackages] = useState<HealthPackage[]>([]);
  const [tests, setTests] = useState<TestCatalogItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const [debouncedSearch, setDebouncedSearch] = useState("");
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);
  const [isModalOpen, setIsModalOpen] = useState(false);

  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [address, setAddress] = useState("");
  const [bookingType, setBookingType] = useState<"test" | "package">("package");
  const [selectedTestId, setSelectedTestId] = useState("");
  const [selectedPackageId, setSelectedPackageId] = useState("");
  const [items, setItems] = useState<VisitItem[]>([]);
  const [formError, setFormError] = useState<string | null>(null);
  // Bookings already saved for these details, so pressing Save again after a
  // partial failure only books what's still missing (never duplicates).
  const savedRef = useRef<{ key: string; byItem: Record<string, string> }>({ key: "", byItem: {} });
  const [date, setDate] = useState("");
  const [time, setTime] = useState("09:00 AM");

  useEffect(() => {
    const t = setTimeout(() => setDebouncedSearch(searchQuery.trim()), 300);
    return () => clearTimeout(t);
  }, [searchQuery]);

  useEffect(() => {
    setPage(1);
  }, [debouncedSearch, pageSize]);

  const refreshData = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [bookingsRes, packagesRes, testsRes] = await Promise.all([
        api.bookings.adminList({
          collection_type: "home",
          q: debouncedSearch || undefined,
          limit: pageSize,
          offset: (page - 1) * pageSize,
        }),
        api.packages.list(),
        api.tests.list(),
      ]);
      setHomeCollections(bookingsRes.items);
      setTotalCount(bookingsRes.count);
      setPackages(packagesRes);
      setTests(testsRes);
    } catch {
      setError("Failed to load home collections.");
    } finally {
      setLoading(false);
    }
  }, [debouncedSearch, page, pageSize]);

  useEffect(() => {
    refreshData();
  }, [refreshData]);

  const openAddModal = () => {
    setName("");
    setPhone("");
    setAddress("");
    setBookingType("package");
    setSelectedPackageId("");
    setSelectedTestId("");
    setItems([]);
    setFormError(null);
    savedRef.current = { key: "", byItem: {} };
    setDate(new Date().toISOString().split("T")[0]);
    setTime("09:00 AM");
    setIsModalOpen(true);
  };

  /** The package or test currently picked in the dropdown, if any. */
  const pickedItem = (): VisitItem | null => {
    if (bookingType === "package") {
      const p = packages.find((x) => x.id === selectedPackageId);
      return p ? { kind: "package", id: p.id, name: p.name, price: p.price } : null;
    }
    const t = tests.find((x) => x.id === selectedTestId);
    return t ? { kind: "test", id: t.id, name: t.name, price: t.price } : null;
  };

  const addPicked = () => {
    const item = pickedItem();
    if (!item) return;
    setItems((cur) => (cur.some((i) => i.kind === item.kind && i.id === item.id) ? cur : [...cur, item]));
    setSelectedPackageId("");
    setSelectedTestId("");
    setFormError(null);
  };

  const removeItem = (item: VisitItem) => setItems((cur) => cur.filter((i) => !(i.kind === item.kind && i.id === item.id)));

  const total = items.reduce((sum, i) => sum + (i.price || 0), 0);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name || !phone || !address || !date || !time) return;
    // Something picked but not yet added counts too.
    const picked = pickedItem();
    const toBook = picked && !items.some((i) => i.kind === picked.kind && i.id === picked.id) ? [...items, picked] : items;
    if (toBook.length === 0) {
      setFormError("Add at least one test or package.");
      return;
    }
    if (toBook !== items) setItems(toBook);

    setSaving(true);
    setFormError(null);
    const key = [name.trim(), phone.trim(), address.trim(), date, time.trim()].join("|");
    if (savedRef.current.key !== key) savedRef.current = { key, byItem: {} };
    const saved = savedRef.current.byItem;
    const failures: string[] = [];
    // One booking per item in the same slot: the backend treats several tests
    // for the same phone in one slot as one appointment.
    for (const item of toBook) {
      const itemKey = `${item.kind}:${item.id}`;
      if (saved[itemKey]) continue;
      try {
        const booking = await api.bookings.create({
          patient_name: name,
          patient_phone: phone,
          package_id: item.kind === "package" ? item.id : null,
          test_id: item.kind === "test" ? item.id : null,
          collection_type: "home",
          collection_address: address,
          preferred_date: date,
          preferred_time: time,
        });
        saved[itemKey] = booking.id;
      } catch (err) {
        failures.push(`${item.name}: ${err instanceof ApiError ? err.message : "couldn't be booked"}`);
      }
    }
    setSaving(false);
    if (failures.length > 0) {
      const done = toBook.length - failures.length;
      setFormError(
        `${done > 0 ? `${done} of ${toBook.length} booked. ` : ""}Not booked: ${failures.join(" · ")}. Fix it and press Save again; booked items won't be repeated.`
      );
      await refreshData();
      return;
    }
    savedRef.current = { key: "", byItem: {} };
    setIsModalOpen(false);
    await refreshData();
  };

  const updateStatus = async (hc: Booking, nextStatus: string) => {
    if (nextStatus === "completed" && paymentOwed(hc)) {
      setError(
        `${hc.patient_name}'s collection can't be marked completed while payment is ${(hc.payment_status || "unpaid").replace(/_/g, " ")}. Collect the payment first.`
      );
      return;
    }
    setError(null);
    try {
      await api.bookings.updateStatus(hc.id, nextStatus);
      await refreshData();
    } catch (err) {
      setError(
        err instanceof ApiError
          ? err.message
          : `Couldn't mark ${hc.patient_name}'s collection as ${nextStatus}. Check your connection and try again.`
      );
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h2 className="text-2xl font-bold text-gray-900 dark:text-white flex items-center gap-2">
            <Truck className="w-6 h-6 text-sky-600 dark:text-sky-400" />
            Home Collections
          </h2>
          <p className="text-gray-500 dark:text-gray-400 mt-1">
            Coordinate phlebotomist visits, sample collections, patient addresses, and update processing
            statuses.
          </p>
        </div>

        <button
          onClick={openAddModal}
          className="px-4 py-2 bg-sky-600 hover:bg-sky-700 text-white rounded-lg transition-colors flex items-center gap-2 text-sm font-medium shadow-sm cursor-pointer"
        >
          <Plus className="w-4 h-4" />
          Schedule collection
        </button>
      </div>

      {error && (
        <div
          role="alert"
          className="p-3 rounded-lg bg-red-50 dark:bg-red-950/20 border border-red-200 dark:border-red-900 text-red-600 dark:text-red-400 text-sm flex items-start justify-between gap-3"
        >
          <span>{error}</span>
          <button
            type="button"
            onClick={() => setError(null)}
            className="shrink-0 p-0.5 rounded hover:bg-red-100 dark:hover:bg-red-900/40 cursor-pointer"
            aria-label="Dismiss"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      <div className="bg-white dark:bg-gray-900 rounded-2xl border border-gray-150 dark:border-gray-800 shadow-sm overflow-hidden">
        <div className="p-4 border-b border-gray-100 dark:border-gray-800 flex items-center justify-between">
          <div className="relative max-w-sm w-full">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
            <input
              type="text"
              placeholder="Search address or patient..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full pl-9 pr-4 py-2 text-sm bg-gray-50 dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-lg focus:outline-none focus:ring-2 focus:ring-sky-500 transition-all text-slate-800 dark:text-slate-100"
            />
          </div>
          <div className="text-sm text-gray-500 dark:text-gray-400">{totalCount} scheduled visits</div>
        </div>

        {loading ? (
          <div className="p-12 flex items-center justify-center text-gray-400">
            <Loader2 className="w-6 h-6 animate-spin" />
          </div>
        ) : homeCollections.length === 0 ? (
          <div className="p-12 text-center flex flex-col items-center justify-center">
            <Truck className="w-12 h-12 text-gray-300 mb-3" />
            <h3 className="text-base font-semibold text-gray-955 dark:text-white">No collections scheduled</h3>
            <p className="text-sm text-gray-500 max-w-xs mt-1 mb-4">Add your home visits coordinator data here.</p>
            <button
              onClick={openAddModal}
              className="px-4 py-2 bg-sky-600 hover:bg-sky-700 text-white text-xs font-bold rounded-lg cursor-pointer"
            >
              Schedule First Visit
            </button>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-slate-800 dark:text-slate-200">
              <thead>
                <tr className="bg-slate-50/50 dark:bg-slate-950/20 text-gray-400 uppercase text-[10px] font-black tracking-wider border-b border-gray-100 dark:border-gray-800">
                  <th className="px-6 py-4">Patient & Phone</th>
                  <th className="px-6 py-4">Visit Address</th>
                  <th className="px-6 py-4">Required Test/Package</th>
                  <th className="px-6 py-4">Payment</th>
                  <th className="px-6 py-4">Schedule Date</th>
                  <th className="px-6 py-4">Collection Status</th>
                  <th className="px-6 py-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100 dark:divide-gray-800 text-xs">
                {homeCollections.map((hc) => (
                  <tr key={hc.id} className="hover:bg-slate-50/50 dark:hover:bg-slate-950/10">
                    <td className="px-6 py-4 font-extrabold text-slate-900 dark:text-white">
                      <div>{hc.patient_name}</div>
                      <div className="text-[10px] text-gray-450 dark:text-gray-500 mt-0.5">{hc.patient_phone}</div>
                    </td>
                    <td className="px-6 py-4 font-medium text-slate-650 dark:text-slate-300">
                      <div className="flex items-center gap-1.5 max-w-[200px] truncate">
                        <MapPin className="w-3.5 h-3.5 text-gray-400 shrink-0" />
                        {hc.collection_address || "—"}
                      </div>
                    </td>
                    <td className="px-6 py-4 font-bold text-sky-650 dark:text-sky-400">
                      <div>{hc.test_name || "—"}</div>
                      <div className="text-[9px] font-black uppercase tracking-wider text-gray-400 mt-0.5">
                        {hc.package_id ? "Package" : "Test"}
                      </div>
                    </td>
                    <td className="px-6 py-4">
                      <span
                        className={`px-2.5 py-0.5 rounded-full text-[9px] font-black uppercase ${
                          PAYMENT_STYLES[hc.payment_status] || "bg-gray-100 text-gray-700"
                        }`}
                      >
                        {(hc.payment_status || "unpaid").replace(/_/g, " ")}
                      </span>
                      {hc.amount_paise ? (
                        <div className="text-[11px] font-bold text-slate-700 dark:text-slate-300 mt-1">
                          ₹{(hc.amount_paise / 100).toLocaleString("en-IN")}
                        </div>
                      ) : null}
                    </td>
                    <td className="px-6 py-4 font-medium flex items-center gap-1.5 mt-2">
                      <Calendar className="w-3.5 h-3.5 text-gray-400" />
                      {hc.preferred_date || "—"}
                    </td>
                    <td className="px-6 py-4">
                      <span
                        className={`px-2.5 py-0.5 rounded-full text-[9px] font-black uppercase ${
                          STATUS_STYLES[hc.status] || "bg-gray-100 text-gray-700"
                        }`}
                      >
                        {hc.status.replace("_", " ")}
                      </span>
                    </td>
                    <td className="px-6 py-4 text-right flex items-center justify-end gap-1.5 mt-1.5">
                      {hc.visit_id && hc.status !== "completed" && hc.status !== "cancelled" && (
                        // Collect visits move through the collector app and Dispatch;
                        // completing or cancelling them here would skip those steps.
                        <Link
                          href={`/collect/dispatch?visit=${hc.visit_id}${hc.preferred_date ? `&date=${hc.preferred_date}` : ""}`}
                          className="px-2 py-1 text-xs font-semibold text-sky-700 hover:bg-sky-50 dark:text-sky-400 dark:hover:bg-sky-950/30 rounded-md"
                          title="This visit is run from Dispatch"
                        >
                          Open in Dispatch
                        </Link>
                      )}
                      {!hc.visit_id && hc.status !== "completed" && hc.status !== "cancelled" && (
                        <button
                          onClick={() => updateStatus(hc, "completed")}
                          disabled={paymentOwed(hc)}
                          className="p-1.5 text-emerald-600 hover:bg-emerald-50 rounded-md cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed disabled:hover:bg-transparent"
                          title={
                            paymentOwed(hc)
                              ? `Collect payment before completing (payment is ${(hc.payment_status || "unpaid").replace(/_/g, " ")})`
                              : "Complete collection"
                          }
                        >
                          <Check className="w-4 h-4" />
                        </button>
                      )}
                      {!hc.visit_id && hc.status !== "completed" && hc.status !== "cancelled" && (
                        <button
                          onClick={() => updateStatus(hc, "cancelled")}
                          className="p-1.5 text-slate-400 hover:text-red-650 hover:bg-red-50 rounded-md cursor-pointer"
                          title="Cancel collection"
                        >
                          <Ban className="w-4 h-4" />
                        </button>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
        <PaginationBar
          page={page}
          pageSize={pageSize}
          total={totalCount}
          onPageChange={setPage}
          onPageSizeChange={setPageSize}
          disabled={loading}
        />
      </div>

      {isModalOpen && (
        <div className="fixed inset-0 bg-black/55 backdrop-blur-xs flex items-center justify-center p-4 z-50 animate-in fade-in duration-200">
          <div className="bg-white dark:bg-gray-900 rounded-2xl max-w-md w-full max-h-[92vh] overflow-y-auto shadow-2xl border border-gray-150 dark:border-gray-800">
            <div className="p-6 border-b border-gray-100 dark:border-gray-800 flex items-center justify-between">
              <h3 className="text-base font-bold text-gray-900 dark:text-white">Schedule collection details</h3>
              <button onClick={() => setIsModalOpen(false)} className="p-2 text-gray-400 hover:text-gray-650 rounded-lg">
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSave} className="p-6 space-y-4">
              <div>
                <label className="block text-xs font-bold text-gray-700 dark:text-gray-300 mb-1">Patient Name</label>
                <input
                  type="text"
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Karan Johar"
                  className="w-full px-3.5 py-2.5 text-sm bg-gray-50 dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-lg text-slate-800 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-sky-500"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-gray-700 dark:text-gray-300 mb-1">Contact Phone</label>
                <input
                  type="tel"
                  required
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder="9911882277"
                  className="w-full px-3.5 py-2.5 text-sm bg-gray-50 dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-lg text-slate-800 dark:text-slate-100 focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-gray-700 dark:text-gray-300 mb-1">Full Home Address</label>
                <input
                  type="text"
                  required
                  value={address}
                  onChange={(e) => setAddress(e.target.value)}
                  placeholder="Flat 402, Oakwood Apts, Indiranagar, Bengaluru"
                  className="w-full px-3.5 py-2.5 text-sm bg-gray-50 dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-lg text-slate-800 dark:text-slate-100 focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-gray-700 dark:text-gray-300 mb-1">Tests and packages</label>
                <div className="flex gap-2 mb-2">
                  {(["package", "test"] as const).map((kind) => (
                    <button
                      key={kind}
                      type="button"
                      onClick={() => setBookingType(kind)}
                      aria-pressed={bookingType === kind}
                      className={`flex-1 px-3 py-2 text-xs font-bold rounded-lg cursor-pointer ${
                        bookingType === kind
                          ? "bg-sky-600 text-white"
                          : "bg-gray-50 dark:bg-gray-800 text-gray-600 dark:text-gray-300"
                      }`}
                    >
                      {kind === "package" ? "Health Package" : "Individual Test"}
                    </button>
                  ))}
                </div>
                <div className="flex gap-2">
                  {bookingType === "package" ? (
                    <select
                      aria-label="Package to add"
                      value={selectedPackageId}
                      onChange={(e) => setSelectedPackageId(e.target.value)}
                      className="min-w-0 flex-1 px-3.5 py-2.5 text-sm bg-gray-50 dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-lg text-slate-800 dark:text-slate-100 focus:outline-none"
                    >
                      <option value="">Select a package…</option>
                      {packages.map((p) => (
                        <option key={p.id} value={p.id} disabled={items.some((i) => i.kind === "package" && i.id === p.id)}>
                          {p.name} — ₹{p.price}
                        </option>
                      ))}
                    </select>
                  ) : (
                    <select
                      aria-label="Test to add"
                      value={selectedTestId}
                      onChange={(e) => setSelectedTestId(e.target.value)}
                      className="min-w-0 flex-1 px-3.5 py-2.5 text-sm bg-gray-50 dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-lg text-slate-800 dark:text-slate-100 focus:outline-none"
                    >
                      <option value="">Select a test…</option>
                      {tests.map((t) => (
                        <option key={t.id} value={t.id} disabled={items.some((i) => i.kind === "test" && i.id === t.id)}>
                          {t.name}
                          {t.price ? ` — ₹${t.price}` : ""}
                        </option>
                      ))}
                    </select>
                  )}
                  <button
                    type="button"
                    onClick={addPicked}
                    disabled={bookingType === "package" ? !selectedPackageId : !selectedTestId}
                    className="shrink-0 inline-flex items-center gap-1 px-3 py-2 text-xs font-bold rounded-lg bg-sky-50 text-sky-700 hover:bg-sky-100 disabled:opacity-50 dark:bg-sky-950/40 dark:text-sky-300 cursor-pointer disabled:cursor-not-allowed"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    Add
                  </button>
                </div>
                {items.length > 0 ? (
                  <ul className="mt-3 divide-y divide-gray-100 dark:divide-gray-800 rounded-lg border border-gray-150 dark:border-gray-800">
                    {items.map((item) => (
                      <li key={`${item.kind}:${item.id}`} className="flex items-center gap-2 px-3 py-2 text-xs">
                        <span className="rounded bg-gray-100 dark:bg-gray-800 px-1.5 py-0.5 text-[10px] font-bold text-gray-500 dark:text-gray-400">
                          {item.kind === "package" ? "Package" : "Test"}
                        </span>
                        <span className="min-w-0 flex-1 truncate font-semibold text-slate-800 dark:text-slate-100" title={item.name}>
                          {item.name}
                        </span>
                        <span className="text-slate-600 dark:text-slate-300">{item.price ? `₹${item.price}` : "—"}</span>
                        <button
                          type="button"
                          onClick={() => removeItem(item)}
                          aria-label={`Remove ${item.name}`}
                          className="p-1 text-gray-400 hover:text-red-600 rounded cursor-pointer"
                        >
                          <X className="w-3.5 h-3.5" />
                        </button>
                      </li>
                    ))}
                    <li className="flex justify-between px-3 py-2 text-xs font-bold text-slate-900 dark:text-white">
                      <span>
                        {items.length} item{items.length === 1 ? "" : "s"}
                      </span>
                      <span>₹{total.toLocaleString("en-IN")}</span>
                    </li>
                  </ul>
                ) : (
                  <p className="mt-2 text-xs text-gray-500 dark:text-gray-400">Pick a package or test and press Add. Add as many as the patient needs.</p>
                )}
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold text-gray-700 dark:text-gray-300 mb-1">Visit Date</label>
                  <input
                    type="date"
                    required
                    value={date}
                    onChange={(e) => setDate(e.target.value)}
                    className="w-full px-3.5 py-2.5 text-sm bg-gray-50 dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-lg text-slate-800 dark:text-slate-100 focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-gray-700 dark:text-gray-300 mb-1">Visit Time</label>
                  <input
                    type="text"
                    required
                    value={time}
                    onChange={(e) => setTime(e.target.value)}
                    placeholder="9:00 AM"
                    className="w-full px-3.5 py-2.5 text-sm bg-gray-50 dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-lg text-slate-800 dark:text-slate-100 focus:outline-none"
                  />
                </div>
              </div>

              {formError && (
                <p role="alert" className="rounded-lg bg-red-50 dark:bg-red-950/30 px-3 py-2 text-xs text-red-700 dark:text-red-300">
                  {formError}
                </p>
              )}

              <div className="pt-4 flex justify-end gap-3 border-t border-gray-100 dark:border-gray-800">
                <button
                  type="button"
                  onClick={() => setIsModalOpen(false)}
                  className="px-4 py-2 bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-700 text-gray-700 dark:text-gray-300 rounded-lg hover:bg-gray-50 text-xs font-medium cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="px-5 py-2 bg-sky-600 hover:bg-sky-700 disabled:opacity-60 text-white rounded-lg text-xs font-medium shadow-sm cursor-pointer flex items-center gap-2"
                >
                  {saving && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                  {items.length > 1 ? `Save ${items.length} bookings` : "Save Schedule"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
