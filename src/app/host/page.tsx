import type { Metadata } from "next";
import { HostDeskClient } from "@/components/host/HostDeskClient";

export const metadata: Metadata = {
  title: "Host Check-In & Payment Desk | SPARKON 2K26",
  description: "Organizer-only on-spot check-in and payment verification desk.",
  robots: {
    index: false,
    follow: false,
  },
};

export default function HostPage() {
  return <HostDeskClient />;
}
