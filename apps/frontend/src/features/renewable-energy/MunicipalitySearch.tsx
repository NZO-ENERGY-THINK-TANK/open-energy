import { useId, useState } from 'react'
import { Select } from 'antd'
import { Search } from 'lucide-react'
import { municipalityNamesById } from './municipalities'
import localities from './municipalLocalities.json'

// Refresh from municipal_connections.csv: group locality by the council_city authority ID.
const localitiesById: Record<string, string[]> = localities
const normalize = (name: string) =>
  name.replace(/[\s־–"׳״'-]/g, '').replaceAll('יי', 'י')

const options = Object.entries(municipalityNamesById)
  .flatMap(([id, label]) =>
    label
      ? [
          {
            value: Number(id),
            label,
            name: normalize(label),
            towns: (localitiesById[id] ?? []).map(normalize),
          },
        ]
      : [],
  )
  .sort((a, b) => a.label.localeCompare(b.label, 'he'))

export default function MunicipalitySearch({
  id,
  onSelect,
}: {
  id: number
  onSelect: (id: number) => void
}) {
  const inputId = useId()
  const [query, setQuery] = useState('')
  const term = normalize(query)
  const matches = term
    ? [
        ...options.filter(({ name }) => name.includes(term)),
        ...options.filter(
          ({ name, towns }) =>
            !name.includes(term) && towns.some((town) => town.includes(term)),
        ),
      ]
    : options

  return (
    <div dir="rtl" className="flex flex-wrap items-center gap-x-3 gap-y-1.5">
      <label htmlFor={inputId} className="text-sm font-bold text-gray-600">
        שם היישוב/רשות מקומית
      </label>
      <Select<number, (typeof options)[number]>
        id={inputId}
        className="[&_input]:text-[16px]!"
        direction="rtl"
        value={municipalityNamesById[id] ? id : undefined}
        placeholder="חיפוש יישוב"
        options={matches}
        showSearch={{
          searchValue: query,
          onSearch: setQuery,
          filterOption: false,
        }}
        onChange={onSelect}
        onBlur={() => setQuery('')}
        onOpenChange={(open) => {
          if (!open) setQuery('')
        }}
        notFoundContent={<span role="status">לא נמצאו תוצאות</span>}
        suffixIcon={
          <Search
            aria-hidden="true"
            size={17}
            className="pointer-events-none text-gray-500"
          />
        }
        style={{
          width: 215,
          maxWidth: '100%',
          height: 36,
          borderRadius: 18,
          border: '1px solid #d1d5db',
          backgroundColor: 'white',
        }}
      />
    </div>
  )
}
