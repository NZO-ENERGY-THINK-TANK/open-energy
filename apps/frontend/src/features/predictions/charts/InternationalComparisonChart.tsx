import { useMemo, useState } from 'react'
import ChartDataActions from '@/components/data/ChartDataActions'
import QueryContent from '@/components/data/QueryContent'
import {
  exportInternationalComparison,
  useInternationalComparison,
} from '../api'
import type { InternationalRegion } from '../types'
import { Info } from 'lucide-react'

import { Button } from '@/components/ui/button'
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from '@/components/ui/popover'

const years = [2024, 2030, 2050] as const
const series = [
  {
    key: 'solarPct',
    year: 2024,
    color: '#f6cf65',
    label: 'שיעור אנרגיה סולארית בשנת 2024',
  },
  { key: 'renewableRemainderPct', year: 2024, color: '#92c854', label: 'כיום' },
  {
    key: 'target2030Pct',
    year: 2030,
    color: '#bdcb5d',
    label: 'יעדי אנרגיה מתחדשת ל-2030',
  },
  {
    key: 'target2050Pct',
    year: 2050,
    color: '#8abce4',
    label: 'יעדי אנרגיה מתחדשת ל-2050',
  },
] as const
const title = 'השוואה בין לאומית של יעדי מתחדשות וייצור אנרגיה סולארית'
type SeriesKey = (typeof series)[number]['key']
type ComparisonRow = Record<SeriesKey, number | null> & {
  country: string
  cumulative: Record<SeriesKey, number | null>
}

function toPercent(
  value: number | null | undefined,
  unit: string | undefined,
): number | null {
  return value == null
    ? null
    : unit === 'percent' || unit === '%'
      ? value
      : value * 100
}

function buildComparisonRows(
  regions: InternationalRegion[],
  unit: string | undefined,
  includeSolar: boolean,
  include2030: boolean,
  include2050: boolean,
): ComparisonRow[] {
  return regions.map((region) => {
    const solar =
      includeSolar && region.solar_data_available !== false
        ? toPercent(region.solar_share_percent_2024, unit)
        : null
    const total = toPercent(region.renewable_share_percent_2024, unit)
    const remainder = total == null ? null : Math.max(0, total - (solar ?? 0))
    const baseline = (solar ?? 0) + (remainder ?? 0)
    const target2030 = toPercent(region.renewable_target_percent_2030, unit)
    const target2050 = include2050
      ? toPercent(region.renewable_target_percent_2050, unit)
      : null
    return {
      country: region.region_he || region.region,
      solarPct: solar,
      renewableRemainderPct: remainder,
      target2030Pct:
        include2030 && target2030 != null
          ? Math.max(0, target2030 - baseline)
          : null,
      // The 2050 gap still uses the underlying 2030 target when its layer is hidden.
      target2050Pct:
        target2050 != null && target2030 != null
          ? Math.max(0, target2050 - target2030)
          : null,
      cumulative: {
        solarPct: solar,
        renewableRemainderPct: remainder == null ? null : baseline,
        target2030Pct: include2030 ? target2030 : null,
        target2050Pct: target2050,
      },
    }
  })
}

function formatPercent(value: number) {
  const rounded = Math.round(value * 10) / 10
  return `${rounded}%`
}

