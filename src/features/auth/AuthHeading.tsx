/** Title, one line of help and the error of a sign-in step. */
export function AuthHeading({ title, error, children }: { title: string; error?: string | null; children: React.ReactNode }) {
  return (
    <>
      <header className="flex flex-col gap-1.5">
        <h2 className="font-display text-[32px] font-bold leading-tight tracking-[-0.03em]">{title}</h2>
        <p className="text-[15px] leading-relaxed text-text-secondary">{children}</p>
      </header>
      {error && (
        <p role="alert" className="auth-shake rounded-xl bg-danger-soft px-4 py-3 text-sm font-medium text-danger">
          {error}
        </p>
      )}
    </>
  );
}
