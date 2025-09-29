"use client"

import Link from "next/link"
import { Button } from "@/components/ui/button"
import { BorderBeam } from "@/components/Border-Been"
import { User } from "lucide-react"

export function DesktopHeader() {
  const navItems = [
    { name: "Features", href: "#features-section" },
    { name: "Pricing", href: "#pricing-section" },
    { name: "Testimonials", href: "#testimonials-section" },
    { name: "Contact", href: "/contact" },
  ]

  const handleScroll = (e: React.MouseEvent<HTMLAnchorElement>, href: string) => {
    // Don't prevent default for page routes
    if (href.startsWith('/')) {
      return
    }
    
    e.preventDefault()
    const targetId = href.substring(1)
    const targetElement = document.getElementById(targetId)
    if (targetElement) {
      targetElement.scrollIntoView({ behavior: "smooth" })
    }
  }

  return (
    <header className="hidden md:block w-full py-4 px-6 fixed top-0 left-0 z-50">
      <div className="flex justify-between items-center max-w-7xl mx-auto">
        {/* Logo */}
        <span className="text-foreground text-xl font-semibold">Pointer</span>

        {/* Centered Nav Container */}
        <div className="relative bg-white/10 backdrop-blur-md rounded-full px-6 py-2 border border-white/20 group">
          <BorderBeam
            size={40}
            duration={4}
            colorFrom="#07eae6ff"
            colorTo="transparent"
            opacity={1}
            glowIntensity={4}
            beamBorderRadius={50}
            pauseOnHover={true}
            className="bg-[#07eae6ff]"
          />
          <nav className="flex items-center gap-2">
            {navItems.map((item) => (
              <Link
                key={item.name}
                href={item.href}
                onClick={(e) => handleScroll(e, item.href)}
                className="text-white/80 px-4 py-2 rounded-full font-medium"
              >
                {item.name}
              </Link>
            ))}
          </nav>
        </div>

        {/* CTA Buttons */}
        <div className="flex items-center gap-3">
          <Link href="/login" className="flex items-center gap-2 text-white/80 px-4 py-2 rounded-full font-medium bg-white/10 backdrop-blur-md border border-white/20">
             <User className="h-4 w-4" />
             Login
           </Link>

        </div>
      </div>
    </header>
  )
}
