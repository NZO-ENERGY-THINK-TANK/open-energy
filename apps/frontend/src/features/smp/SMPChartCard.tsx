import { useId } from 'react'
import type { ReactNode } from 'react'
import { Info } from 'lucide-react'
import * as Tooltip from '@radix-ui/react-tooltip'
import ChartDataActions from '@/components/data/ChartDataActions'

export default function SMPChartCard({
  title,
  apiHash,
  sourceNotes,
  onExport,
  exportDisabled,
  children,
}: {
  title: string
  apiHash: string
  sourceNotes: ReactNode
  onExport: () => Promise<void>
  exportDisabled?: boolean
  children: ReactNode
}) {
  const headingId = useId()

  return (
    <section
      aria-labelledby={headingId}
      className="min-w-0 rounded-2xl border border-[#E9C863] bg-white p-6 shadow-sm"
    >
      <header className="mb-2 flex items-center justify-between gap-2">
        <div className="flex min-w-0 items-center gap-2">
          <h3
            id={headingId}
            className="text-base leading-none font-extrabold tracking-tight text-[#484C56] md:text-lg"
          >
            {title}
          </h3>
          <Tooltip.Provider delayDuration={0}>
            <Tooltip.Root>
              <Tooltip.Trigger asChild>
                <button
                  type="button"
                  aria-label={`מקור והערות: ${title}`}
                  className="shrink-0 cursor-help text-[#A1A1A1]/50"
                >
                  <Info size={21} />
                </button>
              </Tooltip.Trigger>
              <Tooltip.Portal>
                <Tooltip.Content
                  side="bottom"
                  dir="rtl"
                  sideOffset={8}
                  className="z-50 max-w-80 space-y-3 rounded-xl bg-white p-4 text-sm text-[#484C56] shadow-lg"
                >
                  {sourceNotes}
                </Tooltip.Content>
              </Tooltip.Portal>
            </Tooltip.Root>
          </Tooltip.Provider>
        </div>
        <ChartDataActions
          title={title}
          apiHash={apiHash}
          onExport={onExport}
          exportDisabled={exportDisabled}
        />
      </header>
      {children}
    </section>
  )
}
