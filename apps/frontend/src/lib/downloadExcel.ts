import { apiFetch } from './api'

const EXCEL_TYPE =
  'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'

function exportFilename(disposition: string | null, fallback: string): string {
  let filename: string | undefined
  if (disposition) {
    const encoded = disposition.match(
      /(?:^|;)\s*filename\*\s*=\s*(?:"([^"]*)"|([^;]*))/i,
    )
    const extended = (encoded?.[1] ?? encoded?.[2])
      ?.trim()
      .match(/^UTF-8'[^']*'(.*)$/i)
    if (extended) {
      try {
        filename = decodeURIComponent(extended[1])
      } catch {
        // Malformed UTF-8 can still have a valid ordinary filename fallback.
      }
    }
    if (!filename) {
      const plain = disposition.match(
        /(?:^|;)\s*filename\s*=\s*(?:"((?:\\.|[^"\\])*)"|([^;]*))/i,
      )
      filename = plain?.[1]?.replace(/\\(.)/g, '$1') ?? plain?.[2]?.trim()
    }
  }

  const basename = filename?.split(/[\\/]/).pop() ?? ''
  const safe = Array.from(basename)
    .filter((character) => {
      const code = character.charCodeAt(0)
      return (
        code >= 32 &&
        !(code >= 127 && code <= 159) &&
        !(code >= 0x202a && code <= 0x202e) &&
        !(code >= 0x2066 && code <= 0x2069)
      )
    })
    .join('')
    .replace(/[<>:"|?*]/g, '')
    .replace(/^[.\s]+|[.\s]+$/g, '')
  return safe && safe.length <= 200 && /\.xlsx$/i.test(safe) ? safe : fallback
}

export async function downloadExcel(url: string, fallback: string) {
  const response = await apiFetch(url, {
    signal: AbortSignal.timeout(120_000),
    headers: { Accept: EXCEL_TYPE },
  })
  if (!response.ok) throw new Error('Excel download failed: ' + response.status)
  const contentType = response.headers.get('Content-Type')?.toLowerCase() ?? ''
  if (
    contentType.includes('json') ||
    contentType.includes('text/') ||
    contentType.includes('xml')
  ) {
    // The XLSX MIME type contains "xmlformats", but is not an XML response.
    if (contentType.split(';')[0].trim() !== EXCEL_TYPE) {
      throw new Error(
        'Expected an Excel workbook but the server returned a different content type.',
      )
    }
  }
  const blob = await response.blob()
  if (blob.size === 0)
    throw new Error('The server returned an empty Excel workbook.')

  // XLSX is a ZIP archive. Reject JSON/HTML errors even if incorrectly labelled.
  const signature = new Uint8Array(await blob.slice(0, 4).arrayBuffer())
  if (
    signature[0] !== 0x50 ||
    signature[1] !== 0x4b ||
    signature[2] !== 0x03 ||
    signature[3] !== 0x04
  ) {
    throw new Error('The server did not return an Excel workbook.')
  }
  const filename = exportFilename(
    response.headers.get('Content-Disposition'),
    fallback,
  )
  const objectUrl = URL.createObjectURL(blob)
  const link = document.createElement('a')
  try {
    link.href = objectUrl
    link.download = filename
    document.body.appendChild(link)
    link.click()
  } finally {
    link.remove()
    // Allow the browser to start the download before releasing its URL.
    window.setTimeout(() => URL.revokeObjectURL(objectUrl), 1000)
  }
}
