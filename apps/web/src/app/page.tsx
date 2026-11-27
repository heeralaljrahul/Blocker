import { Nav } from "@/components/Nav";
import { Hero } from "@/components/Hero";
import { WhyFocus } from "@/components/WhyFocus";
import { HowItWorks } from "@/components/HowItWorks";
import { ScheduleSpotlight } from "@/components/ScheduleSpotlight";
import { Research } from "@/components/Research";
import { Features } from "@/components/Features";
import { Pricing } from "@/components/Pricing";
import { Testimonials } from "@/components/Testimonials";
import { Platforms } from "@/components/Platforms";
import { Faq } from "@/components/Faq";
import { Sources } from "@/components/Sources";
import { Footer } from "@/components/Footer";

export default function HomePage() {
  return (
    <>
      <Nav />
      <main id="main">
        <Hero />
        <WhyFocus />
        <HowItWorks />
        <ScheduleSpotlight />
        <Research />
        <Features />
        <Pricing />
        <Testimonials />
        <Platforms />
        <Faq />
        <Sources />
      </main>
      <Footer />
    </>
  );
}
