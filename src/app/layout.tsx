import type { Metadata } from "next";
import { Unbounded, Caveat, Space_Grotesk } from "next/font/google";
import "./globals.css";
import { SmoothScroll } from "@/components/layout/SmoothScroll";
import { Navbar } from "@/components/layout/Navbar";
import { Footer } from "@/components/layout/Footer";

const fontDisplay = Unbounded({
  variable: "--font-display",
  subsets: ["latin"],
  display: "swap",
});

const fontAccent = Caveat({
  variable: "--font-accent",
  subsets: ["latin"],
  display: "swap",
});

const fontBody = Space_Grotesk({
  variable: "--font-body",
  subsets: ["latin"],
  display: "swap",
});

export const metadata: Metadata = {
  title: "SPARKON 2K26 | Two-Day Inter-College Events & Innovation Expo",
  icons: {
    icon: "/favicon.ico",
    apple: "/icon.png",
  },
  description:
    "SPARKON 2K26 (December 21 & 22, 2026) at Karpagam Academy of Higher Education, Coimbatore — two-day inter-college technical & non-technical competitions and Student Innovation Expo, organised by Rotaract Club of KAHE, AI Spark Club, and the Department of AI & Data Science.",
  keywords: [
    "SPARKON 2K26",
    "KAHE",
    "Karpagam Academy of Higher Education",
    "Rotaract Club of KAHE",
    "AI Spark Club",
    "Department of AI & Data Science",
    "Student Innovation Expo",
    "Datathon",
    "AI Quiz",
    "Hackathon",
    "Coimbatore College Fest",
  ],
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className="dark">
      <body
        className={`${fontDisplay.variable} ${fontAccent.variable} ${fontBody.variable} antialiased bg-[var(--bg)] text-[var(--fg)] min-h-screen flex flex-col`}
      >
        <SmoothScroll>
          <Navbar />
          <main className="flex-1 w-full overflow-x-clip">{children}</main>
          <Footer />
        </SmoothScroll>
      </body>
    </html>
  );
}
