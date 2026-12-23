import { Footer } from "@/components/layout/Footer";
import { Navbar } from "@/components/layout/Navbar";
import { DestinationExplorer } from "@/components/sections/DestinationExplorer";
import { EditorialManifesto } from "@/components/sections/EditorialManifesto";
import { HeroSection } from "@/components/sections/HeroSection";
import { JourneyPlannerSection } from "@/components/sections/JourneyPlannerSection";
import { SeasonalShowcase } from "@/components/sections/SeasonalShowcase";
import { destinationService } from "@/server/services/destination.service";

export default async function HomePage() {
  const destinations = await destinationService.list();
  const plannerDestinations = destinations.map(
    ({ slug, name, province, priceFromVnd }) => ({
      slug,
      name,
      province,
      priceFromVnd,
    }),
  );

  return (
    <>
      <Navbar variant="overlay" />
      <main>
        <HeroSection />
        <EditorialManifesto />
        <DestinationExplorer destinations={destinations} />
        <SeasonalShowcase />
        <JourneyPlannerSection destinations={plannerDestinations} />
      </main>
      <Footer />
    </>
  );
}
