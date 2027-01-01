import { vocabularyApi } from "@/services/api/vocabulary";

/**
 * Sends what was heard against what she left written, once it was saved. Returns what to tell her, or
 * null. It never gets in the way: the sale is already done.
 */
export async function learnFrom(companyId: string, lines: { heard?: string; final: string }[]): Promise<string | null> {
  const corrections = lines.flatMap((l) => (l.heard && l.final.trim() && l.heard.trim() !== l.final.trim() ? [{ heard: l.heard, final: l.final.trim() }] : []));
  if (!corrections.length) return null;
  try {
    const learned = await vocabularyApi.learn(companyId, corrections);
    return learned.length ? `Aprendí: ${learned.map((w) => `«${w.heard}» es ${w.meant}`).join(", ")}.` : null;
  } catch {
    return null;
  }
}
