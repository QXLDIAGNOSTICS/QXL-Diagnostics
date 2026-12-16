// QXL Collect operations API (dispatch, collectors, lab, reports, metrics).
// Mirrors qxl-backend/app/api/v1/endpoints/collect_ops.py — see
// qxl-backend/docs/COLLECT.md for the status machines.

import { request } from "@/lib/api";

const get = <T>(path: string) => request<T>(path);
const post = <T>(path: string, body?: unknown) =>
  request<T>(path, {
    method: "POST",
    body: body instanceof FormData ? body : body !== undefined ? JSON.stringify(body) : undefined,
  });
const put = <T>(path: string, body: unknown) => request<T>(path, { method: "PUT", body: JSON.stringify(body) });
const del = <T>(path: string) => request<T>(path, { method: "DELETE" });
const patch = <T>(path: string, body: unknown) => request<T>(path, { method: "PATCH", body: JSON.stringify(body) });

const qs = (params: Record<string, string | number | boolean | undefined | null>) => {
  const s = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v !== undefined && v !== null && v !== "") s.set(k, String(v));
  });
  const out = s.toString();
  return out ? `?${out}` : "";
};

export interface QueueJob {
  id: string;
  reference: string;
  kind: "initial" | "recollection";
  status: string;
  is_delayed: boolean;
  collector_id: string | null;
  collector_name: string | null;
  assigned_at: string | null;
  acknowledged_at: string | null;
  last_location_at: string | null;
}

export interface QueueVisit {
  id: string;
  reference: string;
  status: string;
  payment_mode: "online" | "pay_on_visit" | "lab_billed";
  patient_name: string;
  patient_phone: string;
  pincode: string;
  locality: string;
  zone: string;
  address: string;
  lat: number | null;
  lng: number | null;
  slot_date: string;
  slot_label: string;
  tests: string[];
  total_paise: number;
  source?: string;
  referral_lab_id?: string | null;
  referral_lab_name?: string | null;
  job: QueueJob | null;
}

/** Set on visits a partner lab referred to QXL. */
export interface ReferralTag {
  lab_id: string;
  lab_name: string | null;
  lab_phone: string | null;
  contact_name: string | null;
  mode: "pickup" | "dropoff";
  lab_patient_ref: string | null;
}

export interface VisitDetail {
  id: string;
  reference: string;
  status: string;
  stage: string;
  payment_mode: string;
  payment_status: string;
  total_paise: number;
  collection_fee_paise: number;
  patient: { name: string; date_of_birth: string | null; gender: string | null; phone: string };
  address: { line: string; lat: number | null; lng: number | null; instructions: string | null; pincode: string };
  slot_date: string;
  slot_label: string;
  job: {
    id: string;
    reference: string;
    kind: string;
    status: string;
    outcome_reason: string | null;
    arrival_distance_m: number | null;
    arrival_note: string | null;
  } | null;
  collector: { name: string; employee_code: string; phone: string | null } | null;
  tests: { booking_id: string; name: string; lab_status: string; payment_status: string }[];
  specimens: { barcode: string | null; container_type: string; status: string; collected_at: string; decision_reason: string | null }[];
  reports: { id: string; title: string; version: number; status: string; released_at: string | null }[];
  timeline: { event: string; status: string | null; at: string; details: Record<string, unknown> | null }[];
  // Manual assignment: every active collector with their load that day.
  candidates: Candidate[];
  trip: Trip | null;
  referral?: ReferralTag | null;
  visit_payments: { id: string; amount_paise: number; mode: string; reference: string | null; at: string; reconciled_at: string | null }[];
}

export interface Candidate {
  user_id: string;
  display_name: string;
  employee_code: string;
  zone: string;
  on_duty: boolean;
  jobs_that_day: number;
  jobs_in_slot: number;
  max_daily_jobs: number;
  distance_m: number | null;
  is_current: boolean;
  problems: string[];
}

/** One leg of a collection trip, with time spent against the expected time. */
export interface TripLeg {
  key: "to_patient" | "at_door" | "handover";
  label: string;
  started_at: string | null;
  ended_at: string | null;
  running: boolean;
  done: boolean;
  spent_min: number | null;
  expected_min: number | null;
  buffer_min: number | null;
  speed_kmh: number | null;
  estimated: boolean;
  km: number | null;
}

