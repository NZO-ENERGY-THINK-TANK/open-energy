import interestSectionBackground from '@/assets/backgrounds/interest-section.png'
import ReadMoreCarousel from '@/components/ReadMoreCarousel'

export default function InterestSection() {
  return (
    <div className="relative">
      <img
        src={interestSectionBackground}
        width={250}
        height={250}
        className="pointer-events-none absolute right-0 bottom-0 hidden w-[250px] lg:block"
        alt=""
      />
      <div className="container mx-auto pt-6 pb-7 lg:px-[60px]">
        <ReadMoreCarousel />
      </div>
    </div>
  )
}
