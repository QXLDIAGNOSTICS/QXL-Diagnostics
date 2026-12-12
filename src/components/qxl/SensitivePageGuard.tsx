'use client';
/**
 * Runs on every route change. On sexual-health and HIV pages it:
 *  - tells Google Tag Manager the page is sensitive (dataLayer: sensitive_page = true), so
 *    Google Ads, Meta and OpenAI conversion or remarketing tags can be blocked by a trigger exception;
 *  - turns off ad personalisation signals for gtag;
 *  - masks page content in Microsoft Clarity recordings (data-clarity-mask on <body>).
 * Put it once in the root layout.
 */
import { useEffect } from 'react';
import { usePathname } from 'next/navigation';
import { isSensitivePath } from '../../lib/privacy';
import { disableAdPersonalisation, pushEvent } from '../../lib/qxl/analytics';

export function SensitivePageGuard() {
  const pathname = usePathname() || '/';
  useEffect(() => {
    const sensitive = isSensitivePath(pathname);
    // The path itself names a health condition, so it is never put in the data layer.
    pushEvent({ event: 'qxl_page_context', sensitive_page: sensitive, page_path: sensitive ? '/sensitive' : pathname });
    disableAdPersonalisation(sensitive);
    if (sensitive) document.body.setAttribute('data-clarity-mask', 'true');
    else document.body.removeAttribute('data-clarity-mask');
  }, [pathname]);
  return null;
}