export interface Trip {
  job_id: string;
  stage: "not_started" | "to_patient" | "at_door" | "handover" | "done";
  started_at: string | null;
  km_travelled: number;
  spent_min: number | null;
  expected_min: number;
  delta_min: number | null;
  late: boolean;
  /** Still open 12+ hours after it started: never closed in the app. */
  stale?: boolean;
  legs: TripLeg[];
}

export interface TripTotals {
  km_travelled: number;
  spent_min: number;
  expected_min: number;
  trips_done: number;
  trips_running: number;
  late_trips: number;
  stuck_trips?: number;
}

export interface WorkloadRow {
  user_id: string;
  display_name: string;
  employee_code: string;
  zone: string;
  on_duty: boolean;
  max_daily_jobs: number;
  assigned: number;
  to_do: number;
  active: number;
  collected: number;
  unsuccessful: number;
  slots: Record<string, number>;
  trips: TripTotals;
}

export interface Collector {
  user_id: string;
  role: string | null;
  employee_code: string;
  display_name: string;
  phone: string | null;
  zone: string;
  shift_start: string;
  shift_end: string;
  working_days: number[];
  competencies: string[];
  qualification: string | null;
  max_daily_jobs: number;
  is_active: boolean;
  on_duty: boolean;
  jobs_today: number;
  last_location: { lat: number; lng: number; at: string } | null;
  /** Today's trips (live map only). */
  today?: TripTotals;
  photo_url: string | null;
  // Login account (from the user record).
  email?: string | null;
  login_phone?: string;
  date_of_birth?: string | null;
  account_active?: boolean;
  must_change_password?: boolean;
  password_changed_at?: string | null;
  locked?: boolean;
}

/** An admin-portal dispatcher login (no field profile). */
export interface Dispatcher {
  user_id: string;
  name: string | null;
  phone: string;
  email: string | null;
  account_active: boolean;
  must_change_password: boolean;
  locked: boolean;
}

export interface FieldStaffCreate {
  role: "collector" | "courier";
  name: string;
  phone: string;
  email: string;
  date_of_birth?: string | null;
  employee_code: string;
  zone?: string;
  shift_start?: string;
  shift_end?: string;
  working_days?: number[];
  competencies?: string[];
  qualification?: string | null;
  max_daily_jobs?: number;
}

export interface FieldUser {
  id: string;
  name: string | null;
  phone: string;
  role: string;
  has_profile: boolean;
}

/** Site-wide home collection fee used when neither the PIN code nor its zone sets one. */
export interface FeeRule {
  default_fee_paise: number;
  free_above_paise: number | null;
}

export interface ServiceZone {
  id: string;
  code: string;
  name: string;
  is_active: boolean;
  /** [[lat, lng], ...] */
  polygon: [number, number][] | null;
  center_lat: number | null;
  center_lng: number | null;
  radius_km: number | null;
  collection_fee_paise: number | null;
  lab_center_id: string | null;
  notes: string | null;
  has_geofence: boolean;
  pincodes: string[];
}

export type ZoneInput = Partial<Omit<ServiceZone, "id" | "has_geofence" | "pincodes">>;

export interface SlotRule {
  id: string;
  scope: "home" | "centre";
  zone: string | null;
  center_id: string | null;
  rule_date: string | null;
  /** 0 = Monday … 6 = Sunday */
  weekday: number | null;
  slot_label: string | null;
  capacity: number;
  note: string | null;
}

export type SlotRuleInput = Omit<SlotRule, "id">;

export interface SlotBoardRow {
  label: string;
  capacity: number;
  booked: number;
  remaining: number;
  source: "rule" | "collectors" | "default";
  rule_id: string | null;
  rule_level: string | null;
  collectors_on_shift?: number;
  past?: boolean;
}

export interface SlotConfig {
  slots: string[];
  centre_default_per_slot: number;
  visits_per_collector_per_slot: number;
  home_default_per_slot: number;
  payment_hold_minutes: number;
}

export interface ServiceArea {
  id: string;
  pincode: string;
  locality: string | null;
  zone: string;
  is_active: boolean;
  collection_fee_paise: number | null;
  lab_center_id: string | null;
}

