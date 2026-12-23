'use client'

import { useSyncExternalStore } from 'react'

const noop = () => () => {}

export default function ContactEmail({ className = 'text-[var(--brand-red)] underline-offset-2 hover:underline' }: { className?: string }) {
  const isClient = useSyncExternalStore(noop, () => true, () => false)
  const localPart = 'team.hellomacha'
  const domainPart = 'gmail.com'
  const address = `${localPart}@${domainPart}`

  if (!isClient) {
    return (
      <span className={className} aria-label="Editorial team email address">
        {localPart} [at] {domainPart}
      </span>
    )
  }

  return (
    <a href={`mailto:${address}`} className={className}>
      {address}
    </a>
  )
}
