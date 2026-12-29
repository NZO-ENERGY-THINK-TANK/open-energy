import { useState } from 'react'
import {
  CartesianGrid,
  Cell,
  Line,
  LineChart,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts'
import type { Overview, ProductionPoint } from './schemas'
import { breakdown, mixSlices, summary } from './chartData'

const number = new Intl.NumberFormat('he-IL', { maximumFractionDigits: 2 })

export function EnergyMix({
  data,
  detailed,
}: {
  data: Overview
  detailed: boolean
}) {
  const { totals, details } = mixSlices(data)
  const expanded = detailed && details.length > 0
  return (
    <>
      <div dir="ltr" className="relative h-[260px] min-w-0 md:h-[320px]">
        <ResponsiveContainer width="100%" height="100%">
          <PieChart>
            <Pie
              data={totals}
              dataKey="value"
              nameKey="label"
              innerRadius="57%"
              outerRadius={expanded ? '75%' : '94%'}
              isAnimationActive={false}
            >
              {totals.map((item) => (
                <Cell key={item.key} fill={item.color} />
              ))}
            </Pie>
            {expanded && (
              <Pie
                data={details}
                dataKey="value"
                nameKey="label"
                innerRadius="76%"
                outerRadius="96%"
                isAnimationActive={false}
              >
                {details.map((item) => (
                  <Cell key={item.key} fill={item.color} />
                ))}
              </Pie>
            )}
            <Tooltip
              isAnimationActive={false}
              content={({ active, payload }) => {
                const slice = payload?.[0]?.payload
                return active && slice ? (
                  <div
                    dir="rtl"
                    className="rounded-2xl border bg-white p-3 text-sm shadow-xl"
                  >
                    <p>
                      {slice.label} | {number.format(slice.percent)}%
                    </p>
                    <p dir="ltr">{number.format(slice.value)} MWh</p>
                  </div>
                ) : null
              }}
            />
          </PieChart>
        </ResponsiveContainer>
        <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center text-sm text-slate-600">
          <span>סה&quot;כ</span>
          <strong>{Math.round(data.total).toLocaleString('he-IL')}</strong>MWh
        </div>
      </div>
      <ul className="flex flex-wrap justify-center gap-x-4 gap-y-2 text-sm">
        {(expanded ? details : totals).map((item) => (
          <li key={item.key} className="flex items-center gap-2">
            <span
              className="size-2 rounded-full"
              style={{ background: item.color }}
            />
            {item.label}: {number.format(item.percent)}%
          </li>
        ))}
      </ul>
    </>
  )
}

function periodLabel(period: string) {
  if (/^\d{4}-\d\d-\d\dT/.test(period)) return period.slice(11, 16)
  if (/^\d{4}-\d\d(-\d\d)?$/.test(period))
    return period.split('-').reverse().join('/')
  return period
}

export function ProductionMix({
  series,
  detailed,
}: {
  series: ProductionPoint[]
  detailed: boolean
}) {
  const [hidden, setHidden] = useState<string[]>([])
  const lines = detailed
    ? breakdown.filter((item) => series.some((row) => row[item.key] !== 0))
    : summary
  return (
    <>
      <div dir="ltr" className="h-[260px] min-w-0 md:h-[320px]">
        <ResponsiveContainer width="100%" height="100%">
          <LineChart data={series} margin={{ top: 20, right: 12 }}>
            <CartesianGrid vertical={false} strokeDasharray="6 6" />
            <XAxis
              dataKey="period"
              tickFormatter={periodLabel}
              tick={{ fontSize: 11 }}
              minTickGap={12}
            />
            <YAxis
              width={74}
              tick={{ fontSize: 11 }}
              tickFormatter={number.format}
              label={{ value: '[MWh]', position: 'top', fontSize: 12 }}
            />
            <Tooltip
              isAnimationActive={false}
              labelFormatter={(label) => periodLabel(String(label))}
              formatter={(value) => `${number.format(Number(value))} MWh`}
              wrapperStyle={{ direction: 'rtl', fontSize: 12 }}
            />
            {lines.map((item) => (
              <Line
                key={item.key}
                dataKey={item.key}
                name={item.label}
                stroke={item.color}
                hide={hidden.includes(item.key)}
                strokeWidth={2}
                dot={series.length <= 12}
                isAnimationActive={false}
              />
            ))}
          </LineChart>
        </ResponsiveContainer>
      </div>
      <div className="flex flex-wrap justify-center gap-x-4 gap-y-2 text-sm">
        {lines.map(({ key, label, color }) => (
          <button
            key={key}
            type="button"
            aria-pressed={!hidden.includes(key)}
            className="flex items-center gap-2 aria-[pressed=false]:opacity-40"
            onClick={() =>
              setHidden((current) =>
                current.includes(key)
                  ? current.filter((k) => k !== key)
                  : [...current, key],
              )
            }
          >
            <span
              className="size-2 rounded-full"
              style={{ background: color }}
            />
            {label}
          </button>
        ))}
      </div>
    </>
  )
}
