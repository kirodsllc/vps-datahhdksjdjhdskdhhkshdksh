import React from "react";
import { cn } from "../lib/utils"; // Assuming 'cn' is a utility for merging class names

export interface AuroraTextEffectProps {
  text: string;
  className?: string;
  textClassName?: string;
  fontSize?: string;
  colors?: {
    first?: string;
    second?: string;
    third?: string;
    fourth?: string;
  };
  blurAmount?:
    | "blur-none"
    | "blur-sm"
    | "blur-md"
    | "blur-lg"
    | "blur-xl"
    | "blur-2xl"
    | "blur-3xl"
    | string;
  animationSpeed?: {
    border?: number;
    first?: number;
    second?: number;
    third?: number;
    fourth?: number;
  };
}

export function AuroraTextEffect({
  text,
  className,
  textClassName,
  fontSize = "clamp(3rem, 8vw, 7rem)",
  colors = {
    first: "bg-cyan-400",
    second: "bg-yellow-400",
    third: "bg-green-400",
    fourth: "bg-purple-500",
  },
  blurAmount = "blur-lg",
  animationSpeed = {
    border: 6,
    first: 5,
    second: 5,
    third: 3,
    fourth: 13,
  },
}: AuroraTextEffectProps) {
  // Define keyframes for gradient animation within text
  const keyframes = `
    @keyframes gradientShift {
      0% { background-position: 0% 50%; }
      50% { background-position: 100% 50%; }
      100% { background-position: 0% 50%; }
    }
  `;

  return (
    <span
      className={cn(
        // Transparent background to show only gradient colors
        "bg-transparent",
        className
      )}
    >
      <style>{keyframes /* This injects the keyframes into the DOM */}</style>
      <span
        className={cn(
          // Transparent text with background clipping for gradient effect
          "font-extrabold tracking-tight relative overflow-hidden text-transparent bg-clip-text",
          textClassName
        )}
        style={{ 
          fontSize,
          background: 'linear-gradient(45deg, #78fcd6, #ff6b6b, #4ecdc4, #a8e6cf, #9b59b6, #f39c12, #e74c3c, #3498db, #2ecc71, #78fcd6)',
          backgroundSize: '300% 300%',
          backgroundClip: 'text',
          WebkitBackgroundClip: 'text',
          animation: 'gradientShift 4s ease-in-out infinite'
        }}
      >
        {text}
      </span>
    </span>
  );
}