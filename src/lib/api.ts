// Central API client for the QXL backend.
//
// All calls are relative (`/api/v1/...`) so Next.js's rewrite in
// next.config.ts proxies them to the FastAPI backend same-origin — the
// httpOnly session cookie set by our first-party auth (see `auth` below) is
// sent automatically, no token plumbing required. There is no Auth0/JWT.

export class ApiError extends Error {
  status: number;
  detail: unknown;
  constructor(status: number, message: string, detail?: unknown) {
    super(message);
    this.status = status;
    this.detail = detail;
  }
}

async function request<T>(path: string, init?: RequestInit): Promise<T> {
  const res = await fetch(`/api/v1${path}`, {
    credentials: 'include',
    headers: init?.body instanceof FormData ? undefined : { 'Content-Type': 'application/json', ...(init?.headers || {}) },
    ...init,
  });
  if (!res.ok) {
    let body: unknown = null;
    try {
      body = await res.json();
    } catch {
      /* no JSON body */
    }
    // Backend error envelope is `{ error: { code, message, detail } }` — see
    // app.core.exceptions._envelope. Fall back to statusText only if the
    // body doesn't match that shape.
    let message = res.statusText || 'Request failed';
    let detail: unknown = body;
    if (body && typeof body === 'object' && 'error' in body) {
      const err = (body as { error: unknown }).error;
      if (err && typeof err === 'object' && 'message' in err) {
        message = String((err as { message: unknown }).message);
      }
      if (err && typeof err === 'object' && 'detail' in err) {
        detail = (err as { detail: unknown }).detail;
      }
    } else if (body && typeof body === 'object' && 'message' in body) {
      message = String((body as { message: unknown }).message);
    }
    throw new ApiError(res.status, message, detail);
  }
  if (res.status === 204) return undefined as T;
  return res.json() as Promise<T>;
}

const get = <T>(path: string) => request<T>(path);
const post = <T>(path: string, body?: unknown) =>
  request<T>(path, {
    method: 'POST',
    body: body instanceof FormData ? body : body !== undefined ? JSON.stringify(body) : undefined,
  });
const patch = <T>(path: string, body?: unknown) =>
  request<T>(path, { method: 'PATCH', body: body !== undefined ? JSON.stringify(body) : undefined });
const put = <T>(path: string, body?: unknown) =>
  request<T>(path, { method: 'PUT', body: body !== undefined ? JSON.stringify(body) : undefined });
const del = <T>(path: string) => request<T>(path, { method: 'DELETE' });

// ── Types ─────────────────────────────────────────────────────────────────────

export interface Center {
  id: string;
  name: string;
  slug: string;
  address: string;
  city: string;
  phone: string | null;
  hours: string | null;
  lat: number | null;
  lng: number | null;
  is_nabl: boolean;
  is_active: boolean;
  sort_order: number;
  image_url: string | null;
}

export interface HealthPackage {
  id: string;
  name: string;
  slug: string;
  tag: string | null;
  price: number;
  old_price: number | null;
  save_amount: number | null;
  parameters: string | null;
  includes: string | null;
  benefits: string | null; // JSON-encoded string[]
  who_should_take: string | null;
  age_group: string | null;
  gender: string | null;
  doctor_recommended: boolean;
  is_active: boolean;
  home_collection_available: boolean;
  sort_order: number;
  image_url: string | null;
  category: string | null;
  show_on_home: boolean;
  most_booked: boolean;
  /** Price is shown as "Contact Us"; the package can't be booked online. */
  contact_for_price: boolean;
  details: PackageDetails | null;
}

export interface PackageDetails {
  parameters_count?: number;
  fasting_hours?: string;
  tat?: string;
  sample_type?: string;
  guidance_level?: "SELF-REQUEST POSSIBLE" | "CONSULTATION RECOMMENDED" | "DOCTOR-DIRECTED";
  may_help_when?: string;
  before_booking?: string;
  key_tests?: string[];
  guide_number?: string;
  price_display?: string;
  detailed_breakdown?: { categoryName: string; testsCount: number; testsList: string[] }[];
}

export interface TestCatalogItem {
  id: string;
  name: string;
  slug: string;
  category: string | null;
  description: string | null;
  price: number | null;
  preparation: string | null;
  turnaround_hours: number | null;
  is_active: boolean;
  home_collection_available: boolean;
  image_url: string | null;
}

