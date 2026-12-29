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

const options = [
  { value: 'count', label: 'מספר מתקנים' },
  { value: 'mw', label: 'הספק מותקן' },
]
const green = '#60A261'
const partialGreen = '#90BF91'
const grey = '#707585'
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
  const toggle = (
    <ModeSwitch
      value={mode}
      options={labels}
      onChange={setMode}
      fullWidth={mobile}
    />
  )
  const series = [
    {
      key: 'local',
      label: mobile
        ? count
          ? 'כמות ההתקנות שבוצעו באותה שנה'
          : 'הספק שהותקן באותה שנה (MW)'
        : municipality.name,
      color: green,
    },
    {
      key: 'national',
      label: 'ממוצע ארצי',
      color: grey,
      marker: mobile ? ('line' as const) : undefined,
      explanation: averageExplanation,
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

  return (
    <div dir="rtl" className="min-w-0">
      <ChartCard
        title={`חיבורים חדשים לרשת לפי שנה – ${municipality.name}`}
        exportFormat="CSV"
        apiHash={municipalApiHash}
        notes={
          <p>הנתונים מציגים חיבורים חדשים בכל שנה. {averageExplanation}</p>
        }
        actionsOnly={mobile}
        filters={toggle}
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
            {mobile && (
              <>
                {toggle}
                <p className="mt-3 mb-6 text-xs leading-relaxed text-[#484C56]">
                  {count
                    ? 'מספר המתקנים החדשים שחוברו לרשת'
                    : 'ההספק של המתקנים החדשים שחוברו לרשת'}{' '}
                  ב{municipality.name}, לפי שנה.
                </p>
              </>
            )}
            <div
              dir={mobile ? 'ltr' : 'rtl'}
              className="overflow-x-auto max-md:-mr-4"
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
                      tickLine={!mobile}
                      tick={mobile ? false : { fontSize: 12 }}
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
                      contentStyle={{ direction: 'rtl', textAlign: 'right' }}
                      formatter={(value) =>
                        `${format.format(Number(value))} ${count ? 'מתקנים' : 'MW'}`
                      }
                    />
                    <Bar
                      dataKey="local"
                      name={municipality.name}
                      fill={green}
                      maxBarSize={mobile ? 10 : 36}
                      radius={mobile ? [3, 3, 0, 0] : 0}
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
                      stroke={grey}
                      strokeWidth={0}
                      dot={
                        mobile
                          ? ({ cx, cy, index }) =>
                              cx == null || cy == null ? (
                                <g key={index} />
                              ) : (
                                <line
                                  key={index}
                                  x1={cx - 5}
                                  x2={cx + 5}
                                  y1={cy}
                                  y2={cy}
                                  stroke={grey}
                                  strokeWidth={1.5}
                                />
                              )
                          : {
                              r: 5,
                              fill: grey,
                              stroke: 'white',
                              strokeWidth: 1,
                            }
                      }

                      opacity={hovered === 'local' ? 0.3 : 1}
                    />
                  </ComposedChart>
                </ResponsiveContainer>
              </div>
            </div>
            <Legend
              stacked={mobile}
              series={series}
              hovered={hovered}
              onHover={setHovered}
            />
            {partial && (
              <p className="mt-3 text-xs text-slate-600 md:text-sm">
                נתוני שנת {lastYear} (בירוק בהיר) חלקיים וכוללים חיבורים עד{' '}
                <bdi>{lastDate.split('-').reverse().join('.')}</bdi>.
              </p>
            )}
          </>
        )}
      </ChartCard>
    </div>
  )
}