function InternationalComparisonPlot({
  rows,
  keys,
  hovered,
}: {
  rows: ComparisonRow[]
  keys: SeriesKey[]
  hovered: SeriesKey | null
}) {
  const maximum = Math.max(
    100,
    ...rows.flatMap((row) => series.map(({ key }) => row.cumulative[key] ?? 0)),
  )
  const scale = (value: number) => `${(value / maximum) * 100}%`
  const highlighted = hovered && keys.includes(hovered) ? hovered : null

  return (
    <div dir="ltr" className="overflow-x-auto">
      <table className="w-full min-w-[320px] table-fixed text-sm text-[#484C56]">
        <caption className="sr-only">{title}</caption>
        <thead>
          <tr className="border-b border-[#D6D6D6]">
            <th scope="col" className="w-1/4 p-2 text-right" lang="he">
              מדינה
            </th>
            {years.map((year) => (
              <th key={year} scope="col" className="p-2">
                {year}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map((row) => (
            <tr key={row.country} className="border-b border-gray-100">
              <th scope="row" dir="auto" className="p-2 text-right font-medium">
                {row.country}
              </th>
              {years.map((year) => {
                const items = series.filter(
                  ({ year: seriesYear, key }) =>
                    seriesYear === year &&
                    keys.includes(key) &&
                    row.cumulative[key] != null,
                )
                return (
                  <td key={year} className="p-2 md:px-4">
                    <div className="flex h-4 items-center" aria-hidden="true">
                      {items.map(({ key, color }) => {
                        const value = row[key]
                        if (value == null || value <= 0) return null
                        const isActual = year === 2024
                        return (
                          <span
                            key={key}
                            className={
                              isActual ? 'h-full' : 'border-t-4 border-dotted'
                            }
                            style={{
                              marginLeft: isActual
                                ? undefined
                                : scale((row.cumulative[key] ?? 0) - value),
                              width: scale(value),
                              backgroundColor: isActual ? color : undefined,
                              borderColor: color,
                              opacity:
                                highlighted && highlighted !== key ? 0.35 : 1,
                            }}
                          />
                        )
                      })}
                    </div>
                    <div className="flex flex-wrap gap-x-2 text-xs tabular-nums">
                      {items.map(({ key, label, color }) => {
                        const value = row.cumulative[key]
                        if (value == null) return null
                        const description =
                          key === 'renewableRemainderPct'
                            ? 'שיעור אנרגיה מתחדשת בשנת 2024'
                            : label
                        return (
                          <span
                            key={key}
                            title={description}
                            className="inline-flex items-center gap-1"
                          >
                            {year === 2024 && (
                              <span
                                aria-hidden="true"
                                className="size-2"
                                style={{ backgroundColor: color }}
                              />
                            )}
                            <span className="sr-only">{description}: </span>
                            {formatPercent(value)}
                          </span>
                        )
                      })}
                      {items.length === 0 && (
                        <span>
                          <span className="sr-only">אין נתונים להצגה</span>
                          <span aria-hidden="true">—</span>
                        </span>
                      )}
                    </div>
                  </td>
                )
              })}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}

export default function InternationalComparisonChart() {
  const [includeSolar, setIncludeSolar] = useState(true)
  const [include2030, setInclude2030] = useState(true)
  const [include2050, setInclude2050] = useState(true)
  const [hovered, setHovered] = useState<SeriesKey | null>(null)
  const filters = {
    include_2050_targets: include2050,
    include_solar_share: includeSolar,
  }
  const query = useInternationalComparison(filters)
  const rows = useMemo(
    () =>
      buildComparisonRows(
        query.data?.regions ?? [],
        query.data?.value_unit,
        includeSolar,
        include2030,
        include2050,
      ),
    [
      query.data?.regions,
      query.data?.value_unit,
      includeSolar,
      include2030,
      include2050,
    ],
  )
  const hasCurrentShare = (query.data?.regions ?? []).some(
    (region) => (region.renewable_share_percent_2024 ?? 0) > 0,
  )
  const keys = series
    .filter((item) =>
      item.key === 'solarPct'
        ? includeSolar
        : item.key === 'target2030Pct'
          ? include2030
          : item.key === 'target2050Pct'
            ? include2050
            : hasCurrentShare,
    )
    .map((item) => item.key)

  return (
    <div className="w-full bg-white">
      <header className="mb-4 flex flex-col items-stretch justify-between gap-4 md:flex-row md:items-start">
        <div className="flex min-w-0 items-start gap-2">
          <h3 className="text-lg leading-snug font-bold text-[#484C56] md:text-xl">
            {title}
          </h3>
          <Popover>
            <PopoverTrigger asChild>
              <Button
                variant="ghost"
                size="icon"
                aria-label={`מקור והערות: ${title}`}
                className="shrink-0"
              >
                <Info size={21} className="text-[#A1A1A1]" />
              </Button>
            </PopoverTrigger>
            <PopoverContent
              dir="rtl"
              className="max-h-[70vh] w-[min(90vw,388px)] space-y-3 overflow-y-auto text-sm"
            >
              <p>
                הנתונים נלקחים מסוכנות האנרגיה הבין-לאומית (IEA), תכניות אנרגיה
                ואקלים לאומיות (NECP) של ספרד ויוון לשנים 2021-2030, נציבות
                האנרגיה של קליפורניה (CEC), דו&quot;חות מצב משק החשמל השנתיים,
                החלטת ממשלה 465, והתרחיש הצהוב במתווה לאיפוס פליטות גזי חממה עד
                לשנת 2050.
              </p>
              <p>הנתונים מתעדכנים מעת לעת.</p>
              <p>
                צטטו אותנו: מרכז השל לקיימות, NZO. אתר הדאטה של NZO. השוואה בין
                לאומית של יעדי מתחדשות וייצור אנרגיה סולארית.
              </p>
              {query.data?.source?.source_notes?.map((note) => (
                <p key={note}>{note}</p>
              ))}
              {query.data?.validation?.map((note, index) => (
                <p key={index}>
                  {[note.region, note.detail ?? note.code]
                    .filter(Boolean)
                    .join(': ')}
                </p>
              ))}
            </PopoverContent>
          </Popover>
        </div>
        <ChartDataActions
          title={title}
          apiHash="renewables-delivery-4-international-renewable-comparison"
          onExport={() => exportInternationalComparison(filters)}
          downloadFirst
          className="justify-end gap-3 md:justify-start [&_img]:size-7"
        />
      </header>
      <nav
        aria-label="מקרא השוואה בינלאומית"
        className="mb-6 flex flex-wrap items-center justify-start gap-6 text-right"
      >
        {series
          .filter(
            (item) => item.key !== 'renewableRemainderPct' || hasCurrentShare,
          )
          .map((item) => {
            if (item.key === 'renewableRemainderPct')
              return (
                <span
                  key={item.key}
                  className="flex items-center gap-2.5 text-sm font-medium text-[#484C56]"
                  onMouseEnter={() => setHovered(item.key)}
                  onMouseLeave={() => setHovered(null)}
                >
                  <span
                    aria-hidden="true"
                    className="h-2.5 w-5 shrink-0"
                    style={{ backgroundColor: item.color }}
                  />
                  {item.label}
                </span>
              )
            const enabled =
              item.key === 'solarPct'
                ? includeSolar
                : item.key === 'target2030Pct'
                  ? include2030
                  : include2050
            return (
              <button
                key={item.key}
                type="button"
                aria-pressed={enabled}
                className="flex items-center gap-2.5 rounded text-sm leading-tight font-medium text-[#484C56] transition-opacity focus-visible:outline-2 focus-visible:outline-offset-4"
                style={{ opacity: enabled ? 1 : 0.45 }}
                onClick={() => {
                  if (item.key === 'solarPct')
                    setIncludeSolar((value) => !value)
                  else if (item.key === 'target2030Pct')
                    setInclude2030((value) => !value)
                  else setInclude2050((value) => !value)
                }}
                onMouseEnter={() => setHovered(enabled ? item.key : null)}
                onMouseLeave={() => setHovered(null)}
                onFocus={() => setHovered(enabled ? item.key : null)}
                onBlur={() => setHovered(null)}
              >
                <span
                  aria-hidden="true"
                  className={
                    item.year === 2024
                      ? 'h-2.5 w-5 shrink-0'
                      : 'w-5 shrink-0 border-t-4 border-dotted'
                  }
                  style={{
                    backgroundColor:
                      item.year === 2024 ? item.color : undefined,
                    borderColor: item.color,
                  }}
                />
                {item.label}
              </button>
            )
          })}
      </nav>

      <QueryContent
        isPending={query.isPending}
        isError={query.isError}
        hasData={rows.length > 0}
        onRetry={() => void query.refetch()}
      >
        {rows.length ? (
          <InternationalComparisonPlot
            rows={rows}
            keys={keys}
            hovered={hovered}
          />
        ) : (
          !query.isError && (
            <p
              role="status"
              className="py-8 text-center text-sm text-[#59687D]"
            >
              אין נתונים להצגה.
            </p>
          )
        )}
        {includeSolar &&
          (query.data?.regions_without_solar_data?.length ?? 0) > 0 && (
            <aside className="mt-4 rounded-[10px] border border-dashed border-[#BDBDBD] bg-[#F8F8F8] p-3 text-sm text-[#484C56] md:w-[280px]">
              <h4 className="mb-1 font-bold">
                * נתוני אנרגיה סולארית חסרים עבור:
              </h4>
              <ul>
                {query.data?.regions_without_solar_data?.map((name) => (
                  <li key={name}>{name}</li>
                ))}
              </ul>
            </aside>
          )}
      </QueryContent>
    </div>
  )
}
