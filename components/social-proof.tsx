import Image from "next/image"
import { SlidingLogoMarquee } from "./sliderlogos"

export function SocialProof() {
  // Create logo items for the slider
  const logoItems = Array.from({ length: 8 }).map((_, i) => ({
    id: `logo-${i + 1}`,
    content: (
      <Image
        src={`/logos/logo0${i + 1}.svg`}
        alt={`Company Logo ${i + 1}`}
        width={400}
        height={120}
        className="w-full max-w-[400px] h-auto object-contain grayscale opacity-70"
      />
    ),
  }))

  return (
    <section className="self-stretch py-[155px] flex flex-col justify-center items-center gap-6 overflow-hidden">
      <div className="text-center text-gray-300 text-sm font-medium leading-tight">
        Trusted by businesses worldwide for reliable VPS & RDP hosting
      </div>
      <div className="self-stretch">
        <SlidingLogoMarquee
          items={logoItems}
          speed={30}
          pauseOnHover={true}
          enableBlur={true}
          height="140px"
          gap="2.5rem"

          autoPlay={true}
          showControls={false}
          className="w-full"
        />
      </div>
    </section>
  )
}
