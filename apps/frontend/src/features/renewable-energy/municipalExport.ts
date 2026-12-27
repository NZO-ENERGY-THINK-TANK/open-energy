export const municipalApiHash = 'municipalities'

type Cell = string | number | null

function csvLine(cells: Cell[]) {
  return cells
    .map((value) =>
      typeof value === 'string' ? `"${value.replaceAll('"', '""')}"` : value,
    )
    .join(',')
}

export async function exportMunicipalRows(
  filename: string,
  rows: Record<string, Cell>[],
) {
  if (!rows.length) throw new Error('No rows to export')
  const lines = [
    csvLine(Object.keys(rows[0])),
    ...rows.map((row) => csvLine(Object.values(row))),
  ]
  const blob = new Blob(['\uFEFF', lines.join('\r\n')], {
    type: 'text/csv;charset=utf-8',
  })
  const link = document.createElement('a')
  link.download = `${filename}.csv`
  link.href = URL.createObjectURL(blob)
  link.click()
  setTimeout(() => URL.revokeObjectURL(link.href), 1000)
}
