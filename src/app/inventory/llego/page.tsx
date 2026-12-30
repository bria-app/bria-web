import type { Metadata } from "next";
import { ArrivalScreen } from "@/features/inventory/arrival/ArrivalScreen";

export const metadata: Metadata = { title: "Llegó mercadería" };

export default function ArrivalPage() {
  return <ArrivalScreen />;
}
