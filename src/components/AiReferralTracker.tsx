'use client';

import { useEffect } from 'react';
import { usePathname } from 'next/navigation';
import { isSensitivePath } from '@/lib/privacy';

const AI_SOURCES: [RegExp, string][] = [
  [/chatgpt|openai/i, 'chatgpt'],
  [/perplexity/i, 'perplexity'],
  [/gemini\.google|bard\.google/i, 'gemini'],
  [/copilot|edgeservices\.bing/i, 'copilot'],
  [/claude\.ai|anthropic/i, 'claude'],
  [/meta\.ai/i, 'meta_ai'],
  [/grok/i, 'grok'],
  [/deepseek/i, 'deepseek'],
];

type TagWindow = { dataLayer?: Record<string, unknown>[]; gtag?: (...args: unknown[]) => void };

export function AiReferralTracker() {
  const pathname = usePathname();

  useEffect(() => {
    try {
      if (isSensitivePath(pathname)) return;
      if (sessionStorage.getItem('qxl_ai_ref')) return;
      const utm = new URLSearchParams(window.location.search).get('utm_source') ?? '';
      let host = '';
      try {
        host = document.referrer ? new URL(document.referrer).hostname : '';
      } catch {
        host = '';
      }
      const hit = AI_SOURCES.find(([re]) => re.test(host) || re.test(utm));
      if (!hit) return;
      const payload = {
        ai_source: hit[1],
        ai_referrer: host || utm,
        landing_page: window.location.pathname,
      };
      sessionStorage.setItem('qxl_ai_ref', hit[1]);
      const w = window as unknown as TagWindow;
      if (typeof w.gtag === 'function') {
        w.gtag('event', 'ai_referral', payload);
      } else {
        (w.dataLayer = w.dataLayer ?? []).push({ event: 'ai_referral', ...payload });
      }
    } catch {
      // Tracking must never break the page.
    }
  }, [pathname]);

  return null;
}

