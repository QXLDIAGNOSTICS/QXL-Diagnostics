"use client";
/**
 * components/MapFacade.tsx
 * Replaces eager Google Maps iframes (several hundred KB of third-party JS) with a click-to-load facade.
 * Keep the plain "Directions" link: most mobile users tap that anyway.
 */
import { useState } from "react";

export function MapFacade({ lat, lng, label, mapsUrl }: { lat: number; lng: number; label: string; mapsUrl?: string }) {
  const [live, setLive] = useState(false);
  const directions = mapsUrl ?? `https://www.google.com/maps/dir/?api=1&destination=${lat},${lng}`;
  if (live) {
    return (
      <iframe title={`Map: ${label}`} width="100%" height="320" loading="lazy" style={{ border: 0 }}
        referrerPolicy="no-referrer-when-downgrade"
        src={`https://maps.google.com/maps?q=${lat},${lng}&z=16&output=embed`} />
    );
  }
  return (
    <div className="map-facade" style={{ height: 320, display: "grid", placeItems: "center", background: "#eef2f7" }}>
      <p>{label}</p>
      <button type="button" onClick={() => setLive(true)}>Show map</button>
      <a href={directions} target="_blank" rel="noopener">Get directions</a>
    </div>
  );
}
