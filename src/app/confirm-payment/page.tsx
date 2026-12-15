import type { Metadata } from "next";
import { ConfirmPaymentClient } from "@/components/register/ConfirmPaymentClient";

export const metadata: Metadata = {
  title: "Confirm Payment | SPARKON 2K26 — Dec 21 & 22, 2026",
  description:
    "Upload your payment Transaction ID and screenshot for an existing SPARKON 2K26 registration at Karpagam Academy of Higher Education, Coimbatore.",
};

export default function ConfirmPaymentPage() {
  return <ConfirmPaymentClient />;
}
