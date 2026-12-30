import { createContext, useContext, useEffect } from "react";

/** Lets a form tell the sign-in stage that bria is busy: the orb thinks and the breeze quickens. */
export const StageContext = createContext<(busy: boolean) => void>(() => {});

export function useBusyStage(busy: boolean) {
  const setBusy = useContext(StageContext);
  useEffect(() => {
    setBusy(busy);
    return () => setBusy(false);
  }, [busy, setBusy]);
}
