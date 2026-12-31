import { useId } from 'react'
import { ChevronLeft } from 'lucide-react'
import { Button } from '@/components/ui/button'
import {
  Carousel,
  CarouselContent,
  CarouselItem,
  CarouselNext,
  CarouselPrevious,
} from '@/components/ui/carousel'

const articles = [
  {
    title: 'מפת הסבירות לחיבור מתקני ייצור חדשים לרשת החשמל',
    href: 'https://experience.arcgis.com/experience/50e8bc89f74449298c103615c2899697?locale=he',
  },
  {
    title: 'דו"ח מצב משק החשמל 2024',
    href: 'https://www.gov.il/he/pages/dochmeshek',
  },
  {
    title: 'דו"ח מצב משק האנרגיה 2025',
    href: 'https://www.gov.il/he/pages/energy-300424',
  },
  {
    title: 'צריכה ביתית שעתית ממוצעת בימי חול ליישוב',
    href: 'https://www.noga-iso.co.il/statistics/annual-hourly-consumption-data/',
  },
] as const

const arrowClass =
  'static translate-y-0 text-[#484C56] [&_svg]:size-5 [&_svg]:rotate-180'

export default function ReadMoreCarousel() {
  const headingId = useId()

  return (
    <Carousel
      dir="rtl"
      opts={{ direction: 'rtl', align: 'start' }}
      aria-labelledby={headingId}
    >
      <header className="mb-5 flex items-start justify-between px-5 lg:mb-4 lg:px-0">
        <div>
          <h2 id={headingId} className="text-lg font-extrabold text-[#276E4E]">
            אולי יעניין אותך גם
          </h2>
          <div
            aria-hidden="true"
            className="mt-3 h-0.5 w-11 rounded bg-[#276E4E]"
          />
        </div>
        <div className="flex items-center gap-1">
          <CarouselPrevious
            variant="ghost"
            className={arrowClass}
            aria-label="הפריט הקודם"
          />
          <CarouselNext
            variant="ghost"
            className={arrowClass}
            aria-label="הפריט הבא"
          />
        </div>
      </header>

      <CarouselContent className="ml-0 touch-pan-y touch-pinch-zoom pb-5 lg:-mr-8">
        {articles.map((article) => (
          <CarouselItem
            key={article.href}
            className="flex basis-[70%] pr-5 pl-0 lg:basis-1/4 lg:pr-8"
          >
            <div className="flex w-full flex-col items-center justify-between gap-3 rounded-[5px] border border-t-[5px] border-[#C3D44A] border-t-[#1E8025] bg-white px-3 pt-4 pb-2 text-center shadow-[0px_3px_30px_0px_#99BF4129]">
              <h3 className="text-base font-normal text-[#484C56]">
                {article.title}
              </h3>
              <Button
                asChild
                variant="link"
                size="sm"
                className="font-bold text-[#358BFF]"
              >
                <a
                  href={article.href}
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label={`לקריאה: ${article.title} (נפתח בחלון חדש)`}
                >
                  לקריאה
                  <ChevronLeft aria-hidden="true" className="size-3" />
                </a>
              </Button>
            </div>
          </CarouselItem>
        ))}
      </CarouselContent>
    </Carousel>
  )
}
