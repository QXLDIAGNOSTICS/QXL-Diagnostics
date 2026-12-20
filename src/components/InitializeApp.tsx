"use client";
import { useEffect } from 'react';
import { cmsStore } from '../lib/cmsStore';

/**
 * Initializes app by syncing settings from backend API.
 * Runs once on first load and merges admin-configured values with defaults.
 * Should be placed near root of layout for early execution.
 */
export default function InitializeApp() {
  useEffect(() => {
    // Audit A07 (19 Dec 2026): an admin activity log was found in public browser storage.
    // Admin logs live on the server; remove any copy left behind by an older admin build.
    try {
      localStorage.removeItem("qxl_cms_logs");
    } catch {
      /* storage unavailable */
    }
    // Sync settings from API on first load
    cmsStore.syncSettingsFromAPI();
  }, []);

  return null; // Invisible component
}
