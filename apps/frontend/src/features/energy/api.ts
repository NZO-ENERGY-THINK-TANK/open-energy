import { useQuery } from '@tanstack/react-query'
import { apiFetch } from '@/lib/api'
import { dateRangeSchema, type DateRange } from '@/lib/dateRange'
import { downloadExcel } from '@/lib/downloadExcel'
import { overview, production } from './schemas'

export type Resource = 'overview' | 'production-mix'

function url(resource: Resource, range: DateRange, exporting = false) {
  const params = new URLSearchParams({
    start_date: range.start,
    end_date: range.end,
  })
  return `/api/v1/energy/${resource}${exporting ? '/export' : ''}?${params}`
}

export function useEnergy(resource: Resource, range: DateRange) {
  const query = useQuery({
    queryKey: ['energy', resource, range],
    enabled: dateRangeSchema.safeParse(range).success,
    staleTime: 5 * 60 * 1000,
    refetchInterval: 15 * 60 * 1000,
    refetchOnWindowFocus: false,
    placeholderData: () => undefined,
    queryFn: async ({ signal }) => {
      const response = await apiFetch(url(resource, range), {
        signal,
        headers: { Accept: 'application/json' },
      })
      if (!response.ok)
        throw new Error(`Energy request failed (${response.status}).`)
      const schema = resource === 'overview' ? overview : production
      return schema.parse(await response.json())
    },
  })
  const effectiveRange = query.data
    ? { start: query.data.start_date, end: query.data.end_date }
    : range
  const onExport = () =>
    downloadExcel(
      url(resource, effectiveRange, true),
      `${resource}_${effectiveRange.start}_${effectiveRange.end}.xlsx`,
    )
  return { query, effectiveRange, onExport }
}
