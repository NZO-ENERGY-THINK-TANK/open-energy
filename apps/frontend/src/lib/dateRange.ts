import {
  endOfMonth,
  endOfYear,
  format,
  startOfMonth,
  startOfYear,
  subDays,
  subMonths,
  subYears,
} from 'date-fns'
import { z } from 'zod'

export const dateRangeSchema = z
  .object({ start: z.iso.date(), end: z.iso.date() })
  .refine((range) => range.start <= range.end, {
    message: 'תאריך ההתחלה חייב להיות לפני תאריך הסיום.',
  })

export type DateRange = z.infer<typeof dateRangeSchema>

export const datePresets = [
  { id: 'today', label: 'היום' },
  { id: 'last7Days', label: '7 ימים אחרונים' },
  { id: 'thisMonth', label: 'חודש זה' },
  { id: 'thisYear', label: 'שנה זו' },
  { id: 'last12Months', label: '12 חודשים אחרונים' },
  { id: 'last10Years', label: 'עשור זה' },
] as const

export function presetRange(
  preset: (typeof datePresets)[number]['id'],
): DateRange {
  const today = new Date()
  let start = today
  let end = today
  switch (preset) {
    case 'last7Days':
      start = subDays(today, 6)
      break
    case 'thisMonth':
      start = startOfMonth(today)
      end = endOfMonth(today)
      break
    case 'thisYear':
      start = startOfYear(today)
      end = endOfYear(today)
      break
    case 'last12Months':
      start = startOfMonth(subMonths(today, 11))
      end = endOfMonth(today)
      break
    case 'last10Years':
      start = startOfYear(subYears(today, 9))
      end = endOfYear(today)
      break
  }
  return { start: format(start, 'yyyy-MM-dd'), end: format(end, 'yyyy-MM-dd') }
}
