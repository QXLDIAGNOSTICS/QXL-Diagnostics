/** WhatsApp and call links that use the one QXL number ; ContactClickTracking sends their GA4 events. */
import type { ReactNode } from 'react';
import { facts, telUrl, whatsappUrl } from '../../lib/qxl/facts';

export function WhatsAppLink({ placement, message, children }: { placement: string; message?: string; children?: ReactNode }) {
  return (
    <a
      href={whatsappUrl(message)}
      target="_blank"
      rel="noopener"
      data-placement={placement}
    >
      {children ?? 'WhatsApp us'}
    </a>
  );
}

export function CallLink({ placement, children }: { placement: string; children?: ReactNode }) {
  return (
    <a href={telUrl()} data-placement={placement}>
      {children ?? `Call ${facts.contact.phoneDisplay}`}
    </a>
  );
}
