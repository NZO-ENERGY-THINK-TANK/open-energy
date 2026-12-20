import type { Overview } from './schemas'

export const summary = [
  { key: 'non_renewables', label: 'אנרגיה פוסילית', color: '#957669' },
  { key: 'renewables', label: 'אנרגיה מתחדשת', color: '#98C74E' },
  { key: 'other', label: 'אחר', color: '#648AA3' },
] as const

export const breakdown = [
  { key: 'coal', label: 'פחם', color: '#6B707C' },
  { key: 'natural_gas', label: 'גז טבעי', color: '#957669' },
  { key: 'diesel', label: 'סולר', color: '#1C1A17' },
  { key: 'fuel_oil', label: 'מזוט', color: '#4A4F58' },
  { key: 'photovoltaic', label: 'פוטו וולטאי', color: '#C4C95C' },
  { key: 'biogas', label: 'ביו גז', color: '#8A9A2C' },
  { key: 'wind', label: 'רוח', color: '#98C74E' },
  { key: 'pv_storage', label: 'פוטו וולטאי משולב אגירה', color: '#F4D150' },
  { key: 'thermo', label: 'תרמו סולרי', color: '#60A261' },
  { key: 'other_source', label: 'אחר', color: '#8BBFE1' },
  { key: 'pumped_storage', label: 'אגירה שאובה', color: '#2F73A0' },
] as const

export function mixSlices({ level1, level2, total }: Overview) {
  function slices<K extends string>(
    items: readonly { key: K; label: string; color: string }[],
    values: Record<K, number>,
  ) {
    return items
      .filter(({ key }) => values[key] > 0)
      .map((item) => {
        const value = values[item.key]
        return { ...item, value, percent: (value / total) * 100 }
      })
  }
  return { totals: slices(summary, level1), details: slices(breakdown, level2) }
}
