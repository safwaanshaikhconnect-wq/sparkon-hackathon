import { Hero } from "@/components/sections/Hero";
import { MarqueeStrip } from "@/components/sections/MarqueeStrip";
import { AboutSection } from "@/components/sections/AboutSection";
import { KineticManifesto } from "@/components/sections/KineticManifesto";
import { JourneySection } from "@/components/sections/JourneySection";
import { TracksSection } from "@/components/sections/TracksSection";
import { ExpoSection } from "@/components/sections/ExpoSection";
import { ScheduleSection } from "@/components/sections/ScheduleSection";
import { PrizesSection } from "@/components/sections/PrizesSection";
import { RegisterCTASection } from "@/components/sections/RegisterCTASection";
import { OrganizersSponsorsSection } from "@/components/sections/OrganizersSponsorsSection";
import { FaqSection } from "@/components/sections/FaqSection";

export default function HomePage() {
  return (
    <>
      <Hero />
      <MarqueeStrip />
      <AboutSection />
      <KineticManifesto />
      <JourneySection />
      <TracksSection />
      <ExpoSection />
      <ScheduleSection />
      <PrizesSection />
      <RegisterCTASection />
      <OrganizersSponsorsSection />
      <FaqSection />
    </>
  );
}
