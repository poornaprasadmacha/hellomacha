'use client'

import { useState, useEffect, useRef, useSyncExternalStore } from 'react'
import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { FiSearch, FiMenu, FiX, FiMoon, FiSun, FiChevronDown } from 'react-icons/fi'
import HelloMachaLogo from './HelloMachaLogo'
import ReadingProgressBar from './ReadingProgressBar'

function subscribeToTheme(callback: () => void) {
  const observer = new MutationObserver(callback)
  observer.observe(document.documentElement, {
    attributes: true,
    attributeFilter: ['data-theme'],
  })
  return () => observer.disconnect()
}

function getThemeSnapshot() {
  return document.documentElement.dataset.theme === 'dark'
}

function getServerThemeSnapshot() {
  return false
}

function AppearanceToggle({
  isDarkTheme,
  onToggle,
}: {
  isDarkTheme: boolean
  onToggle: () => void
}) {
  const actionLabel = isDarkTheme ? 'Switch to light mode' : 'Switch to dark mode'

  return (
    <button
      type="button"
      onClick={onToggle}
      aria-label={actionLabel}
      aria-pressed={isDarkTheme}
      className="flex min-h-12 w-full items-center justify-between gap-3 rounded-md px-3 py-2.5 text-base font-medium normal-case tracking-normal text-[var(--ink)] transition hover:bg-[var(--surface-hover)] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--brand-red)] sm:text-sm"
    >
      <span>{actionLabel}</span>
      {isDarkTheme ? <FiSun size={16} aria-hidden="true" /> : <FiMoon size={16} aria-hidden="true" />}
    </button>
  )
}

