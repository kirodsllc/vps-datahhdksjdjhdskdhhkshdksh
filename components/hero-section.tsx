'use client'

import React from "react"
import { Button } from "@/components/ui/button"
import Link from "next/link"
import Image from "next/image"
import ShaderBackground from "./shader-background"
import { TrialButton } from "@/components/shining-boutton"
import { ScrollReveal } from "@/components/scroll-reveal"
import { TypewriterAnimation } from "@/components/typewriter-animation"
import { AuroraTextEffect } from "@/components/Gradiyant-color"
import { BorderBeam } from "@/components/Border-Been"

export function HeroSection() {
  return (
    <section
      className="flex flex-col lg:flex-row items-center justify-center text-center lg:text-left relative w-full h-screen overflow-hidden"
    >
      {/* New Shader Background */}
      <div className="absolute inset-0 z-0">
        <ShaderBackground 
          color="#07eae6ff"
          backdropBlurAmount="sm"
          className="w-full h-full"
        />
      </div>

      {/* Mobile and Tablet Layout (unchanged) */}
      <div className="relative z-10 flex flex-col items-center justify-center h-full px-4 pt-1 lg:hidden">
        <div className="space-y-4 md:space-y-5 lg:space-y-6 mb-2 md:mb-4 lg:mb-6 max-w-md md:max-w-[500px] lg:max-w-[588px] text-center -mt-8">
          <div className="text-foreground text-3xl md:text-4xl lg:text-6xl font-semibold leading-tight no-underline text-center">
             <div>
                Affordable <AuroraTextEffect 
                  text="VPS & RDP" 
                  fontSize="inherit"
                  className="inline align-baseline"
                  textClassName="font-semibold leading-none"
                  colors={{
                    first: "bg-primary",
                    second: "bg-cyan-400",
                    third: "bg-purple-500",
                    fourth: "bg-pink-400"
                  }}
                  blurAmount="blur-md"
                  animationSpeed={{
                    border: 4,
                    first: 3,
                    second: 4,
                    third: 2,
                    fourth: 5
                  }}
                /> for
              </div>

             <div>
               <TypewriterAnimation
                 words={[
                   'Developers',
                   'Businesses', 
                   'Remote Work',
                   'Gaming',
                   'Trading',
                   'Web Hosting',
                   'Applications',
                   'Cloud Computing',
                   'Data Processing',
                   'Virtual Desktops'
                 ]}
                 typingSpeed={100}
                 deletingSpeed={50}
                 delayBetweenWords={2000}
                 className="text-primary"
               />
             </div>
           </div>
          <h6 
            className="text-muted-foreground text-base md:text-base lg:text-lg font-medium leading-relaxed max-w-lg mx-auto no-underline text-center"
            style={{
              textDecoration: 'none',
              textDecorationLine: 'none',
              textDecorationStyle: "solid",
              textDecorationColor: 'transparent',
              textUnderlineOffset: '0',
              textDecorationThickness: '0'
            }}
          >
Get powerful VPS and RDP servers at unbeatable prices with our 15-day money-back guarantee. Enjoy 99.9% uptime, SSD storage, and 24/7 support for all your hosting needs.
          </h6>
          
          {/* Get Started Button for Mobile */}
          <div className="flex justify-center mt-6">
            <Button 
              size="lg" 
              className="bg-primary hover:bg-primary/90 text-primary-foreground font-medium px-8 py-3 rounded-full transition-all duration-300 shadow-lg hover:shadow-xl"
              onClick={() => {
                const pricingSection = document.getElementById('pricing-section');
                if (pricingSection) {
                  pricingSection.scrollIntoView({ behavior: 'smooth' });
                }
              }}
            >
              Get Started
            </Button>
          </div>
        </div>
      </div>

      {/* Desktop Layout - Left Content */}
      <div className="hidden lg:flex relative z-10 w-1/2 h-full items-center justify-start pl-[155px]">
        <div className="space-y-6 max-w-lg">
          <div className="text-foreground text-5xl xl:text-6xl font-semibold leading-tight text-left">
             <div>
                Affordable <AuroraTextEffect 
                  text="VPS & RDP" 
                  fontSize="inherit"
                  className="inline align-baseline"
                  textClassName="font-semibold leading-none"
                  colors={{
                    first: "bg-primary",
                    second: "bg-cyan-400",
                    third: "bg-purple-500",
                    fourth: "bg-pink-400"
                  }}
                  blurAmount="blur-md"
                  animationSpeed={{
                    border: 4,
                    first: 3,
                    second: 4,
                    third: 2,
                    fourth: 5
                  }}
                /> for
              </div>

             <div>
               <TypewriterAnimation
                 words={[
                   'Developers',
                   'Businesses', 
                   'Remote Work',
                   'Gaming',
                   'Trading',
                   'Web Hosting',
                   'Applications',
                   'Cloud Computing',
                   'Data Processing',
                   'Virtual Desktops'
                 ]}
                 typingSpeed={100}
                 deletingSpeed={50}
                 delayBetweenWords={2000}
                 className="text-primary"
               />
             </div>
           </div>
          <h6 
            className="text-muted-foreground text-lg font-medium leading-relaxed text-left"
            style={{
              textDecoration: 'none',
              textDecorationLine: 'none',
              textDecorationStyle: "solid",
              textDecorationColor: 'transparent',
              textUnderlineOffset: '0',
              textDecorationThickness: '0'
            }}
          >
Get powerful VPS and RDP servers at unbeatable prices with our 15-day money-back guarantee. Enjoy 99.9% uptime, SSD storage, and 24/7 support for all your hosting needs.
          </h6>
          
          {/* Get Started Button for Desktop */}
          <div className="flex justify-start mt-6">
            <Button 
              size="lg" 
              className="bg-primary hover:bg-primary/90 text-primary-foreground font-medium px-8 py-3 rounded-full transition-all duration-300 shadow-lg hover:shadow-xl"
              onClick={() => {
                const pricingSection = document.getElementById('pricing-section');
                if (pricingSection) {
                  pricingSection.scrollIntoView({ behavior: 'smooth' });
                }
              }}
            >
              Get Started
            </Button>
          </div>
        </div>
      </div>

      {/* Desktop Layout - Right Demo Area */}
      <div className="hidden lg:flex relative z-10 w-1/2 h-full items-center justify-center pr-16">
        <div className="w-full max-w-2xl">
          <div className="relative rounded-2xl p-[0.5px] bg-gradient-to-r from-cyan-400 via-teal-400 to-cyan-600 animate-gradient-x shadow-2xl">
            <div className="bg-primary-light/30 rounded-2xl p-2 backdrop-blur-sm">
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
        </div>
      </div>
    </section>
  )
}
