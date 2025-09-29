"use client"

import type React from "react"
import { useState } from "react"
import { ChevronDown } from "lucide-react"

const faqData = [
  {
    question: "What is the difference between VPS and RDP?",
    answer:
      "VPS (Virtual Private Server) is a virtualized server that gives you dedicated resources and full control over the operating system. RDP (Remote Desktop Protocol) allows you to remotely access and control a Windows desktop environment. VPS is ideal for hosting websites and applications, while RDP is perfect for remote work and accessing Windows software.",
  },
  {
    question: "How quickly can I get my VPS or RDP server activated?",
    answer:
      "All our VPS and RDP servers feature instant activation! Once your payment is processed, your server will be automatically deployed and ready to use within minutes. You'll receive login credentials and connection details immediately via email.",
  },
  {
    question: "What operating systems are available?",
    answer:
      "We support all major operating systems including various Linux distributions (Ubuntu, CentOS, Debian, Fedora), Windows Server editions, and Windows 10 & 11 for RDP services. You can choose your preferred OS during the setup process or change it later through our control panel.",
  },
  {
    question: "Do you provide DDoS protection and security features?",
    answer:
      "Yes! All our servers come with comprehensive DDoS protection, firewall configuration, and advanced security monitoring. We also provide free SSL certificates, regular security updates, and 24/7 network monitoring to ensure your server remains secure and protected.",
  },
  {
    question: "What if I'm not satisfied with the service?",
    answer:
      "We offer a 15-day money-back guarantee on all our VPS and RDP plans. If you're not completely satisfied with our service within the first 15 days, we'll provide a full refund, no questions asked. We're confident you'll love our reliable and high-performance servers.",
  },
  {
    question: "Can I upgrade or downgrade my server resources?",
    answer:
      "Absolutely! You can easily scale your server resources up or down at any time through our user-friendly control panel. Whether you need more CPU, RAM, storage, or bandwidth, upgrades are applied instantly. Downgrades are processed at your next billing cycle to ensure uninterrupted service.",
  },
  {
    question: "What kind of support do you provide?",
    answer:
      "We provide 24/7 technical support through multiple channels including live chat, email, and phone support. Our expert team can help with server setup, configuration, troubleshooting, and any technical questions. We also offer comprehensive documentation and video tutorials for self-service support.",
  },
  {
      question: "Are there any setup fees or hidden costs?",
      answer:
        "No setup fees, ever! Our pricing is completely transparent with no hidden costs. What you see is what you pay. All our plans include free server setup, free dedicated IP address, free DDoS protection, and free 24/7 support. Additional services like extra storage or bandwidth are clearly priced.",
    },
    {
      question: "Can I use VPS/RDP for social media monetization and content creation?",
      answer:
        "Absolutely! Our VPS and RDP servers are perfect for social media management, content creation, and monetization activities. You can run multiple social media accounts, use automation tools, manage TikTok, Facebook, and YouTube channels, and handle AdSense monetization with dedicated IP addresses and high-performance resources.",
    },
    {
      question: "Is it suitable for e-commerce and online selling platforms?",
      answer:
        "Yes! Our servers are ideal for e-commerce activities including Amazon FBA, eBay selling, dropshipping, and online store management. You can run inventory management software, price monitoring tools, automated listing software, and handle multiple seller accounts with dedicated resources and reliable uptime.",
    },
    {
      question: "Can I run YouTube automation and AdSense optimization tools?",
      answer:
        "Definitely! Our RDP servers with Windows environments are perfect for YouTube automation, video editing software, AdSense optimization tools, and content scheduling. You get dedicated resources to run resource-intensive applications like video editors, thumbnail creators, and analytics tools 24/7.",
    },
    {
      question: "What about running multiple business accounts and automation tools?",
      answer:
        "Our VPS and RDP services are excellent for managing multiple business accounts across platforms like Amazon, eBay, Facebook Business, TikTok Business, and more. You can safely run automation tools, account management software, and business applications with dedicated IP addresses and isolated environments for each account.",
    },
  ]

interface FAQItemProps {
  question: string
  answer: string
  isOpen: boolean
  onToggle: () => void
}

const FAQItem = ({ question, answer, isOpen, onToggle }: FAQItemProps) => {
  const handleClick = (e: React.MouseEvent) => {
    e.preventDefault()
    onToggle()
  }
  return (
    <div
      className={`w-full bg-[rgba(231,236,235,0.08)] shadow-[0px_2px_4px_rgba(0,0,0,0.16)] overflow-hidden rounded-[10px] outline outline-1 outline-border outline-offset-[-1px] transition-all duration-500 ease-out cursor-pointer`}
      onClick={handleClick}
    >
      <div className="w-full px-5 py-[18px] pr-4 flex justify-between items-center gap-5 text-left transition-all duration-300 ease-out">
        <div className="flex-1 text-foreground text-base font-medium leading-6 break-words">{question}</div>
        <div className="flex justify-center items-center">
          <ChevronDown
            className={`w-6 h-6 text-muted-foreground-dark transition-all duration-500 ease-out ${isOpen ? "rotate-180" : "rotate-0"}`}
          />
        </div>
      </div>
      <div
        className={`overflow-hidden transition-all duration-500 ease-out ${isOpen ? "max-h-[500px] opacity-100" : "max-h-0 opacity-0"}`}
        style={{
          transitionProperty: "max-height, opacity, padding",
          transitionTimingFunction: "cubic-bezier(0.4, 0, 0.2, 1)",
        }}
      >
        <div
          className={`px-5 transition-all duration-500 ease-out ${isOpen ? "pb-[18px] pt-2 translate-y-0" : "pb-0 pt-0 -translate-y-2"}`}
        >
          <div className="text-foreground/80 text-sm font-normal leading-6 break-words">{answer}</div>
        </div>
      </div>
    </div>
  )
}

export function FAQSection() {
  const [openItems, setOpenItems] = useState<Set<number>>(new Set())
  const toggleItem = (index: number) => {
    const newOpenItems = new Set(openItems)
    if (newOpenItems.has(index)) {
      newOpenItems.delete(index)
    } else {
      newOpenItems.add(index)
    }
    setOpenItems(newOpenItems)
  }
  return (
    <section className="w-full pt-[66px] pb-20 md:pb-40 px-5 relative flex flex-col justify-center items-center">
      <div className="w-[300px] h-[500px] absolute top-[150px] left-1/2 -translate-x-1/2 origin-top-left rotate-[-33.39deg] bg-primary/10 blur-[100px] z-0" />
      <div className="self-stretch pt-8 pb-8 md:pt-14 md:pb-14 flex flex-col justify-center items-center gap-2 relative z-10">
        <div className="flex flex-col justify-start items-center gap-4">
          <h2 className="w-full max-w-[435px] text-center text-foreground text-4xl font-semibold leading-10 break-words">
            Frequently Asked Questions
          </h2>
          <p className="self-stretch text-center text-muted-foreground text-sm font-medium leading-[18.20px] break-words">
            Everything you need to know about our VPS and RDP hosting services
          </p>
        </div>
      </div>
      <div className="w-full max-w-[600px] pt-0.5 pb-10 flex flex-col justify-start items-start gap-4 relative z-10">
        {faqData.map((faq, index) => (
          <FAQItem key={index} {...faq} isOpen={openItems.has(index)} onToggle={() => toggleItem(index)} />
        ))}
      </div>
    </section>
  )
}
