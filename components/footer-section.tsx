"use client"

export function FooterSection() {

  return (
    <footer 
      data-section="footer"
      className="w-full max-w-[1320px] mx-auto px-5 flex flex-col md:flex-row justify-between items-start gap-8 md:gap-0 py-10 md:py-[70px] relative overflow-visible"
    >

      {/* Horizontal Footer Layout */}
         <div className="w-full py-8">
           {/* Top Section: Logo and Email */}
            <div className="flex flex-col items-center justify-center gap-4 mb-8">
              {/* Logo */}
              <div className="flex items-center gap-2">
                <div className="w-8 h-8 bg-primary rounded-lg flex items-center justify-center">
                  <div className="w-4 h-4 bg-white rounded-sm"></div>
                </div>
                <div className="text-foreground text-xl font-semibold">AI Fiesta</div>
              </div>
              
              {/* Email Contact */}
              <div className="flex items-center gap-2 text-muted-foreground">
                <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 8l7.89 4.26a2 2 0 002.22 0L21 8M5 19h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z" />
                </svg>
                <span className="text-sm">support@aifiesta.ai</span>
              </div>
            </div>
           
           {/* Bottom Section: Links and Copyright */}
           <div className="border-t border-muted-foreground/20 pt-6">
             <div className="flex flex-col md:flex-row justify-between items-center gap-4">
               {/* Links */}
                <div className="flex items-center gap-6 text-sm text-muted-foreground">
                   <a href="/contact" className="hover:text-foreground transition-colors">
                     Contact
                   </a>
                   <a href="/privacy-policy" className="hover:text-foreground transition-colors">
                     Privacy Policy
                   </a>
                   <a href="/terms-conditions" className="hover:text-foreground transition-colors">
                     Terms & Conditions
                   </a>
                 </div>
               
               {/* Copyright */}
               <div className="text-xs text-muted-foreground">
                 © 2025 AI Fiesta. All rights reserved.
               </div>
             </div>
           </div>
         </div>
       

    </footer>
  )
}
