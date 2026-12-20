import { downloadExcel } from '@/lib/downloadExcel'
import { useQuery } from '@tanstack/react-query'
import { apiFetch } from '@/lib/api'
import type { DateRange } from '@/lib/dateRange'
import type { ProductionVsMarginalPriceResponse, SMPResponse } from './types'

const API_BASE = '/api/v1/energy'
const STALE_TIME = 5 * 60 * 1000
const REFETCH_INTERVAL = 15 * 60 * 1000
type Resource = 'smp' | 'smp-production-vs-marginal-price'

function resourceUrl(
  resource: Resource,
  range: DateRange,
  exporting = false,
): string {
  const params = new URLSearchParams({
    start_date: range.start,
    end_date: range.end,
  })
  return `${API_BASE}/${resource}/${exporting ? 'export' : ''}?${params}`
}

async function requireSuccess(response: Response): Promise<Response> {
  if (response.ok) return response

  let detail = ''
  try {
    const body: unknown = await response.json()
    if (body && typeof body === 'object') {
      const message =
        'detail' in body
          ? body.detail
          : 'error' in body
            ? body.error
            : undefined
      if (typeof message === 'string') detail = message
    }
  } catch {
    // Proxy errors may be HTML; don't expose a page as an error message.
  }
  throw new Error(
    `SMP request failed (${response.status})${detail ? `: ${detail}` : '.'}`,
  )
}

async function fetchJson<T>(url: string, signal: AbortSignal): Promise<T> {
  const response = await requireSuccess(
    await apiFetch(url, {
      signal,
      headers: { Accept: 'application/json' },
    }),
  )
  return response.json() as Promise<T>
}

export function useSMP(range: DateRange) {
  return useQuery<SMPResponse>({
    queryKey: ['smp', range.start, range.end],
    queryFn: ({ signal }) => fetchJson(resourceUrl('smp', range), signal),
    staleTime: STALE_TIME,
    refetchInterval: REFETCH_INTERVAL,
    // Override any global keepPreviousData default when the range changes.
    placeholderData: () => undefined,
  })
}

export function useProductionVsMarginalPrice(range: DateRange) {
  return useQuery<ProductionVsMarginalPriceResponse>({
    queryKey: ['smp-production-vs-marginal-price', range.start, range.end],
    queryFn: ({ signal }) =>
      fetchJson(resourceUrl('smp-production-vs-marginal-price', range), signal),
    staleTime: STALE_TIME,
    refetchInterval: REFETCH_INTERVAL,
    placeholderData: () => undefined,
  })
}

export function exportSMP(range: DateRange): Promise<void> {
  return downloadExcel(resourceUrl('smp', range, true), 'smp-data.xlsx')
}

export function exportProductionVsMarginalPrice(
  range: DateRange,
): Promise<void> {
  return downloadExcel(
    resourceUrl('smp-production-vs-marginal-price', range, true),
    'smp-production-vs-marginal-price-data.xlsx',
  )
}
