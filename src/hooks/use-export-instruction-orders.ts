import * as React from 'react'
import { toast } from 'sonner'

interface ExportExcelParams {
  url: string
  count: number
}

const getFilenameFromDisposition = (
  disposition: string | null,
  fallback: string,
) => {
  if (!disposition) return fallback
  const match = /filename\*?=(?:UTF-8''([^;]+)|"([^"]+)"|([^;]+))/i.exec(
    disposition,
  )
  if (!match) return fallback
  return decodeURIComponent((match[1] || match[2] || match[3]).trim())
}

const saveBlob = (blob: Blob, filename: string) => {
  const objectUrl = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = objectUrl
  a.download = filename
  document.body.appendChild(a)
  a.click()
  a.remove()
  URL.revokeObjectURL(objectUrl)
}

/** Fetch file dari route export, simpan ke komputer user, return nama file. */
const downloadExcel = async (url: string): Promise<string> => {
  const res = await fetch(url)
  if (!res.ok) {
    const serverMessage = res.headers
      .get('Content-Type')
      ?.includes('text/plain')
      ? (await res.text()).trim()
      : ''
    throw new Error(serverMessage || `Server error (${res.status})`)
  }

  const blob = await res.blob()
  const filename = getFilenameFromDisposition(
    res.headers.get('Content-Disposition'),
    `instruction-orders-${Date.now()}.xlsx`,
  )
  saveBlob(blob, filename)
  return filename
}

export const useExportInstructionOrders = () => {
  const [isExporting, setIsExporting] = React.useState(false)

  const exportExcel = React.useCallback(
    ({ url, count }: ExportExcelParams) => {
      if (isExporting || count === 0) return
      setIsExporting(true)

      const promise = downloadExcel(url).finally(() => setIsExporting(false))

      toast.promise(promise, {
        loading: 'Mengekspor data...',
        success: (filename) => ({
          message: `${count} instruksi order berhasil diexport`,
          description: filename,
        }),
        error: (err) => ({
          message: 'Gagal mengekspor data.',
          description: err instanceof Error ? err.message : undefined,
        }),
      })
    },
    [isExporting],
  )

  return { exportExcel, isExporting }
}