export default function Header() {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false)
  const [searchOpen, setSearchOpen] = useState(false)
  const appearanceRef = useRef<HTMLDetailsElement>(null)
  const isDarkTheme = useSyncExternalStore(
    subscribeToTheme,
    getThemeSnapshot,
    getServerThemeSnapshot,
  )
  const pathname = usePathname()

  function toggleTheme() {
    const root = document.documentElement
    const nextTheme = root.dataset.theme === 'dark' ? 'light' : 'dark'
    root.classList.add('theme-switching')
    root.dataset.theme = nextTheme
    window.requestAnimationFrame(() => {
      window.requestAnimationFrame(() => {
        root.classList.remove('theme-switching')
      })
    })

    try {
      window.localStorage.setItem('hellomacha-theme', nextTheme)
    } catch (error) {
      console.error('Unable to save the color theme preference.', error)
    }
  }

  // Close mobile menu when pathname changes
  useEffect(() => {
    const timer = window.setTimeout(() => {
      setMobileMenuOpen(false)
      setSearchOpen(false)
      if (appearanceRef.current) appearanceRef.current.open = false
    }, 0)
    return () => window.clearTimeout(timer)
  }, [pathname])

  // Close menus on Escape key press or outside click
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setMobileMenuOpen(false)
        setSearchOpen(false)
        if (appearanceRef.current) appearanceRef.current.open = false
      }
    }
    const handlePointerDown = (e: MouseEvent) => {
      if (appearanceRef.current?.open && !appearanceRef.current.contains(e.target as Node)) {
        appearanceRef.current.open = false
      }
    }
    window.addEventListener('keydown', handleKeyDown)
    document.addEventListener('mousedown', handlePointerDown)
    return () => {
      window.removeEventListener('keydown', handleKeyDown)
      document.removeEventListener('mousedown', handlePointerDown)
    }
  }, [])

  // Prevent background scrolling when mobile menu is open
  useEffect(() => {
    if (mobileMenuOpen) {
      document.body.style.overflow = 'hidden'
    } else {
      document.body.style.overflow = ''
    }
    return () => {
      document.body.style.overflow = ''
    }
  }, [mobileMenuOpen])

  return (
    <header className="fixed top-0 w-full z-50 bg-[var(--surface)] border-b border-[var(--line)]" role="banner">
      <div className="mx-auto flex h-12 md:h-16 max-w-6xl items-center justify-between gap-3 px-4 sm:px-5">
        {/* Brand Logo */}
        <Link href="/" className="flex min-h-12 items-center gap-3 select-none flex-shrink-0">
          <HelloMachaLogo textOnly compact />
        </Link>

        {/* Desktop Navigation - Names Only (No Icons) */}
        <nav className="hidden items-center gap-5 text-xs font-semibold tracking-[0.02em] lg:flex">
          <Link
            href="/#latest"
            className={`transition hover:text-[var(--brand-red)] ${
              pathname === '/' ? 'text-[var(--brand-red)]' : 'text-[var(--ink)]'
            }`}
          >
            Latest
          </Link>
          <Link
            href="/topics/finance"
            className={`transition hover:text-[var(--brand-red)] ${
              pathname?.startsWith('/topics') ? 'text-[var(--brand-red)]' : 'text-[var(--ink)]'
            }`}
          >
            Money
          </Link>
          <Link
            href="/#business"
            className="text-[var(--ink)] transition hover:text-[var(--brand-red)]"
          >
            Business
          </Link>
          <Link
            href="/#tech-reviews"
            className="text-[var(--ink)] transition hover:text-[var(--brand-red)]"
          >
            Tech Reviews
          </Link>
          <Link
            href="/financial-calculators"
            className={`transition hover:text-[var(--brand-red)] ${
              pathname?.startsWith('/financial-calculators') ? 'text-[var(--brand-red)]' : 'text-[var(--ink)]'
            }`}
          >
            Calculators
          </Link>
          <details ref={appearanceRef} className="relative">
            <summary className="flex cursor-pointer list-none items-center gap-1 transition hover:text-[var(--brand-red)]">
              Appearance
              <FiChevronDown size={14} aria-hidden="true" />
            </summary>
            <div className="absolute right-0 top-full z-[60] mt-2 w-52 rounded-lg border border-[var(--line)] bg-[var(--surface)] p-1 normal-case tracking-normal shadow-lg">
              <AppearanceToggle isDarkTheme={isDarkTheme} onToggle={toggleTheme} />
            </div>
          </details>
        </nav>

        {/* Header Actions: Search and Mobile Menu */}
        <div className="relative flex flex-shrink-0 items-center gap-1">
          <button
            type="button"
            onClick={() => setSearchOpen(!searchOpen)}
            aria-expanded={searchOpen}
            aria-label={searchOpen ? 'Close search' : 'Open search'}
            aria-controls="header-search-form"
            className="flex h-12 w-12 items-center justify-center rounded-full text-[var(--ink)] transition hover:bg-[var(--surface-hover)] hover:text-[var(--brand-red)] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--brand-red)]"
          >
            {searchOpen ? <FiX size={20} aria-hidden="true" /> : <FiSearch size={20} aria-hidden="true" />}
          </button>

          {searchOpen && (
            <>
              <div
                className="fixed inset-0 top-12 z-40 bg-black/30 lg:hidden md:top-16"
                onClick={() => setSearchOpen(false)}
                aria-hidden="true"
              />
              <div className="fixed top-12 left-0 right-0 z-50 border-b border-[var(--line)] bg-[var(--surface)] px-4 py-3 shadow-md md:top-16 lg:static lg:border-0 lg:bg-transparent lg:p-0 lg:shadow-none">
                <form
                  action="/"
                  method="get"
                  role="search"
                  id="header-search-form"
                  className="search-pill w-full lg:absolute lg:right-0 lg:top-full lg:z-[60] lg:mt-2 lg:w-80 lg:shadow-lg"
                >
                  <label htmlFor="header-search" className="sr-only">
                    Search articles and guides
                  </label>
                  <input
                    id="header-search"
                    type="search"
                    name="q"
                    placeholder="Search articles and guides..."
                    aria-label="Search articles and guides"
                    autoFocus
                  />
                  <button
                    type="submit"
                    aria-label="Submit search"
                    className="inline-flex h-12 w-12 shrink-0 items-center justify-center text-[var(--muted)] hover:text-[var(--brand-red)]"
                  >
                    <FiSearch size={18} aria-hidden="true" />
                  </button>
                </form>
              </div>
            </>
          )}

          {/* Mobile Menu Toggle Button */}
          <button
            type="button"
            onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
            aria-expanded={mobileMenuOpen}
            aria-label="Toggle navigation menu"
            className="flex h-12 w-12 items-center justify-center text-[var(--ink)] hover:text-[var(--brand-red)] focus:outline-none lg:hidden"
          >
            {mobileMenuOpen ? <FiX size={24} /> : <FiMenu size={24} />}
          </button>
        </div>
      </div>

      {/* Reading Progress Indicator */}
      <ReadingProgressBar />

      {/* Mobile Navigation Dropdown Menu */}
      {mobileMenuOpen && (
        <div className="lg:hidden">
          {/* Overlay backdrop */}
          <div
            className="fixed inset-0 top-12 bg-black/40 z-40 transition-opacity md:top-16"
            onClick={() => setMobileMenuOpen(false)}
            aria-hidden="true"
          />

          {/* Mobile Drawer */}
          <div className="fixed top-12 left-0 right-0 z-50 bg-[var(--surface)] border-b border-[var(--line)] shadow-lg md:top-16">
            <div className="mx-auto max-w-6xl px-4 py-3 flex flex-col gap-3">
              {/* Mobile Search Input - Search ONLY inside mobile menu */}
              <form action="/" method="get" className="search-pill w-full">
                <span className="icon"><FiSearch size={18} /></span>
                <input
                  type="search"
                  name="q"
                  placeholder="Search articles, guides..."
                  aria-label="Search articles"
                />
              </form>

              {/* Mobile Navigation Links - Names Only */}
              <nav className="flex flex-col text-base font-semibold">
                <Link
                  href="/#latest"
                  onClick={() => setMobileMenuOpen(false)}
                  className={`flex min-h-12 items-center py-3 px-3 hover:bg-[var(--surface-hover)] hover:text-[var(--brand-red)] border-b border-[var(--line)] ${
                    pathname === '/' ? 'text-[var(--brand-red)] font-bold bg-[var(--surface-hover)]' : 'text-[var(--ink)]'
                  }`}
                >
                  Latest
                </Link>
                <Link
                  href="/topics/finance"
                  onClick={() => setMobileMenuOpen(false)}
                  className={`flex min-h-12 items-center py-3 px-3 hover:bg-[var(--surface-hover)] hover:text-[var(--brand-red)] border-b border-[var(--line)] ${
                    pathname?.startsWith('/topics') ? 'text-[var(--brand-red)] font-bold bg-[var(--surface-hover)]' : 'text-[var(--ink)]'
                  }`}
                >
                  Money
                </Link>
                <Link
                  href="/#business"
                  onClick={() => setMobileMenuOpen(false)}
                  className="flex min-h-12 items-center py-3 px-3 border-b border-[var(--line)] text-[var(--ink)] hover:bg-[var(--surface-hover)] hover:text-[var(--brand-red)]"
                >
                  Business
                </Link>
                <Link
                  href="/#tech-reviews"
                  onClick={() => setMobileMenuOpen(false)}
                  className="flex min-h-12 items-center py-3 px-3 border-b border-[var(--line)] text-[var(--ink)] hover:bg-[var(--surface-hover)] hover:text-[var(--brand-red)]"
                >
                  Tech Reviews
                </Link>
                <Link
                  href="/financial-calculators"
                  onClick={() => setMobileMenuOpen(false)}
                  className={`flex min-h-12 items-center py-3 px-3 hover:bg-[var(--surface-hover)] hover:text-[var(--brand-red)] ${
                    pathname?.startsWith('/financial-calculators') ? 'text-[var(--brand-red)] font-bold bg-[var(--surface-hover)]' : 'text-[var(--ink)]'
                  }`}
                >
                  Calculators
                </Link>
              </nav>
              <div className="border-t border-[var(--line)] pt-3">
                <AppearanceToggle isDarkTheme={isDarkTheme} onToggle={toggleTheme} />
              </div>
            </div>
          </div>
        </div>
      )}
    </header>
  )
}
