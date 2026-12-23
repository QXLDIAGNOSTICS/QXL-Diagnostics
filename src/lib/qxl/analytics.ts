/**
 * GA4 / Google Tag Manager events through window.dataLayer.
 * In GTM, create a GA4 Event tag for each event name below (trigger: Custom Event).
 * Mark booking_submit as a key event (conversion) in GA4. Fire ad-platform conversion tags on
 * booking_submit only when sensitive_booking is false (analytics/gtm-ga4-clarity.md).
 */
export type QxlEvent =
  // No test names: a booking can include HIV or STI tests, which must not reach analytics or ad platforms.
  | { event: 'booking_submit'; test_count: number; sensitive_booking: boolean; value?: number; collection: 'home' | 'walk_in' }
  // Booking funnel. Counts only: never test names, search words, slots or booking ids.
  | { event: 'add_to_cart' }
  | { event: 'search'; result_count: number }
  | { event: 'begin_checkout'; test_count: number }
  | { event: 'purchase'; test_count: number; payment: 'online' | 'on_collection' }
  | { event: 'payment_failed' }
  | { event: 'whatsapp_click'; placement: string }
  | { event: 'call_click'; placement: string }
  | { event: 'pincode_check'; serviceable: boolean }
  // Locality service-page CTAs. Only the area slug and the action: never tests, phone numbers or form values.
  | { event: 'service_cta_click'; locality: string; action: 'book' | 'call' | 'whatsapp' }
  | { event: 'qxl_page_context'; sensitive_page: boolean; page_path: string };

type DataLayerWindow = Window & {
  dataLayer?: Record<string, unknown>[];
  gtag?: (...args: unknown[]) => void;
};

export function pushEvent(e: QxlEvent): void {
  if (typeof window === 'undefined') return;
  const w = window as DataLayerWindow;
  w.dataLayer = w.dataLayer || [];
  w.dataLayer.push({ ...e });
}

/** Turns off ad personalisation signals for the current page (sexual-health and HIV pages). */
export function disableAdPersonalisation(disabled: boolean): void {
  if (typeof window === 'undefined') return;
  const w = window as DataLayerWindow;
  if (typeof w.gtag === 'function') {
    w.gtag('set', 'allow_ad_personalization_signals', !disabled);
  }
}
