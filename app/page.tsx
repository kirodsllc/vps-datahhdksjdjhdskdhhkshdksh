import { DesktopHeader } from "@/components/desktopHeader"
import { MobileHeader } from "@/components/MobileHeader"
import { HeroSection } from "@/components/hero-section"
import { SocialProof } from "@/components/social-proof"
import { AnimatedSection } from "@/components/animated-section"
import Image from "next/image"
import dynamic from "next/dynamic"

// Dynamic imports for better performance
const AuroraShader = dynamic(() => import("@/components/background-overlay"), {
  loading: () => <div className="w-full h-full bg-background" />
})

const BentoSection = dynamic(() => import("@/components/bento-section").then(mod => ({ default: mod.BentoSection })), {
  loading: () => <div className="w-full h-96 bg-background animate-pulse" />
})

const LargeTestimonial = dynamic(() => import("@/components/large-testimonial").then(mod => ({ default: mod.LargeTestimonial })), {
  loading: () => <div className="w-full h-64 bg-background animate-pulse" />
})

const PricingSection = dynamic(() => import("@/components/pricing-section").then(mod => ({ default: mod.PricingSection })), {
  loading: () => <div className="w-full h-96 bg-background animate-pulse" />
})

const TestimonialGridSection = dynamic(() => import("@/components/testimonial-grid-section").then(mod => ({ default: mod.TestimonialGridSection })), {
  loading: () => <div className="w-full h-96 bg-background animate-pulse" />
})

const FAQSection = dynamic(() => import("@/components/faq-section").then(mod => ({ default: mod.FAQSection })), {
  loading: () => <div className="w-full h-64 bg-background animate-pulse" />
})

const CTASection = dynamic(() => import("@/components/cta-section").then(mod => ({ default: mod.CTASection })), {
  loading: () => <div className="w-full h-64 bg-background animate-pulse" />
})

const FooterSection = dynamic(() => import("@/components/footer-section").then(mod => ({ default: mod.FooterSection })), {
  loading: () => <div className="w-full h-32 bg-background animate-pulse" />
})

export default function LandingPage() {
  return (
    <div className="min-h-screen bg-background relative overflow-hidden p-0 m-0">
      {/* Responsive Headers */}
      <DesktopHeader />
      <MobileHeader />
      
      {/* Full-screen Hero Section */}
      <div className="relative z-10">
        <HeroSection />
      </div>
      
      {/* Theme Color Gradient Background */}
      <div className="fixed inset-0 top-[100vh] w-full h-screen z-0">
        <div className="w-full h-full bg-gradient-to-br from-green-400/50 via-cyan-400/60 via-primary/50 to-purple-500/50 animate-pulse" style={{ animationDuration: '8s' }}></div>
      </div>
        
      {/* Dashboard Preview Section - Mobile Only */}
      <div className="relative z-20 flex justify-center px-4 -mt-64 md:-mt-48 lg:hidden">
        <AnimatedSection delay={0.1}>
          <div className="w-[calc(100vw-32px)] md:w-[1160px] max-w-[90vw]">
            <div className="bg-primary-light/30 rounded-2xl p-2 shadow-2xl backdrop-blur-sm">
              <Image
                src="/images/dashboard-preview.png"
                alt="Dashboard preview"
                width={1160}
                height={700}
                className="w-full h-full object-cover rounded-xl shadow-lg"
                priority
              />
            </div>
          </div>
        </AnimatedSection>
      </div>
      
      <div className="relative z-10">
        <AnimatedSection className="relative z-10 max-w-[1320px] mx-auto px-6 mt-8" delay={0.2}>
          <SocialProof />
        </AnimatedSection>
        <AnimatedSection id="features-section" className="relative z-10 max-w-[1320px] mx-auto mt-6" delay={0.2}>
          <BentoSection />
        </AnimatedSection>
        <AnimatedSection className="relative z-10 max-w-[1320px] mx-auto mt-6" delay={0.2}>
          <LargeTestimonial />
        </AnimatedSection>
        <AnimatedSection
          id="pricing-section"
          className="relative z-10 max-w-[1320px] mx-auto mt-6"
          delay={0.2}
        >
          <PricingSection />
        </AnimatedSection>
        <AnimatedSection
          id="testimonials-section"
          className="relative z-10 max-w-[1320px] mx-auto mt-6"
          delay={0.2}
        >
          <TestimonialGridSection />
        </AnimatedSection>
        <AnimatedSection id="faq-section" className="relative z-10 max-w-[1320px] mx-auto mt-6" delay={0.2}>
          <FAQSection />
        </AnimatedSection>
        <AnimatedSection className="relative z-10 max-w-[1320px] mx-auto mt-6" delay={0.2}>
          <CTASection />
        </AnimatedSection>
        <AnimatedSection className="relative z-10 max-w-[1320px] mx-auto mt-6" delay={0.2}>
          <FooterSection />
        </AnimatedSection>
      </div>
    </div>
  )
}
