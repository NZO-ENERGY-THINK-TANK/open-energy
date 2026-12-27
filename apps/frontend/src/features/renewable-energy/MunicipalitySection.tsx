import { useState } from 'react'
import { ArrowLeft, ArrowRight } from 'lucide-react'
import QueryContent from '@/components/data/QueryContent'
import { useMunicipality } from './api'
import MunicipalitySearch from './MunicipalitySearch'
import MunicipalHistory from './charts/MunicipalHistory'
import { PotentialChart, UtilizationChart } from './charts/MunicipalSolar'
import type { SolarProfile } from './types'

const panel =
  'min-w-0 rounded-[20px] border border-[#DEDEDE]/70 bg-[#FDFBF6] px-3 py-6 md:rounded-[40px] md:p-10 xl:p-[60px]'
const grid = 'grid min-w-0 gap-6 lg:grid-cols-2 lg:gap-10'

function SimilarMunicipalities({ peers }: { peers: SolarProfile[] }) {
  const [index, setIndex] = useState(0)
  const count = peers.length
  if (!count) return null
  const arrow =
    'grid size-10 place-items-center rounded-full border border-[#1E8025] text-[#1E8025] hover:bg-white'
  return (
    <section className={panel} aria-label="רשויות דומות">
      <h2 className="text-xl font-bold text-[#276E4E] md:text-2xl">
        נתוני מימוש ברשויות דומות
      </h2>
      <div className="mt-3 mb-7 flex flex-wrap gap-2">
        {peers.map((peer, i) => (
          <button
            type="button"
            key={peer.id}
            aria-pressed={index === i}
            onClick={() => setIndex(i)}
            className="rounded-full border bg-white px-4 py-1.5 font-bold text-[#59687D] aria-pressed:bg-[#59687D] aria-pressed:text-white"
          >
            {peer.name}
          </button>
        ))}
      </div>
      <div className={grid} aria-live="polite">
        <UtilizationChart key={peers[index].id} profile={peers[index]} />
        {count > 1 && (
          <div className="hidden min-w-0 lg:grid">
            <UtilizationChart
              key={peers[(index + 1) % count].id}
              profile={peers[(index + 1) % count]}
            />
          </div>
        )}
      </div>
      {count > 1 && (
        <div className="mt-5 flex justify-between">
          <button
            type="button"
            aria-label="לרשות הקודמת"
            className={arrow}
            onClick={() => setIndex((index + count - 1) % count)}
          >
            <ArrowRight size={20} />
          </button>
          <button
            type="button"
            aria-label="לרשות הבאה"
            className={arrow}
            onClick={() => setIndex((index + 1) % count)}
          >
            <ArrowLeft size={20} />
          </button>
        </div>
      )}
    </section>
  )
}

export default function MunicipalitySection() {
  const [id, setId] = useState(5000)
  const { data, isPending, isError, refetch } = useMunicipality(id)
  return (
    <div className="flex min-w-0 flex-col gap-5 text-[#484C56] md:gap-10">
      <section className={panel}>
        <h2 className="text-2xl font-extrabold text-[#276E4E] md:text-[34px]">
          תצוגה יישובית
        </h2>
        <p className="mt-4 mb-5 max-w-[540px] text-lg leading-relaxed">
          גלו איפה טמון פוטנציאל האנרגיה הסולארית ברשות שלכם, כמה ממנו כבר מומש
          ואיך הרשות שלכם משתווה לממוצע הארצי.
        </p>
        <MunicipalitySearch id={id} onSelect={setId} />
        <QueryContent
          isPending={isPending}
          isError={isError}
          hasData={!!data}
          onRetry={() => void refetch()}
        >
          {data && (
            <div key={id} className={`${grid} mt-9`}>
              <PotentialChart profile={data} />
              <UtilizationChart profile={data} />
            </div>
          )}
        </QueryContent>
      </section>
      {data && (
        <>
          <SimilarMunicipalities key={id} peers={data.similar} />
          <section className={panel}>
            {data.history.length ? (
              <MunicipalHistory municipality={data} />
            ) : (
              <p role="status">אין נתוני חיבורים לרשת עבור {data.name}.</p>
            )}
          </section>
        </>
      )}
    </div>
  )
}
