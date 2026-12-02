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
  title: "Sparkon Hackathon | 8-Hour Rapid SDG Hackathon",
  description:
    "Sparkon Hackathon is an 8-hour rapid sprint focused on the UN Sustainable Development Goals, jointly hosted by the Rotaract Club of Karpagam Academy of Higher Education and AI Spark.",
  keywords: [
    "Sparkon Hackathon",
    "SDG Hackathon",
    "Sustainable Development Goals",
    "Rotaract Club of KAHE",
    "AI Spark",
    "Karpagam Academy of Higher Education",
    "Coimbatore Hackathon",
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
