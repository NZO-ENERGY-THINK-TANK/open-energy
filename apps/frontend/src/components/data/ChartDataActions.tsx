import { useRef, useState } from 'react'
import { Link } from '@tanstack/react-router'
import { Download, Loader2 } from 'lucide-react'
import apiIcon from '@/assets/icons/api.svg'
import { Button } from '@/components/ui/button'
import { cn } from '@/lib/utils'

const MOBILE_BUTTON_SIZE = 'max-md:size-7'

export default function ChartDataActions({
  title,
  apiHash,
  onExport,
  exportDisabled,
  exportFormat = 'Excel',
  downloadFirst = false,
  className,
}: {
  title: string
  apiHash: string
  onExport: () => Promise<void>
  exportDisabled?: boolean
  exportFormat?: 'Excel' | 'CSV'
  downloadFirst?: boolean
  className?: string
}) {
  const exportLock = useRef(false)
  const [status, setStatus] = useState<'idle' | 'exporting' | 'error'>('idle')
  const exporting = status === 'exporting'

  async function download() {
    if (exportDisabled || exportLock.current) return
    exportLock.current = true
    setStatus('exporting')
    try {
      await onExport()
      setStatus('idle')
    } catch {
      setStatus('error')
    } finally {
      exportLock.current = false
    }
  }

  const apiLink = (
    <Button
      asChild
      variant="ghost"
      size="icon"
      className={cn(
        'border border-[#6b7a69] opacity-60 max-md:[&_img]:size-5',
        MOBILE_BUTTON_SIZE,
      )}
    >
      <Link to="/api-docs" hash={apiHash} aria-label={`תיעוד API: ${title}`}>
        <img src={apiIcon} width={32} height={32} alt="" />
      </Link>
    </Button>
  )
  const downloadButton = (
    <Button
      type="button"
      variant="ghost"
      size="icon"
      className={cn(
        'border border-[#6b7a69] opacity-60 max-md:[&_svg]:size-4',
        MOBILE_BUTTON_SIZE,
      )}
      disabled={exportDisabled || exporting}
      onClick={() => void download()}
      aria-label={
        exporting ? 'מוריד נתונים' : `הורדת ${exportFormat}: ${title}`
      }
    >
      {exporting ? (
        <Loader2
          size={20}
          className="motion-safe:animate-spin"
          aria-hidden="true"
        />
      ) : (
        <Download size={20} aria-hidden="true" />
      )}
    </Button>
  )

  return (
    <div
      className={cn('flex shrink-0 flex-wrap items-center gap-2', className)}
    >
      {downloadFirst ? downloadButton : apiLink}
      {downloadFirst ? apiLink : downloadButton}
      {status === 'error' && (
        <p
          role="alert"
          className="max-w-40 basis-full text-sm text-destructive"
        >
          הורדת הנתונים נכשלה. אפשר לנסות שוב באמצעות כפתור ההורדה.
        </p>
      )}
    </div>
  )
}
