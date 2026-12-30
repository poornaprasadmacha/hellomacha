'use client'

import { useEffect, useState } from 'react'

const COOKIE_KEY = 'hellomacha-cookie-consent'

export default function CookieConsent() {
  const [isVisible, setIsVisible] = useState(true)

  useEffect(() => {
    const timer = window.setTimeout(() => {
      try {
        const consent = window.localStorage.getItem(COOKIE_KEY)
        if (consent === 'accepted' || consent === 'rejected') {
          setIsVisible(false)
        }
      } catch {
        // Keep banner visible if storage is inaccessible.
      }
    }, 0)
    return () => window.clearTimeout(timer)
  }, [])

  const saveConsent = (value: 'accepted' | 'rejected') => {
    try {
      window.localStorage.setItem(COOKIE_KEY, value)
    } catch {
      // Ignore storage errors and still dismiss the banner for the session.
    }
    document.documentElement.dataset.cookieConsent = value
    window.dispatchEvent(new CustomEvent('hellomacha:cookie-consent', { detail: value }))
    setIsVisible(false)
  }

  if (!isVisible) return null

  return (
    <div
      id="cookie-consent-banner"
      role="dialog"
      aria-label="Cookie consent"
      className="fixed inset-x-0 bottom-0 z-[60] border-t border-[var(--line)] bg-[var(--surface)] p-4 shadow-[0_-8px_24px_rgba(0,0,0,0.08)]"
    >
      <div className="mx-auto flex max-w-6xl flex-col gap-4 md:flex-row md:items-center md:justify-between">
        <div className="max-w-2xl text-base text-[var(--ink)] sm:text-sm">
          <p className="font-semibold">Cookie preferences</p>
          <p className="mt-1 text-[var(--muted)]">
            We use cookies to improve site experience, measure traffic, and support advertising. You can accept or reject non-essential cookies.
          </p>
        </div>

        <div className="flex flex-wrap gap-3">
          <button
            type="button"
            onClick={() => saveConsent('rejected')}
            className="min-h-12 min-w-[48px] rounded-lg border border-[var(--line)] bg-[var(--page)] px-5 py-2.5 text-base font-medium text-[var(--ink)] transition hover:bg-[var(--surface-hover)] sm:text-sm"
          >
            Reject
          </button>
          <button
            type="button"
            onClick={() => saveConsent('accepted')}
            className="min-h-12 min-w-[48px] rounded-lg bg-[var(--brand-red)] px-5 py-2.5 text-base font-semibold text-white transition hover:bg-[var(--brand-red-dark)] sm:text-sm"
          >
            Accept
          </button>
        </div>
      </div>
    </div>
  )
}
