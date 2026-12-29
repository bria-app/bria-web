import type { Metadata } from "next";
import { ActivationScreen } from "@/features/emission/activation/ActivationScreen";

export const metadata: Metadata = { title: "Activar emisión real" };

export default function ActivationPage() {
  return <ActivationScreen />;
}
