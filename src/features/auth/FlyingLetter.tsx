/** The code on its way: a letter slips into its envelope, bria's dot seals it and it takes off. */
export function FlyingLetter() {
  return (
    <span aria-hidden className="letter-flight">
      <svg viewBox="0 0 96 72" className="h-[72px] w-24 overflow-visible">
        <path className="letter-trail" pathLength={1} d="M-46 78 C-24 70 -8 62 6 50" fill="none" stroke="rgb(var(--c-primary))" strokeWidth="3" strokeLinecap="round" />
        <path className="letter-trail" pathLength={1} d="M-30 92 C-10 84 8 78 24 68" fill="none" stroke="rgb(var(--c-primary) / 0.5)" strokeWidth="2" strokeLinecap="round" />
        <rect x="4" y="14" width="88" height="56" rx="10" fill="rgb(var(--c-primary-hover))" />
        <g className="letter-sheet">
          <rect x="14" y="8" width="68" height="46" rx="6" fill="#fff" />
          {[0, 1, 2, 3, 4, 5].map((i) => (
            <circle key={i} cx={27 + i * 8.4} cy="24" r="2.6" fill="#141414" />
          ))}
        </g>
        <path d="M4 26 L44 50 Q48 52 52 50 L92 26 V60 Q92 70 82 70 H14 Q4 70 4 60 Z" fill="rgb(var(--c-primary))" />
        <path className="letter-flap" d="M6 20 Q8 14 14 14 H82 Q88 14 90 20 L53 45 Q48 48 43 45 Z" fill="#ffd27a" />
        <circle className="letter-seal" cx="48" cy="45" r="8" fill="#141414" />
      </svg>
    </span>
  );
}
