import { useEffect, useMemo, useRef, useState } from 'react'
import { Grid } from 'antd'
import * as Tooltip from '@radix-ui/react-tooltip'
import { ChevronDown, ExternalLink } from 'lucide-react'
import { Pie, PieChart, ResponsiveContainer } from 'recharts'
import { exportMunicipalRows, municipalApiHash } from '../municipalExport'
import type { SolarCategory, SolarProfile } from '../types'
import { ChartCard, EmptyChart } from './ChartControls'

const palette = [
  '#F88B32',
  '#FFC938',
  '#F9E827',
  '#C4CC56',
  '#8F9E2C',
  '#99C858',
  '#60A261',
  '#367B58',
  '#176AB4',
  '#9EDCE7',
  '#785B91',
  '#B4714F',
  '#466877',
]
const sectors = [
  { name: 'מתחמים ציבוריים', fill: '#ED6A5C' },
  { name: 'מתחמים פרטיים', fill: '#154B0F' },
  { name: 'אחר', fill: '#28698E' },
]

// The API classifies by use, not ownership; keep ambiguous uses under Other.
const sectorByUse: Partial<Record<string, number>> = {
  ציבורי: 0,
  'רשות מקומית': 0,
  'מוסדות חינוך': 0,
  'תשתיות ומתקנים הנדסיים': 0,
  מגורים: 1,
  תעשייה: 1,
  תעשיה: 1,
  'מסחר, משרדים ותיירות': 1,
  חקלאות: 1,
}

const thresholds = { orangeFrom: 20, greenFrom: 80 }
const format = new Intl.NumberFormat('he-IL', { maximumFractionDigits: 1 })
const percent = (rate: number | null) =>
  rate === null ? '—' : `${format.format(rate)}%`

function utilizationColor(rate: number | null) {
  if (rate === null) return 'transparent'
  if (rate < thresholds.orangeFrom) return '#F76B6D'
  if (rate < thresholds.greenFrom) return '#FCB034'
  return '#9ABB38'
}

function solarControls(
  profile: SolarProfile,
  chart: 'potential' | 'utilization',
) {
  return {
    apiHash: municipalApiHash,
    exportFormat: 'CSV' as const,
    onExport: () =>
      exportMunicipalRows(
        `municipal-${chart}-${profile.id}`,
        profile.categories.map((c) => ({
          רשות: profile.name,
          קטגוריה: c.category,
          'הספק מותקן (MW)': c.installed_mw,
          'פוטנציאל מימוש (MW)': c.remaining_mw,
          'סך הפוטנציאל (MW)': c.potential_mw,
          'חלק מהפוטנציאל (%)': c.share_percent,
          'מימוש (%)': c.utilization_percent,
          'מימוש ארצי (%)': c.national_utilization_percent,
        })),
      ),
    notesClassName:
      'w-[226px] space-y-0 border-[#DEDEDE] bg-white px-3 py-6 text-right text-[11px]/4 text-[#59687D] shadow-[0px_2px_30px_2px_#99BF4140] [&>p:last-child]:pt-2',
    notes: (
      <>
        <p className="pb-2">
          מקור:{' '}
          <a
            href="https://www.gov.il/he/departments/ministry_of_energy/govil-landing-page"
            className="text-[#484C56] underline"
          >
            משרד האנרגיה והתשתיות{' '}
            <ExternalLink aria-hidden="true" className="inline size-3" />
          </a>
        </p>
        <p>
          הנתונים כוללים גגות וקירוי, ללא ספירה כפולה של קטגוריות משנה.
          <br />
          בתצוגה זו סך הפוטנציאל הוא ההספק המותקן בתוספת הפוטנציאל למימוש. אחוז
          המימוש הוא חלקו של ההספק המותקן מתוך הסך הזה.
          <br />
          {chart === 'potential'
            ? 'הטבעת החיצונית מציגה את חלקה של כל קטגוריה בסך הפוטנציאל. הטבעת הפנימית מקבצת את הקטגוריות למגזרים לפי סיווג השימוש, לא לפי בעלות בפועל.'
            : 'הקו מסמן את שיעור המימוש הארצי בקטגוריה, לפי סך ההספק המותקן בארץ חלקי סך הפוטנציאל בארץ. מקף מציין שאין פוטנציאל לחישוב שיעור המימוש.'}
        </p>
      </>
    ),
  }
}

