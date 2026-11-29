"use client";
/**
 * components/LazyAssistant.tsx
 * Keeps the AI Assistant widget out of the critical path: loads on first interaction, or when the
 * browser is idle (max 8 s). Replace "@/components/AIAssistant" with the real widget path.
 */
import dynamic from "next/dynamic";
import { useEffect, useState } from "react";

const AIAssistant = dynamic(() => import("@/components/AIAssistant"), { ssr: false });

export function LazyAssistant() {
  const [load, setLoad] = useState(false);

  useEffect(() => {
    if (load) return;
    const go = () => setLoad(true);
    const events = ["pointerdown", "keydown", "scroll"] as const;
    events.forEach((e) => window.addEventListener(e, go, { once: true, passive: true }));
    const w = window as Window & { requestIdleCallback?: (cb: () => void, o?: { timeout: number }) => number; cancelIdleCallback?: (id: number) => void };
    const idleId = w.requestIdleCallback ? w.requestIdleCallback(go, { timeout: 8000 }) : undefined;
    const timer = idleId === undefined ? window.setTimeout(go, 8000) : undefined;
    return () => {
      events.forEach((e) => window.removeEventListener(e, go));
      if (idleId !== undefined) w.cancelIdleCallback?.(idleId);
      if (timer !== undefined) window.clearTimeout(timer);
    };
  }, [load]);

  return load ? <AIAssistant /> : null;
}
