'use client'

import Link from 'next/link'
import { useEffect, useState } from 'react'
import { FooterSection } from '@/components/footer-section'

export default function TermsConditionsPage() {
  const [scrollProgress, setScrollProgress] = useState(0)

  useEffect(() => {
    const handleScroll = () => {
      const scrollTop = window.scrollY
      const docHeight = document.documentElement.scrollHeight - window.innerHeight
      const progress = (scrollTop / docHeight) * 100
      setScrollProgress(Math.min(progress, 100))
    }

    window.addEventListener('scroll', handleScroll, { passive: true })
    return () => window.removeEventListener('scroll', handleScroll)
  }, [])
  return (
    <div className="min-h-screen bg-background relative overflow-hidden">
      {/* Scroll Progress Bar */}
      <div className="fixed top-0 left-0 w-full h-1 bg-muted/20 z-50">
        <div 
          className="h-full bg-gradient-to-r from-primary to-primary/80 transition-all duration-150 ease-out"
          style={{ width: `${scrollProgress}%` }}
        />
      </div>
      
      {/* Background Gradient Effects */}
      <div className="absolute inset-0 bg-gradient-to-bl from-primary/6 via-transparent to-primary/4" />
      <div className="absolute top-1/6 left-1/3 w-80 h-80 bg-primary/7 rounded-full blur-3xl animate-pulse delay-500" />
      <div className="absolute bottom-1/4 right-1/5 w-56 h-56 bg-primary/5 rounded-full blur-2xl animate-pulse delay-1200" />
      <div className="absolute top-2/3 left-1/5 w-40 h-40 bg-primary/6 rounded-full blur-xl animate-pulse delay-300" />
      {/* Header */}
       <div className="border-b border-muted-foreground/20 relative z-10">
         <div className="max-w-4xl mx-auto px-6 py-8">
          {/* Back to Home Button */}
          <Link 
            href="/" 
            className="inline-flex items-center gap-2 mb-6 px-4 py-2 bg-primary/10 hover:bg-primary/20 text-primary hover:text-primary-foreground rounded-lg transition-all duration-300 ease-in-out transform hover:scale-105 hover:shadow-lg group"
          >
            <svg className="w-4 h-4 transition-transform duration-300 group-hover:-translate-x-1" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10 19l-7-7m0 0l7-7m-7 7h18" />
            </svg>
            <span className="font-medium">Back to Home</span>
          </Link>
          
          <h1 className="text-4xl font-bold text-foreground mb-4">Terms & Conditions</h1>
          <p className="text-muted-foreground">
            Last updated: January 15, 2025
          </p>
        </div>
      </div>

      {/* Content */}
      <div className="max-w-4xl mx-auto px-6 py-12 relative z-10">
        <div className="prose prose-gray dark:prose-invert max-w-none">
          <section className="mb-8">
            <h2 className="text-2xl font-semibold text-foreground mb-4">1. Acceptance of Terms</h2>
            <p className="text-muted-foreground mb-4">
              By accessing and using AI Fiesta's services, you accept and agree to be bound by the 
              terms and provision of this agreement. If you do not agree to abide by the above, 
              please do not use this service.
            </p>
          </section>

          <section className="mb-8">
            <h2 className="text-2xl font-semibold text-foreground mb-4">2. Description of Service</h2>
            <p className="text-muted-foreground mb-4">
              AI Fiesta provides artificial intelligence and machine learning services, including 
              but not limited to:
            </p>
            <ul className="list-disc pl-6 text-muted-foreground space-y-2">
              <li>AI-powered content generation and analysis</li>
              <li>Machine learning model deployment and management</li>
              <li>Data processing and analytics services</li>
              <li>API access to our AI models and tools</li>
            </ul>
          </section>

          <section className="mb-8">
            <h2 className="text-2xl font-semibold text-foreground mb-4">3. User Accounts</h2>
            <p className="text-muted-foreground mb-4">
              To access certain features of our service, you may be required to create an account. 
              You are responsible for:
            </p>
            <ul className="list-disc pl-6 text-muted-foreground space-y-2">
              <li>Maintaining the confidentiality of your account credentials</li>
              <li>All activities that occur under your account</li>
              <li>Providing accurate and complete information</li>
              <li>Promptly updating your account information</li>
            </ul>
          </section>

          <section className="mb-8">
            <h2 className="text-2xl font-semibold text-foreground mb-4">4. Acceptable Use Policy</h2>
            <p className="text-muted-foreground mb-4">
              You agree not to use our services for any unlawful or prohibited activities, including:
            </p>
            <ul className="list-disc pl-6 text-muted-foreground space-y-2">
              <li>Violating any applicable laws or regulations</li>
              <li>Infringing on intellectual property rights</li>
              <li>Distributing malware or harmful content</li>
              <li>Attempting to gain unauthorized access to our systems</li>
              <li>Using our services to harass, abuse, or harm others</li>
              <li>Generating content that is illegal, harmful, or offensive</li>
            </ul>
          </section>

          <section className="mb-8">
            <h2 className="text-2xl font-semibold text-foreground mb-4">5. Intellectual Property</h2>
            <p className="text-muted-foreground mb-4">
              The service and its original content, features, and functionality are and will remain 
              the exclusive property of AI Fiesta and its licensors. The service is protected by 
              copyright, trademark, and other laws.
            </p>
            <p className="text-muted-foreground mb-4">
              You retain ownership of content you submit to our service, but grant us a license 
              to use, modify, and distribute such content as necessary to provide our services.
            </p>
          </section>

          <section className="mb-8">
            <h2 className="text-2xl font-semibold text-foreground mb-4">6. Payment and Billing</h2>
            <p className="text-muted-foreground mb-4">
              Certain features of our service may require payment. By purchasing a subscription 
              or service, you agree to:
            </p>
            <ul className="list-disc pl-6 text-muted-foreground space-y-2">
              <li>Pay all fees and charges associated with your account</li>
              <li>Provide accurate billing information</li>
              <li>Notify us of any changes to your payment information</li>
              <li>Accept that fees are non-refundable except as required by law</li>
            </ul>
          </section>

          <section className="mb-8">
            <h2 className="text-2xl font-semibold text-foreground mb-4">7. Service Availability</h2>
            <p className="text-muted-foreground mb-4">
              We strive to maintain high service availability, but we do not guarantee that our 
              service will be available at all times. We may suspend or terminate service for 
              maintenance, updates, or other operational reasons.
            </p>
          </section>

          <section className="mb-8">
            <h2 className="text-2xl font-semibold text-foreground mb-4">8. Limitation of Liability</h2>
            <p className="text-muted-foreground mb-4">
              To the maximum extent permitted by law, AI Fiesta shall not be liable for any 
              indirect, incidental, special, consequential, or punitive damages, including 
              without limitation, loss of profits, data, use, goodwill, or other intangible losses.
            </p>
          </section>

          <section className="mb-8">
            <h2 className="text-2xl font-semibold text-foreground mb-4">9. Indemnification</h2>
            <p className="text-muted-foreground mb-4">
              You agree to defend, indemnify, and hold harmless AI Fiesta and its licensee and 
              licensors from and against any and all claims, damages, obligations, losses, 
              liabilities, costs or debt, and expenses (including but not limited to attorney's fees).
            </p>
          </section>

          <section className="mb-8">
            <h2 className="text-2xl font-semibold text-foreground mb-4">10. Termination</h2>
            <p className="text-muted-foreground mb-4">
              We may terminate or suspend your account and bar access to the service immediately, 
              without prior notice or liability, under our sole discretion, for any reason 
              whatsoever including without limitation if you breach the Terms.
            </p>
          </section>

          <section className="mb-8">
            <h2 className="text-2xl font-semibold text-foreground mb-4">11. Governing Law</h2>
            <p className="text-muted-foreground mb-4">
              These Terms shall be interpreted and governed by the laws of the jurisdiction in 
              which AI Fiesta operates, without regard to its conflict of law provisions.
            </p>
          </section>

          <section className="mb-8">
            <h2 className="text-2xl font-semibold text-foreground mb-4">12. Changes to Terms</h2>
            <p className="text-muted-foreground mb-4">
              We reserve the right to modify or replace these Terms at any time. If a revision 
              is material, we will provide at least 30 days notice prior to any new terms taking effect.
            </p>
          </section>

          <section className="mb-8">
            <h2 className="text-2xl font-semibold text-foreground mb-4">13. Contact Information</h2>
            <p className="text-muted-foreground mb-4">
              If you have any questions about these Terms & Conditions, please contact us:
            </p>
            <div className="bg-muted/50 p-4 rounded-lg">
              <p className="text-muted-foreground">
                Email: <a href="mailto:support@aifiesta.ai" className="text-primary hover:underline">support@aifiesta.ai</a>
              </p>
            </div>
          </section>
        </div>
      </div>
      
      {/* Footer */}
      <FooterSection />
    </div>
  )
}