export function PotentialChart({ profile }: { profile: SolarProfile }) {
  const chart = useRef<HTMLDivElement>(null)
  const [selected, setSelected] = useState<string | null>(null)
  const [hovered, setHovered] = useState<string | null>(null)

  useEffect(() => {
    if (!selected) return
    function dismiss(event: PointerEvent) {
      if (
        event.target instanceof Node &&
        !chart.current?.contains(event.target)
      ) {
        setSelected(null)
        setHovered(null)
      }
    }
    document.addEventListener('pointerdown', dismiss)
    return () => document.removeEventListener('pointerdown', dismiss)
  }, [selected])
  // Stable ring data keeps Recharts from remounting the tapped sector on hover.
  const { outer, inner } = useMemo(() => {
    const items = profile.categories.map((category, index) => ({
      name: category.category,
      value: category.potential_mw,
      fill: palette[index % palette.length],
      share: category.share_percent,
      sector: sectorByUse[category.category] ?? 2,
    }))
    const inner = sectors.map((sector, index) => {
      const itemsInSector = items.filter((item) => item.sector === index)
      return {
        ...sector,
        key: `sector-${index}`,
        items: itemsInSector,
        value: itemsInSector.reduce((sum, item) => sum + item.value, 0),
      }
    })
    return { outer: inner.flatMap((sector) => sector.items), inner }
  }, [profile.categories])
  const activeKey = hovered ?? selected
  const active =
    inner.find((sector) => sector.key === activeKey) ??
    outer.find((item) => item.name === activeKey)
  function select(name: string) {
    setHovered(null)
    setSelected(name)
  }
  const rings = useMemo(() => {
    function interactions(items: { name: string; key?: string }[]) {
      return {
        onMouseEnter: (_: unknown, index: number) =>
          setHovered(items[index].key ?? items[index].name),
        onMouseLeave: () => setHovered(null),
        onClick: (_: unknown, index: number) =>
          select(items[index].key ?? items[index].name),
      }
    }
    return (
      <ResponsiveContainer width="100%" aspect={1}>
        <PieChart>
          <Pie
            data={outer}
            {...interactions(outer)}
            dataKey="value"
            startAngle={90}
            endAngle={-270}
            innerRadius="60%"
            outerRadius="98%"
            isAnimationActive={false}
          />
          <Pie
            data={inner}
            {...interactions(inner)}
            dataKey="value"
            startAngle={90}
            endAngle={-270}
            innerRadius="41%"
            outerRadius="51%"
            isAnimationActive={false}
          />
        </PieChart>
      </ResponsiveContainer>
    )
  }, [outer, inner])
  return (
    <ChartCard
      title="פוטנציאל מימוש לפי סקטורים"
      {...solarControls(profile, 'potential')}
    >
      {!profile.potential_mw ? (
        <EmptyChart />
      ) : (
        <div
          ref={chart}
          onKeyDown={(event) => {
            if (event.key === 'Escape') {
              setSelected(null)
              setHovered(null)
            }
          }}
        >
          <div className="@container relative">
            <div
              dir="ltr"
              className="relative mx-auto aspect-square w-full max-w-[254px] @max-[28rem]:max-w-[220px]"
            >
              <div className="pointer-events-none absolute inset-0 m-auto flex size-[40%] flex-col items-center justify-center gap-0.5 text-center text-xs text-[#59687D]">
                <span>סה״כ</span>
                <strong className="text-sm text-[#484C56]">
                  MW {format.format(profile.potential_mw)}
                </strong>
              </div>
              {rings}
            </div>
            <div
              role="status"
              className="pointer-events-none flex h-14 justify-center @[28rem]:absolute @[28rem]:top-4 @[28rem]:right-1 @[28rem]:h-auto"
            >
              {active && (
                <div
                  dir="rtl"
                  className="rounded-lg border border-[#F88B32] bg-[#F8F8F8] px-3 py-1 text-center text-sm text-[#59687D] shadow-lg"
                >
                  <div>
                    {active.name} |{' '}
                    <bdi>
                      {percent((active.value / profile.potential_mw) * 100)}
                    </bdi>
                  </div>
                  <strong dir="ltr" className="block">
                    {format.format(active.value)} MW
                  </strong>
                </div>
              )}
            </div>
          </div>
          <div dir="rtl" className="mt-7 flex flex-col gap-3 text-sm">
            {inner.map((sector, index) => (
              <details
                key={sector.key}
                open={index === 0}
                className="group rounded-lg border border-[#DEDEDE] px-3"
              >
                <summary className="flex min-h-8 cursor-pointer list-none items-center justify-between gap-2 font-semibold text-[#484C56] [&::-webkit-details-marker]:hidden">
                  <span
                    className="border-s-4 ps-2"
                    style={{ borderColor: sector.fill }}
                  >
                    {sector.name}{' '}
                    <bdi>
                      {percent((sector.value / profile.potential_mw) * 100)}
                    </bdi>
                  </span>
                  <ChevronDown
                    aria-hidden="true"
                    size={14}
                    className="text-[#59687D] group-open:rotate-180"
                  />
                </summary>
                <div className="grid gap-x-4 gap-y-1 pb-1 sm:grid-cols-2">
                  {sector.items.map((item) => (
                    <button
                      key={item.name}
                      type="button"
                      aria-pressed={selected === item.name}
                      aria-label={`${item.name}: ${format.format(item.value)} MW, ${percent(item.share)}`}
                      onClick={() => select(item.name)}
                      className="flex min-h-8 items-center gap-2 text-start font-medium text-[#59687D] hover:underline aria-pressed:font-bold aria-pressed:underline"
                    >
                      <span
                        aria-hidden="true"
                        className="size-2 shrink-0 rounded-full"
                        style={{ background: item.fill }}
                      />
                      {item.name}
                    </button>
                  ))}
                </div>
              </details>
            ))}
          </div>
        </div>
      )}
    </ChartCard>
  )
}

