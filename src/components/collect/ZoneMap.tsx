"use client";

import "leaflet/dist/leaflet.css";
import React, { useEffect, useRef, useState } from "react";
import type * as Leaflet from "leaflet";

const TILE_URL = process.env.NEXT_PUBLIC_MAP_TILE_URL || "https://tile.openstreetmap.org/{z}/{x}/{y}.png";
const ATTRIBUTION = process.env.NEXT_PUBLIC_MAP_ATTRIBUTION || "&copy; OpenStreetMap contributors";
const BENGALURU: [number, number] = [12.9716, 77.5946];

export type LatLng = [number, number];

export interface OtherFence {
  name: string;
  polygon: LatLng[] | null;
  center: LatLng | null;
  radiusKm: number | null;
}

/**
 * Geofence editor. In "polygon" mode a click adds a corner and corners can
 * be dragged; in "radius" mode a click moves the centre. In "test" mode a
 * click reports the point to [onTestPoint] without changing the fence.
 */
export default function ZoneMap({
  mode,
  polygon,
  center,
  radiusKm,
  others,
  testPoint,
  onPolygonChange,
  onCenterChange,
  onTestPoint,
}: {
  mode: "polygon" | "radius" | "test" | "none";
  polygon: LatLng[];
  center: LatLng | null;
  radiusKm: number | null;
  others: OtherFence[];
  testPoint: { point: LatLng; ok: boolean } | null;
  onPolygonChange: (p: LatLng[]) => void;
  onCenterChange: (c: LatLng) => void;
  onTestPoint: (p: LatLng) => void;
}) {
  const el = useRef<HTMLDivElement>(null);
  const map = useRef<Leaflet.Map | null>(null);
  const lib = useRef<typeof Leaflet | null>(null);
  const shapes = useRef<Leaflet.LayerGroup | null>(null);
  const context = useRef<Leaflet.LayerGroup | null>(null);
  const fittedFor = useRef<string | null>(null);
  const [ready, setReady] = useState(false);
  // Handlers change every render; the map's click listener reads the latest.
  const latest = useRef({ mode, polygon, onPolygonChange, onCenterChange, onTestPoint });
  useEffect(() => {
    latest.current = { mode, polygon, onPolygonChange, onCenterChange, onTestPoint };
  });

  useEffect(() => {
    let cancelled = false;
    (async () => {
      const L = (await import("leaflet")).default;
      if (cancelled || !el.current || map.current) return;
      lib.current = L;
      const m = L.map(el.current, { center: BENGALURU, zoom: 12, doubleClickZoom: false });
      L.tileLayer(TILE_URL, { attribution: ATTRIBUTION, maxZoom: 19 }).addTo(m);
      context.current = L.layerGroup().addTo(m);
      shapes.current = L.layerGroup().addTo(m);
      m.on("click", (e: Leaflet.LeafletMouseEvent) => {
        const p: LatLng = [round(e.latlng.lat), round(e.latlng.lng)];
        const cur = latest.current;
        if (cur.mode === "polygon") cur.onPolygonChange([...cur.polygon, p]);
        else if (cur.mode === "radius") cur.onCenterChange(p);
        else if (cur.mode === "test") cur.onTestPoint(p);
      });
      map.current = m;
      setReady(true);
    })();
    return () => {
      cancelled = true;
      map.current?.remove();
      map.current = null;
    };
  }, []);

  // Other zones, faint, for context.
  useEffect(() => {
    const L = lib.current;
    if (!ready || !L || !context.current) return;
    context.current.clearLayers();
    for (const o of others) {
      const style = { color: "#64748b", weight: 1, dashArray: "4 4", fillOpacity: 0.05 };
      if (o.polygon && o.polygon.length >= 3) L.polygon(o.polygon, style).bindTooltip(o.name).addTo(context.current);
      if (o.center && o.radiusKm) L.circle(o.center, { ...style, radius: o.radiusKm * 1000 }).bindTooltip(o.name).addTo(context.current);
    }
  }, [ready, others]);

  // The fence being edited.
  useEffect(() => {
    const L = lib.current;
    const m = map.current;
    if (!ready || !L || !m || !shapes.current) return;
    const layer = shapes.current;
    layer.clearLayers();
    const fill = { color: "#1f4fe0", weight: 2, fillColor: "#3b7bff", fillOpacity: 0.18 };
    const bounds: LatLng[] = [];

    if (polygon.length >= 2) {
      (polygon.length >= 3 ? L.polygon(polygon, fill) : L.polyline(polygon, fill)).addTo(layer);
    }
    polygon.forEach((p, i) => {
      bounds.push(p);
      const handle = L.marker(p, {
        draggable: mode === "polygon",
        icon: L.divIcon({
          className: "",
          html: `<div style="width:14px;height:14px;border-radius:50%;background:#fff;border:3px solid #1f4fe0;box-shadow:0 1px 4px rgba(0,0,0,.3)"></div>`,
          iconSize: [14, 14],
          iconAnchor: [7, 7],
        }),
        title: `Corner ${i + 1}`,
      }).addTo(layer);
      handle.on("dragend", () => {
        const ll = handle.getLatLng();
        const next = [...latest.current.polygon];
        next[i] = [round(ll.lat), round(ll.lng)];
        latest.current.onPolygonChange(next);
      });
      if (mode === "polygon") {
        handle.on("contextmenu", () => {
          latest.current.onPolygonChange(latest.current.polygon.filter((_, j) => j !== i));
        });
      }
    });

    if (center) {
      bounds.push(center);
      L.circleMarker(center, { radius: 6, color: "#1f4fe0", fillColor: "#1f4fe0", fillOpacity: 1 }).addTo(layer);
      if (radiusKm && radiusKm > 0) {
        const c = L.circle(center, { ...fill, radius: radiusKm * 1000 }).addTo(layer);
        const b = c.getBounds();
        bounds.push([b.getSouth(), b.getWest()], [b.getNorth(), b.getEast()]);
      }
    }

    if (testPoint) {
      L.circleMarker(testPoint.point, {
        radius: 9,
        color: "#fff",
        weight: 3,
        fillColor: testPoint.ok ? "#059669" : "#dc2626",
        fillOpacity: 1,
      }).addTo(layer);
    }

    // Fit once per fence shape so editing doesn't keep jumping the view.
    const key = JSON.stringify([polygon.length ? polygon[0] : null, center, radiusKm]);
    if (bounds.length && fittedFor.current !== key && (polygon.length >= 3 || radiusKm)) {
      fittedFor.current = key;
      m.fitBounds(L.latLngBounds(bounds), { padding: [40, 40], maxZoom: 15 });
    }
  }, [ready, polygon, center, radiusKm, mode, testPoint]);

  // Leaflet adds its own classes to the map element, so React must never
  // re-render that element's className; the cursor lives on a wrapper.
  return (
    <div className={mode === "none" ? "" : "[&_.leaflet-container]:cursor-crosshair"}>
      <div ref={el} className="h-[460px] w-full overflow-hidden rounded-xl border border-slate-200 dark:border-gray-800" />
    </div>
  );
}

const round = (v: number) => Math.round(v * 1e6) / 1e6;
