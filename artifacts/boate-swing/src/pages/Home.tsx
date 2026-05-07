import Navbar from "@/components/layout/Navbar";
import Hero from "@/components/sections/Hero";
import About from "@/components/sections/About";
import Schedule from "@/components/sections/Schedule";
import Gallery from "@/components/sections/Gallery";
import Pricing from "@/components/sections/Pricing";
import FAQ from "@/components/sections/FAQ";
import Events from "@/components/sections/Events";
import Team from "@/components/sections/Team";
import Contact from "@/components/sections/Contact";
import Footer from "@/components/layout/Footer";

export default function Home() {
  return (
    <div className="flex flex-col min-h-screen bg-background">
      <Navbar />
      <main className="flex-1">
        <Hero />
        <About />
        <Schedule />
        <Gallery />
        <Pricing />
        <FAQ />
        <Events />
        <Team />
        <Contact />
      </main>
      <Footer />
    </div>
  );
}