const shortLabels: Record<string, string> = {
  'תשתיות ומתקנים הנדסיים': 'תשתיות',
  'מסחר, משרדים ותיירות': 'מסחר',
  'חניון תחבורה ומסופים': 'מסופים',
}

export function UtilizationChart({ profile }: { profile: SolarProfile }) {
  const desktop = Grid.useBreakpoint().md
  const [selected, setSelected] = useState<number | null>(null)
  const active = profile.categories[selected ?? 0]
  return (
    <ChartCard
      title="מימוש פוטנציאל סולארי"
      compactMobile
      filters={
        <h4 className="text-xl font-bold text-[#276E4E] md:text-2xl">
          {profile.name}
        </h4>
      }
      {...solarControls(profile, 'utilization')}
    >
      {!active ? (
        <EmptyChart />
      ) : (
        <>
          <div className="mb-5 hidden items-center gap-2 text-sm text-[#59687D] md:flex">
            <span className="h-0.5 w-5 bg-[#60646B]" />
            מימוש ארצי
          </div>
          <div className="overflow-x-auto pb-2 max-md:mt-4 max-md:snap-x">
            <Tooltip.Provider delayDuration={0} disableHoverableContent>
              <div className="flex items-start pt-1 md:min-w-max md:gap-1 md:px-1">
                {profile.categories.map((c, i) => {
                  const rate = c.utilization_percent
                  return (
                    <Tooltip.Root
                      key={c.category}
                      open={!!desktop && selected === i}
                    >
                      <Tooltip.Trigger asChild>
                        <button
                          type="button"
                          aria-pressed={desktop ? selected === i : active === c}
                          aria-label={`${c.category}: ${percent(rate)}`}
                          onFocus={() => setSelected(i)}
                          onMouseEnter={() => setSelected(i)}
                          onMouseLeave={() => desktop && setSelected(null)}
                          onBlur={() => desktop && setSelected(null)}
                          onKeyDown={(event) => {
                            if (event.key === 'Escape') setSelected(null)
                          }}
                          onClick={() => setSelected(i)}
                          className="flex min-w-0 shrink-0 basis-1/8 cursor-pointer snap-start flex-col items-center gap-1 text-[10px] leading-tight text-[#484C56] focus-visible:-outline-offset-2 md:w-[55px] md:flex-1 md:gap-2 md:rounded md:text-xs md:aria-pressed:bg-[#FDFBF6]"
                        >
                          <span className="flex w-full justify-center max-md:border-b max-md:border-[#59687D]">
                            <span className="relative h-44 w-[54%] max-w-6 rounded-t bg-[#DEDEDE] md:h-56 md:w-6">
                              <span
                                className="absolute inset-x-0 bottom-0 rounded-t"
                                style={{
                                  height: `${rate ?? 0}%`,
                                  backgroundColor: utilizationColor(rate),
                                }}
                              />
                              {c.national_utilization_percent !== null && (
                                <span
                                  className="absolute inset-x-0 h-0.5 bg-[#60646B]"
                                  style={{
                                    bottom: `${c.national_utilization_percent}%`,
                                  }}
                                />
                              )}
                            </span>
                          </span>
                          <bdi className="text-[11px] font-bold md:text-sm">
                            <span className="md:hidden">
                              {rate === null ? '—' : `${Math.round(rate)}%`}
                            </span>
                            <span className="hidden md:inline">
                              {percent(rate)}
                            </span>
                          </bdi>
                          <span className="max-w-full wrap-anywhere md:hidden">
                            {shortLabels[c.category] ?? c.category}
                          </span>
                          <span className="hidden md:inline">{c.category}</span>
                        </button>
                      </Tooltip.Trigger>
                      <Tooltip.Portal>
                        <Tooltip.Content
                          side="left"
                          sideOffset={6}
                          collisionPadding={10}
                          className="pointer-events-none z-50 rounded-lg border bg-white p-4 shadow-lg"
                        >
                          <UtilizationDetails active={c} />
                        </Tooltip.Content>
                      </Tooltip.Portal>
                    </Tooltip.Root>
                  )
                })}
              </div>
            </Tooltip.Provider>
          </div>
          {!desktop && (
            <div aria-live="polite" className="mt-5 border-t pt-3">
              <UtilizationDetails active={active} />
            </div>
          )}
        </>
      )}
    </ChartCard>
  )
}

