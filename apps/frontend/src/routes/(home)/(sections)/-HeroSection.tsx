import { Link } from '@tanstack/react-router'
import electricitySectorIcon from '@/assets/icons/home-electricity-sector.svg'
import renewableEnergyIcon from '@/assets/icons/home-renewable-energy.svg'
import emissionsIcon from '@/assets/icons/home-emissions.svg'
import climateIcon from '@/assets/icons/home-climate.svg'
import predictionsIcon from '@/assets/icons/home-predictions.svg'
import homeStart from '@/assets/heroes/home-start.jpg'
import homeMiddle from '@/assets/heroes/home-middle.png'
import homeEnd from '@/assets/heroes/home-end.png'

import { Button } from '@/components/ui/button'

const topicLinkClassName =
  'w-max justify-between gap-2 rounded-full border-[#DEDEDE] bg-transparent px-2 text-slate-700 hover:bg-white/90 md:px-3'

export default function HeroSection() {
  return (
    <section
      aria-labelledby="hero-heading"
      className="min-h-[500px] overflow-hidden rounded-[20px] border border-[#DEDEDE]/70 bg-[#FDFBF6] md:rounded-[40px]"
    >
      <div className="relative z-10 flex min-h-[500px] flex-col-reverse md:grid md:grid-cols-2">
        <div className="max-w-2xl p-6 text-right md:p-[60px] md:pb-[30px]">
          <h1
            id="hero-heading"
            className="text-3xl leading-tight font-extrabold text-[#484C56] md:text-[45px]"
          >
            נתוני משק החשמל
          </h1>
          <div className="my-3 mr-0 h-1 w-[46px] bg-[#276E4E] md:my-[18px]" />

          <p className="mr-0 mb-12 max-w-lg text-base leading-relaxed text-slate-700 md:text-xl">
            פלטפורמה מרכזית למעקב אחר משק החשמל בישראל: נתונים עדכניים, מגמות
            ותובנות לקידום מערכת חשמל מבוססת אנרגיה מתחדשת.
          </p>

          <div className="mt-10 md:mt-20">
            <h2 className="mb-2 text-lg font-bold text-[#276E4E] md:mb-4 md:text-2xl">
              מה מעניין אותך?
            </h2>
            <nav
              aria-label="נושאי נתוני אנרגיה"
              className="flex flex-wrap gap-2 md:gap-3"
            >
              <Button asChild variant="outline" className={topicLinkClassName}>
                <a href="#electricity-sector">
                  <img
                    src={electricitySectorIcon}
                    width={32}
                    height={32}
                    alt=""
                    className="shrink-0"
                  />
                  <span className="font-medium">משק החשמל</span>
                </a>
              </Button>

              <Button asChild variant="outline" className={topicLinkClassName}>
                <Link to="/renewable-energy">
                  <img
                    src={renewableEnergyIcon}
                    width={32}
                    height={32}
                    alt=""
                    className="shrink-0"
                  />
                  <span className="font-medium">אנרגיות מתחדשות</span>
                </Link>
              </Button>

              <Button asChild variant="outline" className={topicLinkClassName}>
                <Link to="/emissions">
                  <img
                    src={emissionsIcon}
                    width={32}
                    height={32}
                    alt=""
                    className="shrink-0"
                  />
                  <span className="font-medium">פליטות CO2</span>
                </Link>
              </Button>

              <Button asChild variant="outline" className={topicLinkClassName}>
                <Link to="/climate">
                  <img
                    src={climateIcon}
                    width={32}
                    height={32}
                    alt=""
                    className="shrink-0"
                  />
                  <span className="font-medium">אקלים</span>
                </Link>
              </Button>

              <Button asChild variant="outline" className={topicLinkClassName}>
                <Link to="/predictions">
                  <img
                    src={predictionsIcon}
                    width={33}
                    height={33}
                    alt=""
                    className="shrink-0"
                  />
                  <span className="font-medium">תחזיות והשוואות</span>
                </Link>
              </Button>
            </nav>
          </div>
        </div>

        <div className="relative flex w-full justify-between gap-4 p-6 md:p-[30px] md:pr-0">
          <div className="w-full min-w-0">
            <img
              src={homeStart}
              width={192}
              height={308}
              className="w-full rounded-full md:h-[308px] md:w-[192px]"
              alt=""
            />
          </div>
          <div className="w-full min-w-0">
            <img
              src={homeMiddle}
              width={192}
              height={308}
              className="mt-20 w-full md:mt-40 md:h-[308px] md:w-[192px]"
              alt=""
            />
          </div>
          <div className="w-full min-w-0">
            <img
              src={homeEnd}
              width={192}
              height={308}
              className="w-full md:h-[308px] md:w-[192px]"
              alt=""
            />
          </div>
        </div>
      </div>
    </section>
  )
}
