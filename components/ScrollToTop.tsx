'use client'

import { useEffect, useState } from 'react'

export default function ScrollToTop() {
  const [visible, setVisible] = useState(false)

  useEffect(() => {
    const onScroll = () => {
      setVisible(window.scrollY > 650)
    }

    onScroll()
    window.addEventListener('scroll', onScroll, { passive: true })

    return () => window.removeEventListener('scroll', onScroll)
  }, [])

  if (!visible) return null

  return (
    <button
      type="button"
      aria-label="Scroll to top"
      onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
      className="fixed bottom-4 right-3 z-40 flex h-10 w-10 items-center justify-center rounded-full border border-[var(--line)] bg-[var(--surface)]/95 text-base font-bold text-[var(--ink)] shadow-md backdrop-blur transition duration-150 hover:border-[var(--brand-red)] hover:text-[var(--brand-red)] focus:outline-none focus:ring-2 focus:ring-[var(--brand-red)]/40 sm:bottom-6 sm:right-6 sm:h-11 sm:w-11"
    >
      ↑
    </button>
  )
}
