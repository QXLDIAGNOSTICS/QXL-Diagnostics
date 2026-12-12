"use client";
import { useEffect } from "react";
import { pushEvent } from "@/lib/qxl/analytics";

/** Sends call_click and whatsapp_click for every tel: and WhatsApp link on the site. No page or test names are sent. */
export function ContactClickTracking() {
  useEffect(() => {
    const onClick = (e: MouseEvent) => {
      const link = e.target instanceof Element ? e.target.closest("a[href]") : null;
      if (!link) return;
      const href = link.getAttribute("href") ?? "";
      const placement =
        link.getAttribute("data-placement") ?? (link.closest("header") ? "header" : link.closest("footer") ? "footer" : "page");
      if (href.startsWith("tel:")) pushEvent({ event: "call_click", placement });
      else if (/^https:\/\/(wa\.me|api\.whatsapp\.com)\//.test(href)) pushEvent({ event: "whatsapp_click", placement });
    };
    document.addEventListener("click", onClick);
    return () => document.removeEventListener("click", onClick);
  }, []);
  return null;
}