export interface Booking {
  id: string;
  user_id: string | null;
  patient_name: string;
  patient_phone: string;
  patient_email: string | null;
  patient_age: number | null;
  patient_gender: string | null;
  test_name: string | null;
  test_id: string | null;
  package_id: string | null;
  center_id: string | null;
  collection_type: 'home' | 'center';
  collection_address: string | null;
  preferred_date: string | null;
  preferred_time: string | null;
  status: string;
  notes: string | null;
  is_urgent: boolean;
  report_url: string | null;
  amount_paise: number | null;
  payment_status: string;
  created_at?: string;
  updated_at?: string;
  test_names?: string;
  package_name?: string;
  pdf_report_url?: string;
  /** Home collection: the visit this booking belongs to. The code is only
   * returned to the patient (their own bookings) while the visit is open. */
  visit_id?: string | null;
  visit_reference?: string | null;
  visit_status?: string | null;
  visit_code?: string | null;
}

export interface BookingCreate {
  patient_name: string;
  patient_phone: string;
  patient_email?: string | null;
  patient_age?: number | null;
  /** YYYY-MM-DD. Home collection: the collector checks it at the door. */
  patient_dob?: string | null;
  patient_gender?: string | null;
  test_name?: string | null;
  test_id?: string | null;
  package_id?: string | null;
  center_id?: string | null;
  collection_type: 'home' | 'center';
  collection_address?: string | null;
  preferred_date: string;
  preferred_time: string;
  notes?: string | null;
  is_urgent?: boolean;
  /** Home collection: "online" (pay now) or "pay_on_visit" (cash/UPI to the
   * collector). Pay-on-visit bookings go straight to the collector queue. */
  payment_mode?: 'online' | 'pay_on_visit';
}

export interface BookingAdminUpdate {
  status?: string;
  report_url?: string | null;
  notes?: string | null;
  is_urgent?: boolean;
  center_id?: string | null;
  preferred_date?: string | null;
  preferred_time?: string | null;
}

export interface CenterCreate {
  name: string;
  slug?: string | null;
  address: string;
  city: string;
  phone?: string | null;
  hours?: string | null;
  lat?: number | null;
  lng?: number | null;
  is_nabl?: boolean;
  is_active?: boolean;
  sort_order?: number;
  image_url?: string | null;
}
export type CenterUpdate = Partial<CenterCreate>;

export interface HealthPackageCreate {
  name: string;
  slug?: string | null;
  tag?: string | null;
  price: number;
  old_price?: number | null;
  save_amount?: number | null;
  parameters?: string | null;
  includes?: string | null;
  benefits?: string | null;
  who_should_take?: string | null;
  age_group?: string | null;
  gender?: string | null;
  doctor_recommended?: boolean;
  is_active?: boolean;
  home_collection_available?: boolean;
  sort_order?: number;
  image_url?: string | null;
}
export type HealthPackageUpdate = Partial<Omit<HealthPackageCreate, 'slug'>>;

export interface TestCatalogCreate {
  name: string;
  slug?: string | null;
  category?: string | null;
  description?: string | null;
  price?: number | null;
  preparation?: string | null;
  turnaround_hours?: number | null;
  is_active?: boolean;
  home_collection_available?: boolean;
  image_url?: string | null;
}
export type TestCatalogUpdate = Partial<Omit<TestCatalogCreate, 'slug'>>;

export interface DoctorCreate {
  name: string;
  slug?: string | null;
  qualification?: string | null;
  specialization?: string | null;
  bio?: string | null;
  image_url?: string | null;
  is_active?: boolean;
  sort_order?: number;
}
export type DoctorUpdate = Partial<DoctorCreate>;

export interface BannerCreate {
  title?: string | null;
  title_accent?: string | null;
  subtitle?: string | null;
  subtitle_accent?: string | null;
  description?: string | null;
  badge?: string | null;
  cta_label?: string | null;
  cta_link?: string | null;
  cta_secondary_label?: string | null;
  cta_secondary_link?: string | null;
  image_url?: string | null;
  image_fit?: string | null;
  image_only?: boolean;
  bg_from?: string | null;
  bg_to?: string | null;
  features?: string | null;
  is_active?: boolean;
  sort_order?: number;
}
export type BannerUpdate = Partial<BannerCreate>;

