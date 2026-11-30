/**
 * Client-side prescription file checks (audit 30 Nov 2026, QXL-017).
 *
 * Defence in depth only: the backend MUST repeat size, type and magic-byte checks, quarantine and
 * virus-scan the file, store it privately under a random key and serve it only through
 * short-lived signed URLs to the authorised patient. Never trust these checks alone.
 */
export const MAX_PRESCRIPTION_BYTES = 10 * 1024 * 1024; // 10 MB
export const PRESCRIPTION_ACCEPT = ".pdf,.jpg,.jpeg,.png,.webp";

type Kind = "pdf" | "jpeg" | "png" | "webp";
const EXT_KIND: Record<string, Kind> = { ".pdf": "pdf", ".jpg": "jpeg", ".jpeg": "jpeg", ".png": "png", ".webp": "webp" };

function sniff(b: Uint8Array): Kind | null {
  if (b.length >= 5 && b[0] === 0x25 && b[1] === 0x50 && b[2] === 0x44 && b[3] === 0x46 && b[4] === 0x2d) return "pdf"; // %PDF-
  if (b.length >= 3 && b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff) return "jpeg";
  if (b.length >= 8 && b[0] === 0x89 && b[1] === 0x50 && b[2] === 0x4e && b[3] === 0x47 && b[4] === 0x0d && b[5] === 0x0a && b[6] === 0x1a && b[7] === 0x0a) return "png";
  if (b.length >= 12 && b[0] === 0x52 && b[1] === 0x49 && b[2] === 0x46 && b[3] === 0x46 && b[8] === 0x57 && b[9] === 0x45 && b[10] === 0x42 && b[11] === 0x50) return "webp";
  return null;
}

/** Returns an error message, or null when the file passes. */
export async function validatePrescriptionFile(file: File): Promise<string | null> {
  if (file.size === 0) return "This file is empty. Please choose a clear photo or PDF of your prescription.";
  if (file.size > MAX_PRESCRIPTION_BYTES) {
    return `File size exceeds the 10MB limit (selected: ${(file.size / (1024 * 1024)).toFixed(1)}MB). Please upload a smaller image or compressed PDF.`;
  }
  const ext = "." + (file.name.split(".").pop() || "").toLowerCase();
  const expected = EXT_KIND[ext];
  if (!expected) return "Invalid file format. Please upload a clear photo (.jpg, .png, .webp) or PDF (.pdf) of your medical prescription.";
  const head = new Uint8Array(await file.slice(0, 16).arrayBuffer());
  if (sniff(head) !== expected) {
    return "This file's contents don't match its type. Please upload an unedited photo (.jpg, .png, .webp) or PDF of your prescription.";
  }
  return null;
}
