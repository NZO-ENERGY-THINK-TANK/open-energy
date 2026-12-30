import { useState } from 'react'
import { Grid } from 'antd'
import {
  Bar,
  CartesianGrid,
  Cell,
  ComposedChart,
  LabelList,
  Line,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts'
import { exportMunicipalRows, municipalApiHash } from '../municipalExport'
import type { Municipality } from '../types'
import { ChartCard, EmptyChart, Legend, ModeSwitch } from './ChartControls'
import SectionHeading from '@/features/renewable-energy/SectionHeading'

const options = [
  { value: 'count', label: 'מספר מתקנים' },
  { value: 'mw', label: 'הספק מותקן' },
]
const green = '#60A261'
const partialGreen = '#90BF91'
const black = '#000000'
const format = new Intl.NumberFormat('he-IL', { maximumFractionDigits: 3 })

export default function MunicipalHistory({
  municipality,
}: {
  municipality: Municipality
}) {
  const mobile = Grid.useBreakpoint().md === false
  const [mode, setMode] = useState('count')
  const [hovered, setHovered] = useState<string | null>(null)
  const count = mode === 'count'
  const labels = mobile
    ? [{ value: 'count', label: 'כמות התקנות' }, options[1]]
    : options
  const metric = count ? labels[0].label : `${options[1].label} (MW)`
  const averageExplanation = `בכל שנה מחלקים את ${count ? 'מספר המתקנים החדשים שחוברו לרשת' : 'סך ההספק של המתקנים החדשים שחוברו לרשת (MW)'} במספר הרשויות שבמאגר נתוני החיבורים, כולל רשויות שלא היו בהן חיבורים חדשים באותה שנה.`
  const series = [
    {
      key: 'national',
      label: 'ממוצע ארצי',
      color: black,
      marker: 'line' as const,
      explanation: averageExplanation,
    },
    {
      key: 'local',
      label: 'כמות ההתקנות שבוצעו באותה שנה',
      color: green,
    },
  ]
  const rows = (municipality.history ?? []).map((point) => ({
    year: point.year,
    local: count ? point.installation_count : point.installed_mw,
    national: count
      ? Math.round(point.national_mean_installation_count)
      : point.national_mean_installed_mw,
  }))
  const lastDate = municipality.coverage?.last_connection_date
  const lastYear = Number(lastDate?.slice(0, 4))
  const partial =
    lastDate &&
    !lastDate.endsWith('-12-31') &&
    rows.some((row) => row.year === lastYear)

  const barWidth = mobile ? 13 : 28

  return (
    <div dir="rtl" className="min-w-0">
      <ChartCard
        title={'חיבורים חדשים לרשת לפי שנה'}
        exportFormat="CSV"
        apiHash={municipalApiHash}
        notes={
          <p>הנתונים מציגים חיבורים חדשים בכל שנה. {averageExplanation}</p>
        }
        onExport={() =>
          exportMunicipalRows(
            `municipal-history-${municipality.id}-${mode}`,
            rows.map(({ year, local, national }) => ({
              רשות: municipality.name,
              שנה: year,
              [metric]: local ?? null,
              [`ממוצע ארצי – ${metric}`]: national ?? null,
            })),
          )
        }
      >
        {rows.length === 0 ? (
          <EmptyChart />
        ) : (
          <>
            <SectionHeading className="mb-4" as="h4">
              {municipality.name}
            </SectionHeading>
            <ModeSwitch
              value={mode}
              options={labels}
              onChange={setMode}
              fullWidth={mobile}
            />
            <div
              dir={mobile ? 'ltr' : 'rtl'}
              className="mt-4 overflow-x-auto max-md:-mr-4"
            >
              <div
                dir="ltr"
                className="h-[280px] md:h-[420px]"
                style={{
                  minWidth: mobile
                    ? rows.length * 23 + 26
                    : rows.length * 48 + 100,
                }}
              >
                <ResponsiveContainer width="100%" height="100%">
                  <ComposedChart
                    data={rows}
                    margin={{ top: mobile ? 4 : 28, right: mobile ? 4 : 12 }}
                  >
                    <CartesianGrid
                      vertical={false}
                      stroke={mobile ? '#E9E9E9' : undefined}
                      strokeDasharray={mobile ? undefined : '6 6'}
                    />
                    <XAxis
                      dataKey="year"
                      interval={0}
                      tickLine={!mobile}
                      tick={{ fontSize: mobile ? 8 : 12 }}
                    />
                    <YAxis
                      width={mobile ? 21 : 88}
                      allowDecimals={!count}
                      tickCount={mobile ? 10 : 5}
                      interval={mobile ? 0 : undefined}
                      tickLine={!mobile}
                      tick={{ fontSize: 12, opacity: mobile ? 0 : 1 }}
                      tickFormatter={format.format}
                      label={{
                        value: metric,
                        angle: -90,
                        position: mobile ? 'center' : 'insideLeft',
                        fontSize: mobile ? 12 : undefined,
                      }}
                    />
                    <Tooltip
                      isAnimationActive={false}
                      content={({ active, label, payload }) =>
                        active && payload?.length ? (
                          <div
                            dir="rtl"
                            role="status"
                            className="min-w-48 rounded-xl border border-border bg-background px-6 py-2.5 text-right text-base text-[#484C56] shadow-sm"
                          >
                            <p className="mb-2">שנת {label}</p>
                            <ul className="flex flex-col gap-3">
                              {series.map(({ key, label: name, color }) => {
                                const value = payload.find(
                                  (entry) => entry.dataKey === key,
                                )?.value
                                if (value == null) return null

                                return (
                                  <li
                                    key={key}
                                    className="flex items-start gap-4"
                                  >
                                    <span
                                      aria-hidden="true"
                                      className="flex size-5 shrink-0 items-center"
                                    >
                                      {key === 'local' ? (
                                        <span
                                          className="size-full rounded-[3px]"
                                          style={{
                                            backgroundColor:
                                              partial && label === lastYear
                                                ? partialGreen
                                                : color,
                                          }}
                                        />
                                      ) : (
                                        <span className="h-0.5 w-full bg-current" />
                                      )}
                                    </span>
                                    <div>
                                      <div>
                                        {key === 'local'
                                          ? municipality.name
                                          : name}
                                      </div>
                                      <div className="text-lg font-semibold">
                                        <bdi>
                                          {format.format(Number(value))}{' '}
                                          {count ? 'מתקנים' : 'MW'}
                                        </bdi>
                                      </div>
                                    </div>
                                  </li>
                                )
                              })}
                            </ul>
                          </div>
                        ) : null
                      }
                    />
                    <Bar
                      dataKey="local"
                      name={municipality.name}
                      fill={green}
                      maxBarSize={barWidth}
                      radius={[5, 5, 0, 0]}
                      opacity={hovered === 'national' ? 0.3 : 1}
                    >
                      {rows.map(({ year }) => (
                        <Cell
                          key={year}
                          fill={
                            partial && year === lastYear ? partialGreen : green
                          }
                        />
                      ))}
                      {!mobile && (
                        <LabelList
                          dataKey="local"
                          position="top"
                          formatter={(value) =>
                            value == null ? '' : format.format(Number(value))
                          }
                          style={{ fill: '#484C56', fontSize: 12 }}
                        />
                      )}
                    </Bar>
                    <Line
                      dataKey="national"
                      name="ממוצע ארצי"
                      stroke={black}
                      strokeWidth={0}
                      dot={({ cx, cy, index }) =>
                        cx == null || cy == null ? (
                          <g key={index} />
                        ) : (
                          <line
                            key={index}
                            x1={cx - barWidth / 2}
                            x2={cx + barWidth / 2}
                            y1={cy}
                            y2={cy}
                            stroke={black}
                            strokeWidth={1.5}
                          />
                        )
                      }
                      opacity={hovered === 'local' ? 0.3 : 1}
                    />
                  </ComposedChart>
                </ResponsiveContainer>
              </div>
            </div>
            <Legend
              stacked={mobile}
              series={
                partial
                  ? [
                      ...series,
                      {
                        key: 'partial',
                        color: partialGreen,
                        marker: 'square',
                        static: true,
                        label: (
                          <span>
                            נתוני שנת {lastYear} חלקיים וכוללים חיבורים עד{' '}
                            <bdi>{lastDate.split('-').reverse().join('.')}</bdi>
                            .
                          </span>
                        ),
                      },
                    ]
                  : series
              }
              hovered={hovered}
              onHover={setHovered}
            />
          </>
        )}
      </ChartCard>
    </div>
  )
}
