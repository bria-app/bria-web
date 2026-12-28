import type { Metadata } from "next";
import { EmitScreen } from "@/features/emission/EmitScreen";

export const metadata: Metadata = { title: "Emitir" };

export default function EmitPage() {
  return <EmitScreen />;
}
