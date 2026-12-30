import { cn } from "@/lib/utils";
import { passwordStrength } from "./validation";

const STRENGTH = [
  { label: "", className: "" },
  { label: "Débil", className: "bg-danger" },
  { label: "Aceptable", className: "bg-warning" },
  { label: "Fuerte", className: "bg-success" },
];

export function PasswordStrength({ password }: { password: string }) {
  if (!password) return null;
  const strength = passwordStrength(password);
  return (
    <div className="flex items-center gap-3" aria-live="polite">
      <div className="flex flex-1 gap-1.5" aria-hidden>
        {[1, 2, 3].map((step) => (
          <span key={step} className={cn("h-1.5 flex-1 rounded-full bg-surface-muted transition-colors", strength >= step && STRENGTH[strength].className)} />
        ))}
      </div>
      <span className="w-20 text-right text-[12px] font-semibold text-text-secondary">{STRENGTH[strength].label}</span>
    </div>
  );
}
