"use client";

import { useState } from "react";
import { Switch } from "@/components/ui/Switch";
import { useToast } from "@/components/ui/Toast";
import { usersApi } from "@/services/api/users";
import type { SellerPermission, UserDTO } from "@/types/api";

const POWERS: { id: SellerPermission; label: string; text: string }[] = [
  { id: "issue_documents", label: "Emitir boletas y facturas", text: "Al cobrar en la caja. Las reales piden además tu clave de emisión." },
  { id: "take_stock", label: "Contar prendas", text: "Arma la lista en la app; alguien la revisa antes de guardar." },
  { id: "save_stock", label: "Guardar en el inventario", text: "Guarda lo que contó sin que nadie lo revise." },
  { id: "see_costs", label: "Ver los costos", text: "Cuánto te costó cada prenda." },
  { id: "see_suppliers", label: "Ver los proveedores", text: "A quién le compras." },
];

/** What this seller may do besides selling. Each switch is saved at once. */
export function SellerPowers({ user, companyId, onChanged }: { user: UserDTO; companyId: string; onChanged: () => void }) {
  const toast = useToast();
  const [now, setNow] = useState(user.permissions ?? []);
  const [saving, setSaving] = useState(false);

  const change = async (id: SellerPermission, on: boolean) => {
    const next = new Set(now);
    if (on) next.add(id);
    else next.delete(id);
    // Who saves also counts.
    if (on && id === "save_stock") next.add("take_stock");
    if (!on && id === "take_stock") next.delete("save_stock");
    const before = now;
    setNow([...next]);
    setSaving(true);
    try {
      await usersApi.update(companyId, user.id, { permissions: [...next] });
      onChanged();
    } catch (err) {
      setNow(before);
      toast(err instanceof Error ? err.message : "No se pudo guardar. Inténtalo de nuevo.");
    } finally {
      setSaving(false);
    }
  };

  return (
    <section aria-label="Permisos">
      <h3 className="mb-2 text-[15px] font-semibold text-text-primary">Qué más puede hacer</h3>
      <ul className="divide-y divide-border rounded-xl border border-border">
        {POWERS.map((p) => (
          <li key={p.id} className="flex items-center justify-between gap-4 px-3.5 py-3">
            <span>
              <span className="block text-sm font-semibold text-text-primary">{p.label}</span>
              <span className="block text-[12.5px] text-text-muted">{p.text}</span>
            </span>
            <Switch label={p.label} checked={now.includes(p.id)} disabled={saving} onChange={(on) => void change(p.id, on)} />
          </li>
        ))}
      </ul>
    </section>
  );
}
