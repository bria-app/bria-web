import type { Metadata } from "next";
import { ClosingScreen } from "@/features/closing/ClosingScreen";

export const metadata: Metadata = { title: "Cierre del día" };

export default function ClosingPage() {
  return <ClosingScreen />;
}