function UtilizationDetails({ active }: { active: SolarCategory }) {
  return (
    <div
      dir="rtl"
      className="flex flex-col gap-3 text-right text-xs text-[#59687D]"
    >
      <strong className="basis-full text-[#484C56]">{active.category}</strong>
      <div className="flex flex-col gap-3">
        <div className="flex items-start gap-3">
          <span className="size-3.5 rounded-sm bg-[#DEDEDE]" />
          <div>
            פוטנציאל מימוש
            <strong
              dir="ltr"
              className="mt-1 block text-right text-sm text-[#484C56]"
            >
              {format.format(active.remaining_mw)} MW
            </strong>
          </div>
        </div>
        <div className="flex items-start gap-3">
          <span
            className="size-3.5 rounded-sm"
            style={{
              backgroundColor: utilizationColor(active.utilization_percent),
            }}
          />
          <div>
            אחוז מימוש
            <strong
              dir="ltr"
              className="mt-1 block text-right text-sm text-[#484C56]"
            >
              {percent(active.utilization_percent)}
            </strong>
          </div>
        </div>
        <div className="flex items-start gap-3">
          <span className="mt-2 h-px w-3.5 bg-[#60646B]" />
          <div>
            מימוש ארצי
            <strong
              dir="ltr"
              className="mt-1 block text-right text-sm text-[#484C56]"
            >
              {percent(active.national_utilization_percent)}
            </strong>
          </div>
        </div>
      </div>
    </div>
  )
}
