import type { Metadata } from "next";
import { RegistrationPageClient } from "@/components/register/RegistrationPageClient";

export const metadata: Metadata = {
  title: "Register | Sparkon Hackathon — 14 December 2026",
  description:
    "Register your team of 2 to 4 builders for Sparkon Hackathon on 14 December 2026 at Karpagam Academy of Higher Education (KAHE), Coimbatore. Theme: UN Sustainable Development Goals.",
};

export default function RegisterPage() {
  return <RegistrationPageClient />;
}
