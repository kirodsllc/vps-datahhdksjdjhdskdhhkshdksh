"use client"

import Link from "next/link"
import { Button } from "@/components/ui/button"
import { Sheet, SheetContent, SheetHeader, SheetTitle, SheetTrigger } from "@/components/ui/sheet"
import { Menu, User } from "lucide-react"

export function MobileHeader() {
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
    <header className="block md:hidden w-full py-4 px-6 fixed top-0 left-0 z-50">
      <div className="flex items-center justify-between">
        {/* Logo */}
        <span className="text-foreground text-xl font-semibold">Pointer</span>

        {/* Hamburger Menu */}
        <Sheet>
          <SheetTrigger asChild>
            <Button variant="ghost" size="icon" className="text-foreground p-2">
              <Menu className="h-6 w-6" />
              <span className="sr-only">Toggle navigation menu</span>
            </Button>
          </SheetTrigger>
          <SheetContent side="left" className="bg-background border-r border-border text-foreground w-[250px]">
            <SheetHeader>
              <SheetTitle className="text-left text-xl font-semibold text-foreground">
                Navigation
              </SheetTitle>
            </SheetHeader>
            <nav className="flex flex-col gap-4 mt-6">
              {navItems.map((item) => (
                <Link
                  key={item.name}
                  href={item.href}
                  onClick={(e) => handleScroll(e, item.href)}
                  className="text-[#888888] justify-start text-lg py-2"
                >
                  {item.name}
                </Link>
              ))}
              <div className="flex flex-col gap-3 mt-4">
                <Link href="/login" className="flex items-center justify-center gap-2 text-foreground px-4 py-2 rounded-full font-medium bg-foreground/5 backdrop-blur-md border border-foreground/10">
                   <User className="h-4 w-4" />
                   Login
                 </Link>

              </div>
            </nav>
          </SheetContent>
        </Sheet>
      </div>
    </header>
  )
}
