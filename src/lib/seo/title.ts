/**
 * Fit a page title into the ~65 characters Google shows, by dropping trailing
 * " | " segments (brand first, then the least specific detail). Words are never cut,
 * so a long first segment stays whole.
 */
export function fitTitle(text: string, max = 65): string {
  // "C-Peptide (C-peptide)" says the same thing twice.
  const clean = text
    .replace(/([^|()]+?) \(([^()]+)\)/g, (all, name: string, alias: string) =>
      name.trim().toLowerCase().endsWith(alias.trim().toLowerCase()) ? name : all)
    // Long stock ending on imported test pages; the first topics carry the search intent.
    .replace(": Uses, Preparation, Results, Limitations & FAQs", ": Uses & Results")
    .replace(/\s+/g, " ")
    .trim();
  const parts = clean.split(" | ");
  while (parts.length > 1 && [...parts.join(" | ")].length > max) parts.pop();
  return parts.join(" | ");
}
