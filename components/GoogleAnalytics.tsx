'use client'

import { useEffect, useRef } from 'react'
import { usePathname, useSearchParams } from 'next/navigation'
import Script from 'next/script'

const COOKIE_KEY = 'hellomacha-cookie-consent'
const CONSENT_EVENT = 'hellomacha:cookie-consent'
const GA_ID = 'G-33PLLZZW52'

declare global {
  interface Window {
    dataLayer?: unknown[]
    gtag?: (...args: unknown[]) => void
  }
}

export default function GoogleAnalytics() {
  const pathname = usePathname()
  const searchParams = useSearchParams()
  const search = searchParams?.toString()
  const currentUrl = search ? `${pathname}?${search}` : pathname
  const previousUrl = useRef<string | null>(null)

  useEffect(() => {
    const syncConsent = () => {
      try {
        const consent = window.localStorage.getItem(COOKIE_KEY)
        if (consent === 'accepted' && window.gtag) {
          window.gtag('consent', 'update', {
            analytics_storage: 'granted',
            ad_storage: 'granted',
            ad_user_data: 'granted',
            ad_personalization: 'granted',
          })
        } else if (consent === 'rejected' && window.gtag) {
          window.gtag('consent', 'update', {
            analytics_storage: 'denied',
            ad_storage: 'denied',
            ad_user_data: 'denied',
            ad_personalization: 'denied',
          })
        }
      } catch {
        // Keep default denied consent when storage is unavailable.
      }
    }

    window.addEventListener(CONSENT_EVENT, syncConsent)
    syncConsent()
    return () => window.removeEventListener(CONSENT_EVENT, syncConsent)
  }, [])

  useEffect(() => {
    const previous = previousUrl.current
    previousUrl.current = currentUrl

    if (previous === null || previous === currentUrl || !window.gtag) {
      return
    }

    window.gtag('event', 'page_view', {
      page_path: currentUrl,
      page_location: `${window.location.origin}${currentUrl}`,
      page_title: document.title,
    })
  }, [currentUrl])

  return (
    <>
      <Script id="gtag-init" strategy="afterInteractive">
        {`
          window.dataLayer = window.dataLayer || [];
          function gtag(){dataLayer.push(arguments);}
          window.gtag = gtag;
          gtag('consent', 'default', {
            analytics_storage: 'denied',
            ad_storage: 'denied',
            ad_user_data: 'denied',
            ad_personalization: 'denied',
            wait_for_update: 500
          });
          try {
            if (window.localStorage.getItem('${COOKIE_KEY}') === 'accepted') {
              gtag('consent', 'update', {
                analytics_storage: 'granted',
                ad_storage: 'granted',
                ad_user_data: 'granted',
                ad_personalization: 'granted'
              });
            }
          } catch {}
          gtag('js', new Date());
          gtag('config', '${GA_ID}', { anonymize_ip: true });
        `}
      </Script>
      <Script
        id="gtag-script"
        strategy="afterInteractive"
        src={`https://www.googletagmanager.com/gtag/js?id=${GA_ID}`}
      />
    </>
  )
}
