import { cn } from 'cn'
import type { ReactNode } from 'react'

export default function SectionHeading({
  as: Heading,
  className,
  children,
}: {
  as: 'h2' | 'h4'
  className?: string
  children: ReactNode
}) {
  return (
    <Heading className={cn('text-2xl font-bold text-[#276E4E]', className)}>
      {children}
    </Heading>
  )
}
