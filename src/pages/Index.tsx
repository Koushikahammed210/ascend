
import Hero from "@/components/Hero";
import Features from "@/components/Features";
import DashboardPreview from "@/components/DashboardPreview";
import CTA from "@/components/CTA";

const Index = () => {
  console.log("Index page is rendering");
  
  return (
    <div className="min-h-screen w-full">
      <Hero />
      <Features />
      <DashboardPreview />
      <CTA />
    </div>
  );
};

export default Index;