export interface BlogPost {
  id: string;
  title: string;
  slug: string;
  excerpt: string | null;
  content: string | null;
  author: string | null;
  category: string | null;
  image_url: string | null;
  tags: string | null;
  is_published: boolean;
  sort_order: number;
  created_at: string;
}
export interface BlogPostCreate {
  title: string;
  slug?: string | null;
  excerpt?: string | null;
  content?: string | null;
  author?: string | null;
  category?: string | null;
  image_url?: string | null;
  tags?: string | null;
  is_published?: boolean;
  sort_order?: number;
}
export type BlogPostUpdate = Partial<BlogPostCreate>;

export interface FAQCreate {
  question: string;
  answer: string;
  category?: string | null;
  is_active?: boolean;
  sort_order?: number;
}
export type FAQUpdate = Partial<FAQCreate>;

export interface CollaborationLeadRead {
  id: string;
  name: string;
  phone: string;
  email: string | null;
  city: string | null;
  interest: string | null;
  message: string | null;
  is_read: boolean;
}

export interface ContactInquiryRead {
  id: string;
  name: string;
  email: string | null;
  phone: string | null;
  subject: string | null;
  message: string;
  is_read: boolean;
}

export interface AdminUser {
  id: string;
  email: string | null;
  phone: string;
  name: string | null;
  date_of_birth?: string | null;
  role: string;
  is_email_verified: boolean;
  is_phone_verified: boolean;
  created_at: string;
}

export interface AdminStats {
  total_users: number;
  total_bookings: number;
  pending_bookings: number;
  total_prescriptions: number;
  unread_collaboration_leads: number;
  unread_contact_inquiries: number;
}

export interface CreateOrderResponse {
  key_id: string;
  order_id: string;
  amount: number;
  currency: string;
  booking_ids: string[];
  /** Home-collection fee in paise, already included in `amount`. */
  collection_fee: number;
  name: string;
  description: string;
}

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/** True for ids of bookings that actually exist on the backend. */
export const isBackendId = (id: unknown): id is string => typeof id === 'string' && UUID_RE.test(id);

export interface VerifyPaymentRequest {
  razorpay_order_id: string;
  razorpay_payment_id: string;
  razorpay_signature: string;
}

export interface PaymentRead {
  id: string;
  booking_id: string;
  extra_booking_ids: string[] | null;
  razorpay_order_id: string;
  razorpay_payment_id: string | null;
  amount: number;
  currency: string;
  status: string;
}

export interface CatalogResolveMatch {
  query: string;
  kind: 'test' | 'package';
  id: string;
  name: string;
  price: number | null;
  home_collection_available: boolean;
}

export interface UnsubscribeLookup {
  masked_email: string | null;
  masked_phone: string | null;
  already_opted_out_email: boolean;
  already_opted_out_sms: boolean;
}

export interface UnsubscribeRequest {
  token?: string | null;
  email?: string | null;
  phone?: string | null;
  channel: 'email' | 'sms' | 'both';
}

export interface UnsubscribeResult {
  ok: boolean;
  message: string;
}

export interface KnowledgeDocument {
  id: string;
  filename: string;
  content_type: string;
  size: number;
  created_at: string;
  chunk_count: number;
}

export interface PrescriptionAnalysis {
  tests: string[];
  medications: string[];
  diagnosis_hints: string[];
  summary: string;
  raw_text: string;
  disclaimer: string;
}

export interface Prescription {
  id: string;
  user_id: string;
  file_id: string | null;
  filename: string;
  content_type: string;
  analysis_status: 'pending' | 'processing' | 'completed' | 'failed';
  analysis: PrescriptionAnalysis | null;
  error_message: string | null;
}