export interface Alert {
  type: string;
  severity: "high" | "medium" | "low";
  visit_id?: string;
  reference?: string;
  job_id?: string;
  slot_date?: string;
  slot_label?: string;
  patient_name?: string;
  barcode?: string;
  note?: string | null;
  minutes?: number;
  distance_m?: number | null;
}

export interface LiveJob {
  job_id: string;
  reference: string;
  visit_id: string;
  visit_reference: string;
  status: string;
  collector_name: string | null;
  destination: { lat: number | null; lng: number | null; address: string };
  slot_label: string;
  slot_date: string;
  location: { lat: number; lng: number; at: string } | null;
  last_seen_at: string | null;
  is_delayed: boolean;
  /** en_route / arrived / … or "handover" while carrying samples to the lab. */
  stage: string;
  trip: Trip | null;
}

export interface ManifestView {
  id: string;
  reference: string;
  status: string;
  custodian: { name: string; employee_code: string } | null;
  destination: { id: string; name: string } | null;
  container_ref: string | null;
  seal_intact: boolean | null;
  temperature_note: string | null;
  dispatched_at: string | null;
  received_at: string | null;
  created_at: string;
  specimens: { barcode: string; status: string; container_type: string; visit_id: string; collected_at: string }[];
}

export interface SpecimenView {
  barcode: string;
  status: string;
  container_type: string;
  sample_type: string | null;
  volume_ml: number | null;
  observations: string | null;
  collected_at: string;
  received_at: string | null;
  decision_reason: string | null;
  decision_notes: string | null;
  visit: { id: string; reference: string; patient_name: string; patient_dob: string | null; patient_gender: string | null };
  referral?: ReferralTag | null;
  tests: { booking_id: string; name: string; lab_status: string; lis_accession: string | null }[];
  manifest: { id: string; reference: string; status: string; seal_intact: boolean | null; temperature_note: string | null } | null;
  history: { event: string; from: string | null; to: string | null; at: string; actor_role: string | null; details: Record<string, unknown> | null }[];
}

export interface WorklistItem {
  booking_id: string;
  visit_id: string;
  visit_reference: string | null;
  test: string;
  patient_name: string;
  lab_status: string;
  lis_accession: string | null;
  updated_at: string;
}

export interface LabReport {
  id: string;
  reference: string;
  visit_id: string;
  title: string;
  version: number;
  status: string;
  is_partial: boolean;
  booking_ids: string[];
  lis_accession: string | null;
  authorized_by_name: string | null;
  authorized_at: string | null;
  released_at: string | null;
  supersedes_id: string | null;
  amendment_note: string | null;
  created_at: string;
}

export interface LisTask {
  id: string;
  kind: string;
  entity_id: string;
  status: string;
  attempts: number;
  last_error: string | null;
  next_attempt_at: string | null;
  created_at: string;
}

export interface MetricsSummary {
  count: number;
  median_minutes: number | null;
  max_minutes: number | null;
}

export interface Metrics {
  range: { from: string; to: string };
  bookings: { visits: number; by_status: Record<string, number>; by_source: Record<string, number>; by_zone: Record<string, number>; tests: number; conversion_paid_or_confirmed_pct: number | null };
  revenue: { online_verified_paise: number; collected_at_visit_paise: number; unreconciled_at_visit_paise: number; pay_on_visit_outstanding_paise: number; refunded_paise: number };
  field: {
    job_outcomes: Record<string, number>;
    assign_to_acknowledge: MetricsSummary;
    travel_time: MetricsSummary;
    time_at_patient: MetricsSummary;
    recollections: number;
    collectors: { collector_id: string; name: string; assigned: number; collected: number; partial: number; unsuccessful: number }[];
  };
  transport: { collection_to_lab_receipt: MetricsSummary; missing: number; damaged: number };
  lab: {
    specimens_by_status: Record<string, number>;
    rejection_rate_pct: number | null;
    rejection_reasons: Record<string, number>;
    receipt_to_report_release: MetricsSummary;
    reports_released: number;
    amended_reports: number;
  };
}

