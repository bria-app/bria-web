"use client";

import { useEffect } from "react";

/** How many parts of the screen hold something typed that leaving would throw away. */
let pending = 0;
export const hasUnsaved = () => pending > 0;

/** Marks this screen as half done, so bria asks before taking her somewhere else. */
export function useUnsaved(unsaved: boolean): void {
  useEffect(() => {
    if (!unsaved) return;
    pending += 1;
    return () => {
      pending -= 1;
    };
  }, [unsaved]);
}
