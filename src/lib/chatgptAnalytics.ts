/**
 * ChatGPT Referral Traffic & Conversion Analytics Engine
 * Tracks ChatGPT referrals (utm_source=chatgpt.com, referrer: chatgpt.com / chat.openai.com)
 * GA4 Measurement & Reporting Events:
 * 1. Landing Page View (chatgpt_session_start)
 * 2. Test Views (chatgpt_test_view)
 * 3. Booking Start (chatgpt_booking_start)
 * 4. Completed Booking (chatgpt_booking_completed)
 */

import { isSensitivePath, readConsent, toAdSafeParams } from './privacy';

declare global {
  interface Window {
    gtag?: (...args: any[]) => void;
    dataLayer?: any[];
    oaiq?: (...args: any[]) => void;
  }
}

export function isChatGPTReferral(): boolean {
  if (typeof window === 'undefined') return false;

  try {
    const params = new URLSearchParams(window.location.search);
    const utmSource = (params.get('utm_source') || '').toLowerCase();
    const referrer = (document.referrer || '').toLowerCase();

    const isUtmChatGPT = utmSource.includes('chatgpt') || utmSource.includes('openai');
    const isReferrerChatGPT =
      referrer.includes('chatgpt.com') ||
      referrer.includes('chat.openai.com') ||
      referrer.includes('openai.com') ||
      referrer.includes('oaistatic.com');

    const sessionFlag = sessionStorage.getItem('qxl_chatgpt_referral');

    return isUtmChatGPT || isReferrerChatGPT || sessionFlag === 'true';
  } catch {
    return false;
  }
}

export function initChatGPTTracking(): void {
  if (typeof window === 'undefined') return;

  try {
    const params = new URLSearchParams(window.location.search);
    const utmSource = (params.get('utm_source') || '').toLowerCase();
    const referrer = (document.referrer || '').toLowerCase();

    const isChatGPT =
      utmSource.includes('chatgpt') ||
      utmSource.includes('openai') ||
      referrer.includes('chatgpt.com') ||
      referrer.includes('chat.openai.com') ||
      referrer.includes('openai.com') ||
      referrer.includes('oaistatic.com');

    if (isChatGPT) {
      sessionStorage.setItem('qxl_chatgpt_referral', 'true');
      if (!sessionStorage.getItem('qxl_chatgpt_landing_page')) {
        sessionStorage.setItem('qxl_chatgpt_landing_page', window.location.pathname + window.location.search);
      }

      if (typeof window.gtag === 'function') {
        if (!canSendAnalytics()) return;
        window.gtag('set', 'user_properties', { traffic_source_type: 'chatgpt_referral' });

        window.gtag('event', 'chatgpt_session_start', {
          event_category: 'ChatGPT Traffic',
          utm_source: params.get('utm_source') || 'chatgpt.com',
          utm_medium: params.get('utm_medium') || 'referral',
          utm_campaign: params.get('utm_campaign') || 'chatgpt_recommendation',
        });
      }
    }
  } catch (err) {
    console.warn('ChatGPT analytics init error', err);
  }
}

function canSendAnalytics(): boolean {
  return !isSensitivePath(window.location.pathname) && readConsent()?.analytics === true;
}

function canSendMarketing(): boolean {
  return !isSensitivePath(window.location.pathname) && readConsent()?.marketing === true;
}

/**
 * Test view from a ChatGPT referral. Privacy (QXL-010): no test name, slug or price-by-test
 * leaves the site; only the page type is sent.
 */
export function trackChatGPTTestView(_testName?: string, _testSlug?: string, _price?: number): void {
  if (!isChatGPTReferral() || !canSendAnalytics()) return;
  try {
    if (typeof window.gtag === 'function') {
      window.gtag('event', 'chatgpt_test_view', { event_category: 'ChatGPT Funnel', page_type: 'test' });
    }
  } catch {}
}

export function trackChatGPTBookingStart(selectedTests: string[], totalPrice: number): void {
  if (!isChatGPTReferral() || !canSendAnalytics()) return;
  try {
    if (typeof window.gtag === 'function') {
      window.gtag('event', 'chatgpt_booking_start', {
        event_category: 'ChatGPT Funnel',
        items_count: selectedTests.length,
        value: totalPrice,
        currency: 'INR',
      });
    }
  } catch {}
}

/**
 * OpenAI ads lead conversion. Only with marketing consent, never on sensitive routes, and only
 * allow-listed non-health keys (value, currency, items_count). Patient names, booking IDs and
 * test names are never sent (QXL-010).
 */
export function trackOpenAILeadCreated(details?: Record<string, unknown>): void {
  if (typeof window === 'undefined' || !canSendMarketing()) return;
  const safe = toAdSafeParams(details);

  try {
    if (typeof window.oaiq === 'function') {
      window.oaiq("measure", "lead_created", { type: "customer_action", ...safe });
    }
  } catch {}

  try {
    fetch('/api/v1/openai-conversions', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ event_name: 'lead_created', custom_data: safe }),
    }).catch(() => {});
  } catch {}
}

export function trackChatGPTBookingCompleted(_bookingId: string, amount: number, selectedTests: string[]): void {
  trackOpenAILeadCreated({ value: amount, currency: 'INR', items_count: selectedTests.length });

  if (!isChatGPTReferral() || !canSendAnalytics()) return;
  try {
    if (typeof window.gtag === 'function') {
      window.gtag('event', 'chatgpt_booking_completed', {
        event_category: 'ChatGPT Funnel',
        value: amount,
        currency: 'INR',
        items_count: selectedTests.length,
      });
    }
  } catch {}
}
