"use client";

import { useEffect, useRef } from "react";

export interface SpaceKey {
  /** Space was pressed: start, or finish what is recording. */
  press: () => void;
  /** Let go after holding it, like a walkie-talkie. */
  release: () => void;
}

const claims: { current: SpaceKey }[] = [];
/** Who answers to Space on this screen; bria does when nobody claims it (see AssistantProvider). */
export const spaceOwner = (): SpaceKey | null => claims.at(-1)?.current ?? null;

/** While mounted, Space does this instead of waking bria. */
export function useSpaceKey(key: SpaceKey, active = true): void {
  const latest = useRef(key);
  useEffect(() => {
    latest.current = key;
  });
  useEffect(() => {
    if (!active) return;
    claims.push(latest);
    return () => {
      claims.splice(claims.indexOf(latest), 1);
    };
  }, [active]);
}
