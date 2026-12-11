import type { Metadata } from "next";
import { RegistrationPageClient } from "@/components/register/RegistrationPageClient";

export const metadata: Metadata = {
  title: "Register | SPARKON 2K26 — Dec 21 & 22, 2026",
  description:
    "Common registration portal for SPARKON 2K26 (December 21 & 22, 2026) at Karpagam Academy of Higher Education, Coimbatore — register for Day 1 Competitions and the Day 2 Student Innovation Expo.",
};

export default function RegisterPage() {
  return <RegistrationPageClient />;
}
