/**
 * Fit a meta description into the ~155–160 characters Google shows in a snippet.
 * Long descriptions get cut mid-word by Google; trimming here keeps the snippet
 * ending on a full sentence (preferred) or a whole word.
 */
export function fitDescription(text: string | null | undefined, max = 158): string {
  const clean = String(text ?? "").replace(/\s+/g, " ").trim();
  if (clean.length <= max) return clean;
  const window = clean.slice(0, max);
  const sentenceEnd = Math.max(window.lastIndexOf(". "), window.lastIndexOf("! "), window.lastIndexOf("? "));
  if (sentenceEnd >= 100) return window.slice(0, sentenceEnd + 1);
  const cut = window.slice(0, max - 1);
  const lastSpace = cut.lastIndexOf(" ");
  return `${(lastSpace > 80 ? cut.slice(0, lastSpace) : cut).replace(/[\s,;:—–-]+$/, "")}…`;
}