export interface ReferralLab {
  id: string;
  name: string;
  code: string;
  contact_name: string | null;
  phone: string | null;
  email: string | null;
  house: string;
  street: string | null;
  locality: string;
  city: string;
  pincode: string;
  landmark: string | null;
  lat: number | null;
  lng: number | null;
  discount_percent: number;
  is_active: boolean;
  notes: string | null;
  created_at: string;
  members: number;
  orders_this_month: number;
  billed_this_month_paise: number;
}

export type ReferralLabInput = Partial<
  Pick<
    ReferralLab,
    | "name"
    | "code"
    | "contact_name"
    | "phone"
    | "email"
    | "house"
    | "street"
    | "locality"
    | "city"
    | "pincode"
    | "landmark"
    | "lat"
    | "lng"
    | "discount_percent"
    | "is_active"
    | "notes"
  >
>;

export interface ReferralMember {
  user_id: string;
  name: string | null;
  phone: string | null;
  email: string | null;
  connected_at: string;
}

export interface ReferralOrder {
  id: string;
  reference: string;
  status: string;
  mode: "pickup" | "dropoff";
  lab_id: string;
  lab_name: string | null;
  patient_name: string;
  patient_phone: string;
  lab_patient_ref: string | null;
  slot_date: string;
  slot_label: string;
  tests: string[];
  lab_statuses: string[];
  billed_paise: number;
  created_at: string;
}

export interface ReferralMonth {
  lab: ReferralLab;
  month: string;
  orders: ReferralOrder[];
  summary: { orders: number; tests: number; catalogue_paise: number; billed_paise: number; discount_paise: number };
}

export interface ReferralBilling {
  month: string;
  labs: { lab_id: string; name: string; code: string; discount_percent: number; orders: number; billed_paise: number }[];
  total_billed_paise: number;
  total_orders: number;
}

export interface Dropoff extends ReferralOrder {
  patient_dob: string | null;
  patient_gender: string | null;
  notes: string | null;
  bookings: { booking_id: string; name: string; lab_status: string }[];
  tubes: { barcode: string; container_type: string; booking_ids: string[]; status: string }[];
}

export interface DropoffTube {
  barcode: string;
  container_type: string;
  booking_ids: string[];
  sample_type?: string;
}

