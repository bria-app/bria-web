import { units } from "./format";

/** Says which units the margin leaves out because nobody wrote what they cost. */
export function missingCostNote(margin: unknown, without: number | undefined): string | null {
  if (!without) return null;
  return margin == null ? "Falta el costo de tus productos" : `Sin contar ${units(without)} sin costo`;
}