export interface Doctor {
  id: string;
  name: string;
  slug: string;
  qualification: string | null;
  specialization: string | null;
  bio: string | null;
  image_url: string | null;
  title: string | null;
  is_founder: boolean;
  experience: string | null;
  expertise: string | null;
  achievements: string | null;
  contribution: string | null;
  department: string | null;
  registration_number: string | null;
  /** Site path of the hand-written profile page, e.g. "/dr-ajitha-pillai". */
  profile_path: string | null;
  /** CSS object-position for the card photo. */
  image_position: string | null;
  /** Founder & Consultants page: full qualification / large photo; homepage: short role. Each falls back to the plain field. */
  card_qualification: string | null;
  card_image_url: string | null;
  short_title: string | null;
  is_active: boolean;
  sort_order: number;
}

export interface SpecialityProfile {
  name: string;
  tests: string;
  tat: string;
  sample: string;
  price?: number | null;
  old_price?: number | null;
  /** Page that explains this test, e.g. "/ana-test". */
  href?: string;
}

export interface SpecialityDirectory {
  order: number | null;
  color: string;
  description: string;
  who_should_take: string;
  tests: string[];
  benefits: string[];
  packages: string[];
}

export interface Speciality {
  id: string;
  name: string;
  slug: string;
  card_image_url: string | null;
  hero_image_url: string | null;
  hero_title: string | null;
  hero_description: string | null;
  intro: string | null;
  who_should_take: string[];
  profiles: SpecialityProfile[];
  clinician_notes: string[];
  disclaimer: string | null;
  callout: { badge: string; note: string; title: string; text: string; link: string; link_label: string } | null;
  why_choose: { title: string; desc: string }[];
  faqs: { q: string; a: string }[];
  cta_title: string | null;
  cta_text: string | null;
  /** Content for the tabbed /speciality-tests page. */
  directory: SpecialityDirectory | null;
  help_title: string | null;
  help_text: string | null;
  seo_title: string | null;
  seo_description: string | null;
  is_active: boolean;
  sort_order: number;
}

export interface Banner {
  id: string;
  title: string | null;
  title_accent: string | null;
  subtitle: string | null;
  subtitle_accent: string | null;
  description: string | null;
  badge: string | null;
  cta_label: string | null;
  cta_link: string | null;
  cta_secondary_label: string | null;
  cta_secondary_link: string | null;
  image_url: string | null;
  image_fit: string | null;
  image_only: boolean;
  bg_from: string | null;
  bg_to: string | null;
  features: string | null;
  is_active: boolean;
  sort_order: number;
}

export interface FAQItem {
  id: string;
  question: string;
  answer: string;
  category: string | null;
  is_active: boolean;
  sort_order: number;
}

export interface ReviewItem {
  id: string;
  author_name: string;
  rating: number;
  content: string;
  source: string | null;
  is_published: boolean;
  sort_order: number;
  created_at: string;
}

export interface ReviewCreate {
  author_name: string;
  rating: number;
  content: string;
  source?: string | null;
  is_published?: boolean;
  sort_order?: number;
}
export type ReviewUpdate = Partial<ReviewCreate>;

export interface GalleryItem {
  id: string;
  title: string;
  image_url: string;
  category: string | null;
  is_active: boolean;
  sort_order: number;
}

export interface GalleryItemCreate {
  title: string;
  image_url: string;
  category?: string | null;
  is_active?: boolean;
  sort_order?: number;
}
export type GalleryItemUpdate = Partial<GalleryItemCreate>;

export interface SiteSettings {
  theme_primary: string;
  theme_secondary: string;
  maintenance_mode: boolean;
  cookie_banner: boolean;
  ai_chat_enabled: boolean;
  announcement: string | null;
  custom_scripts: string | null;
  live_chat_widget_id: string | null;
}
export type SiteSettingsUpdate = Partial<SiteSettings>;

export interface CollaborationLeadCreate {
  name: string;
  phone: string;
  email?: string | null;
  city?: string | null;
  interest?: string | null;
  message?: string | null;
}

export interface ContactInquiryCreate {
  name: string;
  email?: string | null;
  phone?: string | null;
  subject?: string | null;
  message: string;
}

// ── Auth types ───────────────────────────────────────────────────────────────

export interface AuthMeResponse {
  id: string;
  email: string | null;
  phone: string;
  name: string | null;
  date_of_birth: string | null;
  role: string;
  is_email_verified: boolean;
  is_phone_verified: boolean;
}

export interface UserProfileUpdate {
  email?: string | null;
  name?: string | null;
  date_of_birth?: string | null;
}

