'use client'

import { useState, useEffect, useSyncExternalStore } from 'react'
import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { FiSearch, FiMenu, FiX, FiMoon, FiSun } from 'react-icons/fi'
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

export default function Header() {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false)
  const isDarkTheme = useSyncExternalStore(
    subscribeToTheme,
    getThemeSnapshot,
    getServerThemeSnapshot,
  )
  const pathname = usePathname()

  function toggleTheme() {
    const nextTheme = document.documentElement.dataset.theme === 'dark' ? 'light' : 'dark'
    document.documentElement.dataset.theme = nextTheme

    try {
      window.localStorage.setItem('hellomacha-theme', nextTheme)
    } catch (error) {
      console.error('Unable to save the color theme preference.', error)
    }
  }

  // Close mobile menu when pathname changes
  useEffect(() => {
    const timer = window.setTimeout(() => setMobileMenuOpen(false), 0)
    return () => window.clearTimeout(timer)
  }, [pathname])

  // Close mobile menu on Escape key press
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setMobileMenuOpen(false)
      }
    }
    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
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
        <Link href="/" className="flex items-center gap-3 select-none flex-shrink-0">
          <HelloMachaLogo textOnly compact />
        </Link>

        {/* Desktop Navigation - Names Only (No Icons) */}
        <nav className="hidden items-center gap-6 text-sm font-semibold md:flex">
          <Link
            href="/"
            className={`transition hover:text-[var(--brand-red)] ${
              pathname === '/' ? 'text-[var(--brand-red)]' : 'text-[var(--ink)]'
            }`}
          >
            Home
          </Link>
          <Link
            href="/learn"
            className={`transition hover:text-[var(--brand-red)] ${
              pathname?.startsWith('/learn') ? 'text-[var(--brand-red)]' : 'text-[var(--ink)]'
            }`}
          >
            Learn
          </Link>
          <Link
            href="/about"
            className={`transition hover:text-[var(--brand-red)] ${
              pathname === '/about' ? 'text-[var(--brand-red)]' : 'text-[var(--ink)]'
            }`}
          >
            About
          </Link>
        </nav>

        {/* Desktop Search Form ONLY */}
        <form action="/" method="get" className="header-desktop-search search-pill w-[180px] sm:w-[220px] lg:w-[280px]">
          <span className="icon"><FiSearch size={18} /></span>
          <input
            type="search"
            name="q"
            placeholder="Search..."
            aria-label="Search"
          />
        </form>

        <button
          type="button"
          onClick={toggleTheme}
          aria-label={isDarkTheme ? 'Switch to light mode' : 'Switch to dark mode'}
          aria-pressed={isDarkTheme}
          className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full border border-[var(--line)] text-[var(--ink)] transition hover:bg-[var(--surface-hover)] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--brand-red)]"
        >
          {isDarkTheme ? <FiSun size={18} aria-hidden="true" /> : <FiMoon size={18} aria-hidden="true" />}
        </button>

        {/* Mobile Menu Toggle Button */}
        <button
          type="button"
          onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
          aria-expanded={mobileMenuOpen}
          aria-label="Toggle navigation menu"
          className="flex h-12 w-12 items-center justify-center text-[var(--ink)] hover:text-[var(--brand-red)] focus:outline-none md:hidden"
        >
          {mobileMenuOpen ? <FiX size={24} /> : <FiMenu size={24} />}
        </button>
      </div>

      {/* Reading Progress Indicator */}
      <ReadingProgressBar />

      {/* Mobile Navigation Dropdown Menu */}
      {mobileMenuOpen && (
        <div className="md:hidden">
          {/* Overlay backdrop */}
          <div
            className="fixed inset-0 top-12 bg-black/40 z-40 transition-opacity"
            onClick={() => setMobileMenuOpen(false)}
            aria-hidden="true"
          />

          {/* Mobile Drawer */}
          <div className="fixed top-12 left-0 right-0 z-50 bg-[var(--surface)] border-b border-[var(--line)] shadow-lg">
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
                  href="/"
                  onClick={() => setMobileMenuOpen(false)}
                  className={`py-2.5 px-3 transition hover:bg-[var(--surface-hover)] hover:text-[var(--brand-red)] border-b border-[var(--line)] ${
                    pathname === '/' ? 'text-[var(--brand-red)] font-bold bg-[var(--surface-hover)]' : 'text-[var(--ink)]'
                  }`}
                >
                  Home
                </Link>
                <Link
                  href="/learn"
                  onClick={() => setMobileMenuOpen(false)}
                  className={`py-2.5 px-3 transition hover:bg-[var(--surface-hover)] hover:text-[var(--brand-red)] border-b border-[var(--line)] ${
                    pathname?.startsWith('/learn') ? 'text-[var(--brand-red)] font-bold bg-[var(--surface-hover)]' : 'text-[var(--ink)]'
                  }`}
                >
                  Learn
                </Link>
                <Link
                  href="/about"
                  onClick={() => setMobileMenuOpen(false)}
                  className={`py-2.5 px-3 transition hover:bg-[var(--surface-hover)] hover:text-[var(--brand-red)] ${
                    pathname === '/about' ? 'text-[var(--brand-red)] font-bold bg-[var(--surface-hover)]' : 'text-[var(--ink)]'
                  }`}
                >
                  About
                </Link>
              </nav>
            </div>
          </div>
        </div>
      )}
    </header>
  )
}
