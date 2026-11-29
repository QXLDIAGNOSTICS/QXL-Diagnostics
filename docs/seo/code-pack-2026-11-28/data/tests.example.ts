/**
 * data/tests.example.ts — ONE example record showing the catalogue shape (lib/test-catalogue.ts).
 * EXAMPLE ONLY: every (clinical) field must be written or verified by a QXL consultant, and every
 * reference URL must be a real, opened source. Export your real catalogue in this shape.
 */
import type { LabTestRecord } from "@/lib/test-catalogue";

export const VITAMIN_D_EXAMPLE: LabTestRecord = {
  slug: "vitamin-d-test",
  path: "/vitamin-d-test",
  name: "Vitamin D (25-Hydroxy) Test",
  alternateNames: ["25-OH Vitamin D", "Vitamin D Total"],
  specialty: "Endocrinology",
  priceInr: 410,
  homeCollectionFeeInr: 0,
  priceUpdated: "2026-11-26",
  reportHours: 12,                                   // CONFIRM: one TAT used everywhere
  sample: { type: "Blood (serum)", container: "Gel tube (SST)", volume: "3 mL", stability: "TODO (clinical)" },
  fasting: "Not required",
  preparation: "No special preparation. Tell us about vitamin D or biotin supplements.",
  method: "TODO (clinical): e.g. Electrochemiluminescence immunoassay (ECLIA)",
  analyser: "TODO (clinical): e.g. Roche cobas e801",
  referenceIntervalSource: "TODO (clinical)",
  answerBlock:
    "The vitamin D test measures 25-hydroxyvitamin D in blood, the best marker of your body's vitamin D stores. " +
    "At QXL Diagnostics, Bengaluru, it costs ₹410 with free home sample collection, needs no fasting, and the report " +
    "is usually ready in about 12 hours.",
  whenToOrder: ["TODO (clinical)"],
  interferences: ["TODO (clinical)"],
  clinicianNote: "TODO (clinical)",
  usedToDiagnose: ["Vitamin D deficiency"],
  scope: [
    { facilitySlug: "kengeri-main-lab", performedHere: true, inNablScope: true }, // CONFIRM against scope document
    { facilitySlug: "yelahanka-north-hub", performedHere: false, inNablScope: false },
  ],
  reviewedBy: { path: "/dr-shantakumar-muruda", name: "Dr. Shantakumar Muruda", credentials: "MD (Biochemistry)" },
  lastReviewed: "2026-11-28",
  references: [
    { title: "TODO: guideline title", publisher: "TODO", year: 2024, url: "https://example.org/replace-with-real-source" },
  ],
};
