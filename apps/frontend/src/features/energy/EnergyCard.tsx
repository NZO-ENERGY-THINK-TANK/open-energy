import { useState } from 'react'
import DataChartCard from '@/components/data/DataChartCard'
import QueryContent from '@/components/data/QueryContent'
import { Button } from '@/components/ui/button'
import DateRangeFilter from '../../components/data/DateRangeFilter'
import { presetRange } from '../../lib/dateRange'
import { useEnergy } from './api'
import type { Resource } from './api'
import { EnergyMix, ProductionMix } from './EnergyCharts'

export default function EnergyCard({ resource }: { resource: Resource }) {
  const [range, setRange] = useState(() => presetRange('last7Days'))
  const [detailed, setDetailed] = useState(false)
  const { query, effectiveRange, onExport } = useEnergy(resource, range)
  const { data } = query
  const overview = resource === 'overview'
  const title = overview ? 'תמהיל ייצור חשמל' : 'מקורות ייצור חשמל'
  const hasData =
    data && ('series' in data ? data.series.length > 0 : data.total > 0)
  return (
    <DataChartCard
      title={title}
      apiHash={`energy-${resource}`}
      onExport={onExport}
      exportDisabled={!hasData}
      sourceNotes={
        <>
          <p>
            הנתונים נלקחים מאתר חברת ניהול מערכת החשמל –{' '}
            <a
              href="https://www.noga-iso.co.il/systemoperationunit/piechartspage/"
              target="_blank"
              rel="noopener noreferrer"
              className="underline"
            >
              נוגה
            </a>
            .
          </p>
          <p>
            הנתונים הומרו ל-MWh, {overview && 'עברו מיצוע שעתי, '}והם מתעדכנים
            מעת לעת.
          </p>
          <p>
            צטטו אותנו: מרכז השילוב לקיימות, NZO. אתר הדאטה של NZO. {title}.
          </p>
        </>
      }
    >
      <DateRangeFilter value={effectiveRange} onChange={setRange} />
      <QueryContent
        isPending={query.isPending}
        isError={query.isError}
        hasData={!!hasData}
        onRetry={() => void query.refetch()}
      >
        {data &&
          (hasData ? (
            <div className="mt-4 flex flex-col gap-4">
              {'series' in data ? (
                <ProductionMix
                  key={String(detailed)}
                  series={data.series}
                  detailed={detailed}
                />
              ) : (
                <EnergyMix data={data} detailed={detailed} />
              )}
              <Button
                type="button"
                variant="outline"
                className="self-center rounded-full"
                aria-pressed={detailed}
                onClick={() => setDetailed(!detailed)}
              >
                {detailed ? 'הסתר פירוט' : 'הצג נתונים'}
              </Button>
            </div>
          ) : (
            <p role="status" className="py-12 text-center text-slate-600">
              אין נתונים להצגה
            </p>
          ))}
      </QueryContent>
    </DataChartCard>
  )
}
