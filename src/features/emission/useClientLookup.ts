"use client";

import { useEffect, useRef, useState } from "react";
import type { ClientData } from "@/features/pos/client";
import { isValidDni, isValidRuc } from "@/features/pos/peru";
import { emissionApi } from "@/services/api/emission";

interface Lookup {
  number: string;
  state: "loading" | "found" | "failed";
  message: string;
}

/**
 * Brings the name when the DNI or RUC is complete. On a RUC the official name replaces what was
 * dictated, because the factura must carry it; on a DNI it only fills an empty name.
 */
export function useClientLookup(companyId: string | null, client: ClientData, onChange: (client: ClientData) => void): Lookup | null {
  const [lookup, setLookup] = useState<Lookup | null>(null);
  const latest = useRef({ client, onChange });
  useEffect(() => {
    latest.current = { client, onChange };
  });

  const number = client.docNumber;
  const complete = isValidRuc(number) || isValidDni(number);
  useEffect(() => {
    if (!companyId || !complete) return;
    const isRuc = number.length === 11;
    if (!isRuc && latest.current.client.name.trim()) return;
    let current = true;
    // A short wait: typing over a finished number must not ask for each one.
    const timer = window.setTimeout(async () => {
      setLookup({ number, state: "loading", message: "Buscando el nombre…" });
      try {
        const found = await emissionApi.client(companyId, number);
        if (!current) return;
        const { client: now, onChange: change } = latest.current;
        if (isRuc || !now.name.trim()) change({ ...now, name: found.name, address: found.address || now.address });
        setLookup({ number, state: "found", message: found.warning });
      } catch (err) {
        if (current) setLookup({ number, state: "failed", message: err instanceof Error ? err.message : "No encontramos el nombre. Escríbelo tú." });
      }
    }, 300);
    return () => {
      current = false;
      window.clearTimeout(timer);
    };
  }, [companyId, number, complete]);

  return lookup?.number === number ? lookup : null;
}