export const collectApi = {
  visits: (params: { date?: string; status?: string; zone?: string; job_status?: string; q?: string; limit?: number; offset?: number }) =>
    get<{ items: QueueVisit[]; count: number }>(`/ops/visits${qs(params)}`),
  visit: (id: string) => get<VisitDetail>(`/ops/visits/${id}`),
  // A roster/slot/skill conflict comes back as 409 with detail.problems;
  // resend with override + reason to assign anyway.
  assign: (id: string, collectorId: string, reason?: string, override = false) =>
    post<VisitDetail>(`/ops/visits/${id}/assign`, { collector_id: collectorId, reason, override }),
  // Auto-assignment is switched off; dispatchers assign by hand.
  // autoAssign: (id: string) => post<VisitDetail>(`/ops/visits/${id}/auto-assign`),
  // autoAssignDay: (date: string) =>
  //   post<{ assigned: string[]; failed: { reference: string; reason: string }[] }>(`/ops/visits/auto-assign-day${qs({ date })}`),
  workload: (date: string) => get<{ date: string; unassigned: number; collectors: WorkloadRow[] }>(`/ops/workload${qs({ date })}`),
  unassign: (id: string, reason?: string) => post<VisitDetail>(`/ops/visits/${id}/unassign`, { reason }),
  reschedule: (id: string, slotDate: string, slotLabel: string) =>
    post<VisitDetail>(`/ops/visits/${id}/reschedule`, { slot_date: slotDate, slot_label: slotLabel }),
  cancel: (id: string, reason?: string) => post<VisitDetail>(`/ops/visits/${id}/cancel`, { reason }),
  recollect: (id: string, reason?: string) => post<VisitDetail>(`/ops/visits/${id}/recollect`, { reason }),
  reconcile: (paymentIds: string[]) => post<{ reconciled: number }>(`/ops/visit-payments/reconcile`, { payment_ids: paymentIds }),
  slots: (date: string, pincode: string) =>
    get<{ slots: { label: string; available: boolean; unavailable_reason: string | null }[] }>(
      `/home-collection/slots${qs({ date, pincode })}`,
    ),

  collectors: (includeInactive = false) => get<Collector[]>(`/ops/collectors${qs({ include_inactive: includeInactive })}`),
  fieldUsers: () => get<FieldUser[]>(`/ops/field-users`),
  saveCollector: (userId: string, body: Partial<Collector> & { employee_code?: string; contact_phone?: string | null }) =>
    put<Collector>(`/ops/collectors/${userId}`, body),
  createFieldStaff: (body: FieldStaffCreate) =>
    post<{ member: Collector; temporary_password: string }>(`/ops/field-staff`, body),
  resetFieldPassword: (userId: string) =>
    post<{ temporary_password: string }>(`/ops/field-staff/${userId}/reset-password`),
  setFieldStatus: (userId: string, active: boolean, reason?: string) =>
    post<Collector>(`/ops/field-staff/${userId}/status`, { active, reason }),
  dispatchers: () => get<Dispatcher[]>(`/ops/dispatchers`),
  createDispatcher: (body: { name: string; phone: string; email: string }) =>
    post<{ member: Dispatcher; temporary_password: string }>(`/ops/dispatchers`, body),
  resetDispatcherPassword: (userId: string) =>
    post<{ temporary_password: string }>(`/ops/dispatchers/${userId}/reset-password`),
  setDispatcherStatus: (userId: string, active: boolean, reason?: string) =>
    post<Dispatcher>(`/ops/dispatchers/${userId}/status`, { active, reason }),
  live: () => get<{ jobs: LiveJob[]; collectors: Collector[]; generated_at: string }>(`/ops/live`),
  alerts: () => get<Alert[]>(`/ops/alerts`),
  serviceAreas: () => get<ServiceArea[]>(`/ops/service-areas`),
  saveServiceArea: (body: Omit<ServiceArea, "id">) => put<ServiceArea>(`/ops/service-areas`, body),
  disableServiceArea: (pincode: string) => del<void>(`/ops/service-areas/${pincode}`),
  feeRule: () => get<FeeRule>(`/ops/fee-rule`),
  zones: () => get<ServiceZone[]>(`/ops/zones`),
  createZone: (body: ZoneInput) => post<ServiceZone>(`/ops/zones`, body),
  updateZone: (id: string, body: ZoneInput) => patch<ServiceZone>(`/ops/zones/${id}`, body),
  slotConfig: () => get<SlotConfig>(`/ops/slot-config`),
  slotRules: (params: { scope?: "home" | "centre"; zone?: string; center_id?: string }) =>
    get<SlotRule[]>(`/ops/slot-rules${qs(params)}`),
  saveSlotRule: (body: SlotRuleInput) => put<SlotRule>(`/ops/slot-rules`, body),
  deleteSlotRule: (id: string) => del<void>(`/ops/slot-rules/${id}`),
  slotBoard: (params: { date: string; scope: "home" | "centre"; zone?: string; center_id?: string }) =>
    get<{ date: string; slots: SlotBoardRow[] }>(`/ops/slot-board${qs(params)}`),
  metrics: (from: string, to: string) => get<Metrics>(`/ops/metrics${qs({ from, to })}`),

  labManifests: (status = "in_transit") => get<ManifestView[]>(`/lab/manifests${qs({ status })}`),
  receiveManifest: (id: string, barcodes: string[], sealIntact: boolean | null, temperatureNote: string | null) =>
    post<{ received: number; missing: string[]; unexpected: string[] }>(`/lab/manifests/${id}/receive`, {
      barcodes,
      seal_intact: sealIntact,
      temperature_note: temperatureNote,
    }),
  specimen: (barcode: string) => get<SpecimenView>(`/lab/specimens/${encodeURIComponent(barcode)}`),
  receiveSpecimen: (barcode: string) => post<SpecimenView>(`/lab/specimens/${encodeURIComponent(barcode)}/receive`),
  decide: (barcode: string, decision: "accept" | "reject" | "hold", reason?: string, notes?: string) =>
    post<{ barcode: string; status: string; recollection_opened: boolean }>(
      `/lab/specimens/${encodeURIComponent(barcode)}/decision`,
      { decision, reason, notes },
    ),
  rejectionReasons: () => get<string[]>(`/lab/rejection-reasons`),
  worklist: () => get<WorklistItem[]>(`/lab/worklist`),
  setLabStatus: (bookingId: string, labStatus: string, accession?: string, note?: string) =>
    post<{ booking_id: string; lab_status: string; lis_accession: string | null }>(`/lab/bookings/${bookingId}/status`, {
      lab_status: labStatus,
      lis_accession: accession || undefined,
      note: note || undefined,
    }),

  reports: (params: { visit_id?: string; status?: string }) => get<LabReport[]>(`/lab/reports${qs(params)}`),
  uploadReport: (form: FormData) => post<LabReport>(`/lab/reports`, form),
  releaseReport: (id: string) => post<LabReport>(`/lab/reports/${id}/release`),
  revokeReport: (id: string, reason: string) => post<LabReport>(`/lab/reports/${id}/revoke`, { reason }),
  previewReport: (id: string) => get<{ url: string }>(`/lab/reports/${id}/preview`),
  referralLabs: (q?: string) => get<ReferralLab[]>(`/ops/referral-labs${qs({ q })}`),
  createReferralLab: (body: ReferralLabInput) => post<ReferralLab>(`/ops/referral-labs`, body),
  updateReferralLab: (id: string, body: ReferralLabInput) => patch<ReferralLab>(`/ops/referral-labs/${id}`, body),
  regenerateReferralCode: (id: string) => post<ReferralLab>(`/ops/referral-labs/${id}/regenerate-code`),
  referralMembers: (id: string) => get<ReferralMember[]>(`/ops/referral-labs/${id}/members`),
  removeReferralMember: (id: string, userId: string) => del<void>(`/ops/referral-labs/${id}/members/${userId}`),
  referralOrders: (id: string, month?: string) => get<ReferralMonth>(`/ops/referral-labs/${id}/orders${qs({ month })}`),
  referralBilling: (month?: string) => get<ReferralBilling>(`/ops/referral-billing${qs({ month })}`),
  dropoffs: (q?: string) => get<Dropoff[]>(`/lab/referral-dropoffs${qs({ q })}`),
  registerDropoffTubes: (visitId: string, tubes: DropoffTube[]) =>
    post<{ registered: string[]; complete: boolean; missing_tests: string[] }>(`/lab/referral-dropoffs/${visitId}/tubes`, { tubes }),
  lisTasks: (status?: string) => get<{ adapter: string; items: LisTask[] }>(`/lab/lis/tasks${qs({ status })}`),
  retryLisTask: (id: string) => post<{ id: string; status: string }>(`/lab/lis/tasks/${id}/retry`),
};