export interface RegisterRequest {
  email: string;
  phone: string;
  name?: string | null;
  password: string;
}

export interface RegisterResponse {
  id: string;
  email: string;
  phone: string;
}

export interface LoginRequest {
  identifier: string;
  password: string;
}

export interface PhoneOtpLoginRequest {
  phone: string;
}

export interface LoginChallengeResponse {
  challenge_id: string;
  masked_email: string;
  masked_phone: string;
  otp_expires_in: number;
  otp_verified: boolean;
  requires_admin_secret: boolean;
}

export interface LoginStatusResponse {
  challenge_id: string;
  otp_verified: boolean;
  completed: boolean;
}

export interface AdminUserCreate {
  email: string;
  phone: string;
  name?: string | null;
  password: string;
  role?: 'patient' | 'admin';
}

// ── API surface ───────────────────────────────────────────────────────────────

export const api = {
  auth: {
    register: (data: RegisterRequest) => post<RegisterResponse>('/auth/register', data),
    login: (data: LoginRequest) => post<LoginChallengeResponse>('/auth/login', data),
    loginPhoneOtp: (data: PhoneOtpLoginRequest) => post<LoginChallengeResponse>('/auth/login/phone', data),
    verifyOtp: (challenge_id: string, otp: string, admin_secret_key?: string) =>
      post<LoginStatusResponse>('/auth/login/otp', { challenge_id, otp, admin_secret_key }),
    loginStatus: (challengeId: string) =>
      get<LoginStatusResponse>(`/auth/login/status?challenge_id=${encodeURIComponent(challengeId)}`),
    logout: () => post<void>('/auth/logout'),
    me: () => get<AuthMeResponse | null>('/auth/me'),
  },
  users: {
    me: () => get<AuthMeResponse>('/users/me'),
    updateMe: (data: UserProfileUpdate) => patch<AuthMeResponse>('/users/me', data),
  },
  centers: {
    list: (city?: string) => get<Center[]>(`/centers${city ? `?city=${encodeURIComponent(city)}` : ''}`),
    get: (slug: string) => get<Center>(`/centers/${encodeURIComponent(slug)}`),
    adminList: (limit = 100, offset = 0) =>
      get<{ items: Center[]; count: number }>(`/centers/admin?limit=${limit}&offset=${offset}`),
    create: (data: CenterCreate) => post<Center>('/centers', data),
    update: (id: string, data: CenterUpdate) => patch<Center>(`/centers/${id}`, data),
    remove: (id: string) => del<void>(`/centers/${id}`),
  },
  packages: {
    /** `home: true` returns only the packages featured on the homepage. */
    list: (opts: { home?: boolean } = {}) => get<HealthPackage[]>(opts.home ? '/packages?home=true' : '/packages'),
    get: (id: string) => get<HealthPackage>(`/packages/${id}`),
    adminList: (limit = 100, offset = 0) =>
      get<{ items: HealthPackage[]; count: number }>(`/packages/admin?limit=${limit}&offset=${offset}`),
    create: (data: HealthPackageCreate) => post<HealthPackage>('/packages', data),
    update: (id: string, data: HealthPackageUpdate) => patch<HealthPackage>(`/packages/${id}`, data),
    remove: (id: string) => del<void>(`/packages/${id}`),
  },
  tests: {
    list: (q?: string) => get<TestCatalogItem[]>(`/tests${q ? `?q=${encodeURIComponent(q)}` : ''}`),
    get: (id: string) => get<TestCatalogItem>(`/tests/${id}`),
    adminList: (limit = 200, offset = 0) =>
      get<{ items: TestCatalogItem[]; count: number }>(`/tests/admin?limit=${limit}&offset=${offset}`),
    create: (data: TestCatalogCreate) => post<TestCatalogItem>('/tests', data),
    update: (id: string, data: TestCatalogUpdate) => patch<TestCatalogItem>(`/tests/${id}`, data),
    remove: (id: string) => del<void>(`/tests/${id}`),
  },
  bookings: {
    create: (data: BookingCreate) => post<Booking>('/bookings', data),
    mine: () => get<{ items: Booking[]; count: number }>('/bookings/me'),
    adminList: (status?: string, limit = 100, offset = 0) =>
      get<{ items: Booking[]; count: number }>(
        `/bookings?limit=${limit}&offset=${offset}${status ? `&status=${encodeURIComponent(status)}` : ''}`
      ),
    updateStatus: (id: string, status: string) => patch<Booking>(`/bookings/${id}/status`, { status }),
    update: (id: string, data: BookingAdminUpdate) => patch<Booking>(`/bookings/${id}`, data),
    slotAvailability: (date: string) =>
      get<{ date: string; max_per_slot: number; booked: Record<string, number> }>(
        `/bookings/slot-availability?date=${encodeURIComponent(date)}`
      ),
  },
  payments: {
    /** Creates one Razorpay order for all `bookingIds`. The amount is always
     * computed server-side from the bookings; `applyHomeCollectionFee` is set
     * only by checkouts that show the home-collection fee (/book). */
    createOrder: (bookingIds: string[], options: { applyHomeCollectionFee?: boolean } = {}) =>
      post<CreateOrderResponse>('/payments/orders', {
        booking_ids: bookingIds,
        apply_home_collection_fee: Boolean(options.applyHomeCollectionFee),
      }),
    verify: (data: VerifyPaymentRequest) => post<PaymentRead>('/payments/verify', data),
    reconcile: (paymentId: string) => post<PaymentRead>(`/payments/${paymentId}/reconcile`),
  },
  catalog: {
    /** What each item name books, and its server-side price (the amount a
     * booking for that name is charged). `null` = not bookable. */
    resolve: (names: string[]) =>
      post<{ results: (CatalogResolveMatch | null)[] }>('/catalog/resolve', { names }),
  },
  unsubscribe: {
    lookup: (token: string) =>
      get<UnsubscribeLookup>(`/unsubscribe/lookup?token=${encodeURIComponent(token)}`),
    submit: (data: UnsubscribeRequest) => post<UnsubscribeResult>('/unsubscribe', data),
    resubscribe: (data: UnsubscribeRequest) => post<UnsubscribeResult>('/unsubscribe/resubscribe', data),
  },
  prescriptions: {
    upload: (file: File) => {
      const form = new FormData();
      form.append('file', file);
      return post<Prescription>('/prescriptions', form);
    },
    mine: () => get<{ items: Prescription[]; count: number }>('/prescriptions'),
    get: (id: string) => get<Prescription>(`/prescriptions/${id}`),
  },
  specialities: {
    list: () => get<Speciality[]>('/specialities'),
    get: (slug: string) => get<Speciality>(`/specialities/${encodeURIComponent(slug)}`),
  },
  doctors: {
    list: () => get<Doctor[]>('/doctors'),
    get: (slug: string) => get<Doctor>(`/doctors/${encodeURIComponent(slug)}`),
    adminList: (limit = 100, offset = 0) => get<Doctor[]>(`/doctors/admin?limit=${limit}&offset=${offset}`),
    create: (data: DoctorCreate) => post<Doctor>('/doctors', data),
    update: (id: string, data: DoctorUpdate) => patch<Doctor>(`/doctors/${id}`, data),
    remove: (id: string) => del<void>(`/doctors/${id}`),
  },
  banners: {
    list: () => get<Banner[]>('/banners'),
    adminList: (limit = 100, offset = 0) => get<Banner[]>(`/banners/admin?limit=${limit}&offset=${offset}`),
    create: (data: BannerCreate) => post<Banner>('/banners', data),
    update: (id: string, data: BannerUpdate) => patch<Banner>(`/banners/${id}`, data),
    remove: (id: string) => del<void>(`/banners/${id}`),
  },
  blog: {
    list: (limit = 50, offset = 0) => get<{ items: BlogPost[]; count: number }>(`/blog?limit=${limit}&offset=${offset}`),
    adminList: (limit = 100, offset = 0) =>
      get<{ items: BlogPost[]; count: number }>(`/blog/admin?limit=${limit}&offset=${offset}`),
    get: (slug: string) => get<BlogPost>(`/blog/${encodeURIComponent(slug)}`),
    create: (data: BlogPostCreate) => post<BlogPost>('/blog', data),
    update: (id: string, data: BlogPostUpdate) => patch<BlogPost>(`/blog/${id}`, data),
    remove: (id: string) => del<void>(`/blog/${id}`),
  },
  faqs: {
    list: (category?: string) => get<FAQItem[]>(`/faqs${category ? `?category=${encodeURIComponent(category)}` : ''}`),
    adminList: (limit = 100, offset = 0) => get<FAQItem[]>(`/faqs/admin?limit=${limit}&offset=${offset}`),
    create: (data: FAQCreate) => post<FAQItem>('/faqs', data),
    update: (id: string, data: FAQUpdate) => patch<FAQItem>(`/faqs/${id}`, data),
    remove: (id: string) => del<void>(`/faqs/${id}`),
  },
  reviews: {
    list: (limit = 20, offset = 0) => get<{ items: ReviewItem[]; count: number }>(`/reviews?limit=${limit}&offset=${offset}`),
    adminList: (limit = 100, offset = 0) =>
      get<{ items: ReviewItem[]; count: number }>(`/reviews/admin?limit=${limit}&offset=${offset}`),
    create: (data: ReviewCreate) => post<ReviewItem>('/reviews', data),
    update: (id: string, data: ReviewUpdate) => patch<ReviewItem>(`/reviews/${id}`, data),
    remove: (id: string) => del<void>(`/reviews/${id}`),
  },
  gallery: {
    list: () => get<{ items: GalleryItem[]; count: number }>('/gallery'),
    adminList: (limit = 100, offset = 0) =>
      get<{ items: GalleryItem[]; count: number }>(`/gallery/admin?limit=${limit}&offset=${offset}`),
    create: (data: GalleryItemCreate) => post<GalleryItem>('/gallery', data),
    update: (id: string, data: GalleryItemUpdate) => patch<GalleryItem>(`/gallery/${id}`, data),
    remove: (id: string) => del<void>(`/gallery/${id}`),
  },
  leads: {
    collaboration: (data: CollaborationLeadCreate) => post('/leads/collaboration', data),
    contact: (data: ContactInquiryCreate) => post('/leads/contact', data),
    adminListCollaboration: (unreadOnly = false, limit = 100, offset = 0) =>
      get<{ items: CollaborationLeadRead[]; count: number }>(
        `/leads/collaboration?unread_only=${unreadOnly}&limit=${limit}&offset=${offset}`
      ),
    markCollaborationRead: (id: string) => patch<CollaborationLeadRead>(`/leads/collaboration/${id}/read`),
    adminListContact: (unreadOnly = false, limit = 100, offset = 0) =>
      get<{ items: ContactInquiryRead[]; count: number }>(
        `/leads/contact?unread_only=${unreadOnly}&limit=${limit}&offset=${offset}`
      ),
    markContactRead: (id: string) => patch<ContactInquiryRead>(`/leads/contact/${id}/read`),
  },
  admin: {
    users: (role?: string, limit = 100, offset = 0) =>
      get<{ items: AdminUser[]; count: number }>(
        `/admin/users?limit=${limit}&offset=${offset}${role ? `&role=${encodeURIComponent(role)}` : ''}`
      ),
    createUser: (data: AdminUserCreate) => post<AdminUser>('/admin/users', data),
    updateUserRole: (id: string, role: string) => patch<AdminUser>(`/admin/users/${id}/role`, { role }),
    stats: () => get<AdminStats>('/admin/stats'),
  },
  knowledgeBase: {
    list: (limit = 100, offset = 0) =>
      get<{ items: KnowledgeDocument[]; count: number }>(`/admin/knowledge-base?limit=${limit}&offset=${offset}`),
    upload: (file: File) => {
      const form = new FormData();
      form.append('file', file);
      return post<KnowledgeDocument>('/admin/knowledge-base', form);
    },
    remove: (id: string) => del<void>(`/admin/knowledge-base/${id}`),
  },
  uploads: {
    /** Uploads an image (doctor photo, banner art, blog cover, etc.) to
     * Cloudinary and returns its permanent public URL. Admin only. */
    image: (file: File) => {
      const form = new FormData();
      form.append('file', file);
      return post<{ url: string }>('/uploads/image', form);
    },
  },
  settings: {
    get: () => get<SiteSettings>('/settings'),
    update: (data: SiteSettingsUpdate) => put<SiteSettings>('/settings', data),
  },
};
