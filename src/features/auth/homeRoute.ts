import { getRole } from "@/services/auth";
import { START_SCREEN_KEY } from "@/hooks/useDevicePref";
import { isOnboardingPending } from "@/features/onboarding/progress";

function startsInEmit(): boolean {
  try {
    return window.localStorage.getItem(START_SCREEN_KEY) === "emitir";
  } catch {
    return false;
  }
}

/** Where a signed-in person starts: sellers at the till, new accounts in the welcome flow, owners in Hoy (or in «Emitir», if this device chose it). */
export function homeRoute(): string {
  if (getRole() === "seller") return "/sales/new";
  if (startsInEmit()) return "/emitir";
  return isOnboardingPending() ? "/welcome" : "/dashboard";
}