/** "₹150 for orders under ₹499 (free from ₹499)" — the site default in words. */
export const feeRuleText = (rule: FeeRule) =>
  rule.default_fee_paise <= 0
    ? "free"
    : `${rupees(rule.default_fee_paise)} for orders under ${rupees(rule.free_above_paise ?? 0)} (free from ${rupees(rule.free_above_paise ?? 0)})`;

export const rupees = (paise: number) =>
  new Intl.NumberFormat("en-IN", { style: "currency", currency: "INR", maximumFractionDigits: paise % 100 ? 2 : 0 }).format(
    paise / 100,
  );

export const when = (iso: string | null | undefined) =>
  iso ? new Date(iso).toLocaleString("en-IN", { dateStyle: "medium", timeStyle: "short" }) : "—";

export const human = (value: string | null | undefined) =>
  (value || "").replace(/_/g, " ").replace(/^\w/, (c) => c.toUpperCase());

export const todayIso = () => {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
};

/** "1 h 40 min" / "35 min" / "—". */
export const minutes = (m: number | null | undefined) => {
  if (m == null) return "—";
  const total = Math.round(m);
  if (total < 60) return `${total} min`;
  const h = Math.floor(total / 60);
  const rest = total % 60;
  return rest ? `${h} h ${rest} min` : `${h} h`;
};

export const km = (value: number | null | undefined) => (value == null ? "—" : `${value < 10 ? value.toFixed(1) : Math.round(value)} km`);
