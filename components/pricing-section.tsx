"use client"

import { useState } from "react"
import { Check } from "lucide-react"
import { Button } from "@/components/ui/button"
import Link from "next/link"

export function PricingSection() {
  const [isAnnual, setIsAnnual] = useState(true)

  const pricingPlans = [
    {
      name: "Basic VPS",
      monthlyPrice: "$6",
      annualPrice: "$6",
      description: "Entry-level VPS for small projects",
      specs: {
        cpu: "3.5GHz+ AMD EPYC Milan",
        vcpu: "4 Cores",
        ram: "8GB DDR4",
        storage: "80GB NVMe",
        bandwidth: "5TB",
        ip: "Free Dedicated IP",
        location: "Location USA",
        server: "Full Private Server",
        protection: "DDoS Protection",
        os: "All Operating Systems",
        windows: "Windows 10 & 11"
      },
      buttonText: "Out of Stock",
      buttonClass:
        "bg-zinc-600 text-zinc-300 cursor-not-allowed opacity-50",
      outOfStock: true,
    },
    {
      name: "Standard VPS",
      monthlyPrice: "$12",
      annualPrice: "$12",
      description: "Perfect for growing applications",
      specs: {
        cpu: "3.5GHz+ AMD EPYC Milan",
        vcpu: "6 Cores",
        ram: "16GB DDR4",
        storage: "160GB NVMe",
        bandwidth: "10TB",
        ip: "Free Dedicated IP",
        location: "Location USA",
        server: "Full Private Server",
        protection: "DDoS Protection",
        os: "All Operating Systems",
        windows: "Windows 10 & 11"
      },
      buttonText: "Deploy Now",
      buttonClass:
        "bg-gradient-to-r from-primary to-primary/90 text-primary-foreground shadow-[0px_4px_14px_0px_rgba(0,0,0,0.15)] border border-primary/20 backdrop-blur-sm",
      popular: true,
    },
    {
      name: "Premium VPS",
      monthlyPrice: "$24",
      annualPrice: "$24",
      description: "High-performance for demanding workloads",
      specs: {
        cpu: "3.5GHz+ AMD EPYC Milan",
        vcpu: "12 Cores",
        ram: "32GB DDR4",
        storage: "320GB NVMe",
        bandwidth: "20TB",
        ip: "Free Dedicated IP",
        location: "Location USA",
        server: "Full Private Server",
        protection: "DDoS Protection",
        os: "All Operating Systems",
        windows: "Windows 10 & 11"
      },
      buttonText: "Deploy Now",
      buttonClass:
        "bg-gradient-to-r from-secondary to-secondary/90 text-secondary-foreground shadow-[0px_4px_14px_0px_rgba(0,0,0,0.15)] border border-secondary/20 backdrop-blur-sm",
    },
  ]

  return (
    <section className="w-full px-5 overflow-hidden flex flex-col justify-start items-center my-0 py-8 md:py-14">
      {/* Top Benefits Banner */}
      <div className="w-full max-w-[1100px] mx-auto mb-8">
        <div className="flex flex-wrap justify-center items-center gap-4 md:gap-6">
          <div className="relative bg-gradient-to-r from-gray-800 to-gray-700 text-cyan-400 px-4 py-2 rounded-full shadow-lg backdrop-blur-sm border border-cyan-400/30 overflow-hidden">
            <div className="flex items-center gap-2 relative z-10">
              <span className="text-lg">⚡</span>
              <span className="text-sm font-medium">Instant Activation</span>
            </div>
          </div>
          <div className="relative bg-gradient-to-r from-gray-800 to-gray-700 text-cyan-400 px-4 py-2 rounded-full shadow-lg backdrop-blur-sm border border-cyan-400/30 overflow-hidden">
            <div className="flex items-center gap-2 relative z-10">
              <span className="text-lg">💰</span>
              <span className="text-sm font-medium">No Setup Fee</span>
            </div>
          </div>
          <div className="relative bg-gradient-to-r from-gray-800 to-gray-700 text-cyan-400 px-4 py-2 rounded-full shadow-lg backdrop-blur-sm border border-cyan-400/30 overflow-hidden">
            <div className="flex items-center gap-2 relative z-10">
              <span className="text-lg">🛡️</span>
              <span className="text-sm font-medium">15-Day Money Back</span>
            </div>
          </div>
          <div className="relative bg-gradient-to-r from-gray-800 to-gray-700 text-cyan-400 px-4 py-2 rounded-full shadow-lg backdrop-blur-sm border border-cyan-400/30 overflow-hidden">
            <div className="flex items-center gap-2 relative z-10">
              <span className="text-lg">🚀</span>
              <span className="text-sm font-medium">99.9% Uptime SLA</span>
            </div>
          </div>
        </div>
      </div>
      <div className="self-stretch relative flex flex-col justify-center items-center gap-2 py-0">
        <div className="flex flex-col justify-start items-center gap-4">
          <h2 className="text-center text-foreground text-4xl md:text-5xl font-semibold leading-tight md:leading-[40px]">
            Affordable VPS Hosting Plans
          </h2>
          <p className="self-stretch text-center text-muted-foreground text-sm font-medium leading-tight">
            Choose the perfect VPS server for your needs, from small projects to <br /> high-performance applications with our 15-day money-back guarantee.
          </p>
        </div>

      </div>
      <div className="self-stretch px-5 flex flex-col md:flex-row justify-start items-start gap-4 md:gap-6 mt-6 max-w-[1100px] mx-auto">
        {pricingPlans.map((plan) => (
          <div
            key={plan.name}
            className={`flex-1 p-4 overflow-hidden rounded-xl flex flex-col justify-start items-start gap-6 backdrop-blur-xl border shadow-2xl transition-all duration-300 hover:shadow-3xl ${plan.popular ? "bg-primary/90 border-primary/30" : "bg-card/30 border-border/50"}`}
          >
            <div className="self-stretch flex flex-col justify-start items-start gap-6">
              <div className="self-stretch flex flex-col justify-start items-start gap-8">
                <div
                  className={`w-full h-5 text-sm font-medium leading-tight ${plan.popular ? "text-primary-foreground" : "text-zinc-200"}`}
                >
                  {plan.name}
                  {plan.popular && (
                    <div className="ml-2 px-2 overflow-hidden rounded-full justify-center items-center gap-2.5 inline-flex mt-0 py-0.5 bg-gradient-to-b from-primary-light/50 to-primary-light bg-white">
                      <div className="text-center text-primary-foreground text-xs font-normal leading-tight break-words">
                        Popular
                      </div>
                    </div>
                  )}
                </div>
                <div className="self-stretch flex flex-col justify-start items-start gap-1">
                  <div className="flex justify-start items-center gap-1.5">
                    <div
                      className={`relative h-10 flex items-center text-3xl font-medium leading-10 ${plan.popular ? "text-primary-foreground" : "text-zinc-50"}`}
                    >
                      {plan.monthlyPrice}
                    </div>
                    <div
                      className={`text-center text-sm font-medium leading-tight ${plan.popular ? "text-primary-foreground/70" : "text-zinc-400"}`}
                    >
                      /month
                    </div>
                  </div>
                  <div
                    className={`self-stretch text-sm font-medium leading-tight ${plan.popular ? "text-primary-foreground/70" : "text-zinc-400"}`}
                  >
                    {plan.description}
                  </div>
                </div>
              </div>
              {plan.outOfStock ? (
                <Button
                  className={`self-stretch px-5 py-2 rounded-[40px] flex justify-center items-center ${plan.buttonClass}`}
                  disabled={true}
                >
                  <div className="px-1.5 flex justify-center items-center gap-2">
                    <span className="text-center text-sm font-medium leading-tight">
                      {plan.buttonText}
                    </span>
                  </div>
                </Button>
              ) : (
                <Button
                  className={`self-stretch px-5 py-2 rounded-[40px] flex justify-center items-center ${plan.buttonClass}`}
                  asChild
                >
                  <Link href="/configure">
                    <div className="px-1.5 flex justify-center items-center gap-2">
                      <span className="text-center text-sm font-medium leading-tight">
                        {plan.buttonText}
                      </span>
                    </div>
                  </Link>
                </Button>
              )}
            </div>
            <div className="self-stretch flex flex-col justify-start items-start gap-4">
              <div
                className={`self-stretch text-sm font-medium leading-tight ${plan.popular ? "text-primary-foreground/70" : "text-muted-foreground"}`}
              >
                Server Specifications:
              </div>
              <div className="self-stretch flex flex-col justify-start items-start gap-3">
                {Object.entries(plan.specs).map(([key, value]) => {
                  const icons = {
                    cpu: "🖥️",
                    vcpu: "⚙️", 
                    ram: "💾",
                    storage: "💿",
                    bandwidth: "🌐",
                    ip: "🌍",
                    location: "📍",
                    server: "🔒",
                    protection: "🛡️",
                    os: "💻",
                    windows: "🖥️"
                  };
                  const labels = {
                    cpu: "CPU",
                    vcpu: "vCPU",
                    ram: "RAM", 
                    storage: "Storage",
                    bandwidth: "Bandwidth",
                    ip: "Dedicated IP",
                    location: "Location",
                    server: "Server Type",
                    protection: "Security",
                    os: "Operating Systems",
                    windows: "Windows Support"
                  };
                  return (
                    <div key={key} className="self-stretch flex justify-between items-center gap-2">
                      <div className="flex items-center gap-2">
                        <span className="text-base">{icons[key]}</span>
                        <div
                          className={`leading-tight font-medium text-sm ${plan.popular ? "text-primary-foreground" : "text-muted-foreground"}`}
                        >
                          {labels[key]}
                        </div>
                      </div>
                      <div
                        className={`leading-tight font-normal text-sm text-right ${plan.popular ? "text-primary-foreground" : "text-foreground"}`}
                      >
                        {value}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        ))}
      </div>
    </section>
  )
}
