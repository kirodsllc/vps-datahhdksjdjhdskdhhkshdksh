"use client"

import React from 'react'

interface FloatingCloudsProps {
  className?: string
}

export function FloatingClouds({ className = "" }: FloatingCloudsProps) {
  return (
    <>
      {/* CSS Keyframes */}
      <style dangerouslySetInnerHTML={{
        __html: `
          @keyframes float-left {
            0%, 100% {
              transform: translateY(0px) translateX(-10px);
              opacity: 0.4;
            }
            25% {
              transform: translateY(-15px) translateX(-5px);
              opacity: 0.7;
            }
            50% {
              transform: translateY(-8px) translateX(0px);
              opacity: 0.9;
            }
            75% {
              transform: translateY(-20px) translateX(-8px);
              opacity: 0.5;
            }
          }
          
          @keyframes float-right {
            0%, 100% {
              transform: translateY(0px) translateX(10px);
              opacity: 0.4;
            }
            25% {
              transform: translateY(-12px) translateX(5px);
              opacity: 0.8;
            }
            50% {
              transform: translateY(-18px) translateX(0px);
              opacity: 0.6;
            }
            75% {
              transform: translateY(-8px) translateX(8px);
              opacity: 0.7;
            }
          }
          
          @keyframes glow-pulse {
            0%, 100% {
              filter: blur(15px) brightness(1);
            }
            50% {
              filter: blur(20px) brightness(1.3);
            }
          }
          
          .cloud-left {
            animation: float-left 6s ease-in-out infinite, glow-pulse 3s ease-in-out infinite;
          }
          
          .cloud-right {
            animation: float-right 7s ease-in-out infinite, glow-pulse 4s ease-in-out infinite;
          }
        `
      }} />
      
      {/* Left Side Clouds - Positioned in curved area */}
      <div className={`fixed left-8 top-0 h-full w-24 pointer-events-none z-10 ${className}`}>
        {/* Cloud 1 */}
        <div 
          className="cloud-left absolute top-1/4 left-2 w-20 h-14 bg-gradient-to-r from-primary/40 to-cyan-400/60 rounded-full"
          style={{ animationDelay: '0s' }}
        />
        
        {/* Cloud 2 */}
        <div 
          className="cloud-left absolute top-1/2 left-0 w-24 h-16 bg-gradient-to-r from-cyan-400/50 to-primary/40 rounded-full"
          style={{ animationDelay: '2s' }}
        />
        
        {/* Cloud 3 */}
        <div 
          className="cloud-left absolute top-3/4 left-3 w-18 h-12 bg-gradient-to-r from-primary/60 to-purple-500/50 rounded-full"
          style={{ animationDelay: '4s' }}
        />
        
        {/* Small floating particles */}
        <div 
          className="cloud-left absolute top-1/3 left-4 w-6 h-6 bg-primary/70 rounded-full"
          style={{ animationDelay: '1s' }}
        />
        <div 
          className="cloud-left absolute top-2/3 left-1 w-5 h-5 bg-cyan-400/80 rounded-full"
          style={{ animationDelay: '3s' }}
        />
      </div>
      
      {/* Right Side Clouds - Positioned in curved area */}
      <div className={`fixed right-8 top-0 h-full w-24 pointer-events-none z-10 ${className}`}>
        {/* Cloud 1 */}
        <div 
          className="cloud-right absolute top-1/4 right-2 w-22 h-15 bg-gradient-to-l from-primary/40 to-cyan-400/60 rounded-full"
          style={{ animationDelay: '1s' }}
        />
        
        {/* Cloud 2 */}
        <div 
          className="cloud-right absolute top-1/2 right-0 w-26 h-18 bg-gradient-to-l from-cyan-400/50 to-purple-500/40 rounded-full"
          style={{ animationDelay: '3s' }}
        />
        
        {/* Cloud 3 */}
        <div 
          className="cloud-right absolute top-3/4 right-3 w-20 h-13 bg-gradient-to-l from-primary/60 to-pink-400/50 rounded-full"
          style={{ animationDelay: '5s' }}
        />
        
        {/* Small floating particles */}
        <div 
          className="cloud-right absolute top-1/3 right-4 w-7 h-7 bg-primary/70 rounded-full"
          style={{ animationDelay: '2s' }}
        />
        <div 
          className="cloud-right absolute top-2/3 right-1 w-6 h-6 bg-purple-500/80 rounded-full"
          style={{ animationDelay: '4s' }}
        />
      </div>
    </>
  )
}