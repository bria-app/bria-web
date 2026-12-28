import type { Dictation } from "@/types/emission";

/** What was heard, and what has to be looked at (a number that does not check out, a missing price). */
export function HeardPanel({ heard }: { heard: Dictation }) {
  if (!heard.transcript && !heard.doubts.length) return null;
  return (
    <div className="flex flex-col gap-2 rounded-2xl bg-surface-muted p-4 text-[14px]">
      {heard.transcript && <p className="break-words text-text-secondary">Escuché: «{heard.transcript}»</p>}
      {heard.doubts.length > 0 && (
        <ul className="flex flex-col gap-1.5 text-[15px] font-semibold text-warning">
          {heard.doubts.map((doubt, i) => (
            <li key={i} className="break-words">
              {doubt}
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
