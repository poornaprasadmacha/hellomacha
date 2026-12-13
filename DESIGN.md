---
name: HelloMacha
description: "Classic Editorial Finance — print-grade serif authority paired with precise IBM Plex Sans tabular controls."
colors:
  terracotta-primary: "#a52e28"
  terracotta-deep: "#84251f"
  terracotta-dark-mode: "#f08b7f"
  paper: "#ffffff"
  surface-subtle: "#f1f4f1"
  ink: "#1a1a1a"
  muted: "#595959"
  hairline: "#e5e5e5"
  olive-deep: "#53644b"
  dark-page: "#111614"
  dark-surface: "#1a211d"
  dark-ink: "#e8eee9"
typography:
  display:
    fontFamily: "Source Serif 4, Georgia, serif"
    fontSize: "clamp(2rem, 3.2vw, 3.35rem)"
    fontWeight: 700
    lineHeight: 1.15
    letterSpacing: "-0.025em"
  heading:
    fontFamily: "Source Serif 4, Georgia, serif"
    fontSize: "clamp(1.55rem, 2.2vw, 2.25rem)"
    fontWeight: 700
    lineHeight: 1.22
    letterSpacing: "-0.02em"
  body:
    fontFamily: "IBM Plex Sans, Segoe UI, sans-serif"
    fontSize: "16px"
    fontWeight: 400
    lineHeight: 1.65
    letterSpacing: "0em"
  article:
    fontFamily: "Source Serif 4, Georgia, serif"
    fontSize: "clamp(1.125rem, 1.05rem + 0.3vw, 1.25rem)"
    fontWeight: 400
    lineHeight: 1.68
  label:
    fontFamily: "IBM Plex Sans, Segoe UI, sans-serif"
    fontSize: "12px"
    fontWeight: 600
    lineHeight: 1.4
  data:
    fontFamily: "IBM Plex Sans, Segoe UI, sans-serif"
    fontSize: "1.125rem"
    fontWeight: 700
    fontFeature: "tabular-nums"
  wordmark:
    fontFamily: "YapaW00-Regular, IBM Plex Sans, sans-serif"
    fontSize: "1.75rem"
    fontWeight: 400
    letterSpacing: "0.03em"
rounded:
  sm: "4px"
  md: "8px"
  lg: "12px"
  pill: "9999px"
spacing:
  sm: "8px"
  md: "16px"
  lg: "24px"
  xl: "32px"
components:
  button-primary:
    backgroundColor: "{colors.terracotta-primary}"
    textColor: "{colors.paper}"
    rounded: "{rounded.md}"
    padding: "10px 18px"
  button-primary-hover:
    backgroundColor: "{colors.terracotta-deep}"
  search-pill:
    backgroundColor: "{colors.paper}"
    textColor: "{colors.ink}"
    rounded: "{rounded.pill}"
    padding: "8px 16px"
---

# Design System: HelloMacha

## Overview

**Creative North Star: "The Editorial Ledger"**

HelloMacha blends the calm credibility of an independent financial broadsheet with the clarity of an interactive household ledger. Articles lead with high-legibility serif typography, generous whitespace, and clear structural hairlines so readers focus on decisions rather than interface chrome.

**Key Characteristics:**
- Warm terracotta (`#a52e28`) reserved strictly for editorial brand emphasis, primary actions, and active focus states.
- Flat, crisp hairlines (`1px solid var(--line)`) instead of decorative shadows or stacked nested cards.
- Two disciplined font voices: `Source Serif 4` for editorial authority and `IBM Plex Sans` with `tabular-nums` for UI chrome and calculator math.

## Colors

### Primary
- **Terracotta Primary** (`#a52e28` light / `#f08b7f` dark): Brand mark dot, primary CTAs, active links, focus rings, key chart highlights.
- **Terracotta Deep** (`#84251f` light / `#ffb1a6` dark): Hover/active states and gradient endpoints on calculator output headers.

### Neutral
- **Paper / Page** (`#ffffff` light / `#111614` dark): Primary reading canvas.
- **Surface / Hover** (`#ffffff` / `#f1f4f1` light; `#1a211d` / `#252e29` dark): Cards, tables, and interactive hover surfaces. Always reference `var(--surface)` rather than hardcoding `bg-white`.
- **Ink** (`#1a1a1a` light / `#e8eee9` dark): Headlines, primary text, and numeric results.
- **Muted Slate** (`#595959` light / `#aab6ad` dark): Secondary descriptions, timestamps, and axis ticks (>= 4.5:1 contrast).
- **Hairline** (`#e5e5e5` light / `#354139` dark): Structural section rules and un-nested card frames.

**The Surface Variable Rule.** Components must use `var(--surface)`, `var(--ink)`, `var(--muted)`, and `var(--line)` so sage-slate dark mode renders cleanly without utility-override hacks.

## Typography

**Display / Heading / Article Voice:** `Source Serif 4` (`--font-serif`) for authoritative financial storytelling and `680px` (~65ch) long-form reading measure.
**UI / Controls / Numeric Data:** `IBM Plex Sans` (`--font-plex`) across navigation, forms, cards, and interactive calculators (`tabular-nums` on figures and inputs).

### Hierarchy
- **Hero / Article Title:** `Source Serif 4`, weight `700`, `clamp(2rem, 3.2vw, 3.35rem)`, tight `-0.025em` tracking, `text-wrap: balance`.
- **Section Heading (`h2`):** `Source Serif 4`, weight `700`, `clamp(1.55rem, 2.2vw, 2.25rem)`.
- **Body / Prose:** `Source Serif 4` inside `.article-content` (`18px–20px`, `1.68` line-height); `IBM Plex Sans` `16px` (`1.65`) for application pages.
- **UI Labels / Metadata:** `IBM Plex Sans`, minimum `12px` (`text-xs`, never below `11px` floor).

## Layout

- Container max widths: `max-w-6xl` (`1152px`) for hubs and calculators; `max-w-4xl` / `680px` measure for articles and policies.
- Vertical rhythm uses editorial section borders (`border-t border-[var(--line)]`) and generous `gap-5` / `gap-6` spacing.

## Elevation & Depth

- Primarily flat with crisp `1px solid var(--line)` borders and hairline dividers. Avoid drop-shadow stacks and zero-offset glow halos.

## Shapes

- **Editorial cards & article frames:** Crisp square/subtle corners (`0px`–`8px`) with `1px` structural borders.
- **Calculator workspace & panels:** `rounded-xl` / `rounded-2xl` (`12px–16px`) outer frames with internal whitespace and horizontal dividers rather than nested inner boxes.
- **Search bar:** Full pill (`.search-pill`, `9999px`) with `2px solid var(--brand-red)`.

## Components

- **Navigation & Footer:** Sticky minimal header (`h-14 md:h-16`) with `YapaW00-Regular` wordmark and single-line theme switch; crisp 3-column editorial footer.
- **Calculator Workspace:** Two-column sticky layout (`1.15fr` controls / `0.85fr` sticky result summary) with `tabular-nums` inputs, visible `12px` slider bounds, and non-nested inner layout.
- **Loading Motion:** Smooth exponential deceleration (`cubic-bezier(0.16, 1, 0.3, 1)`), never bounce/elastic curves.

## Do's and Don'ts

- **Do** use `Source Serif 4` and `IBM Plex Sans` everywhere via `--font-heading` and `--font-sans`; never fall back to `Inter`.
- **Do** keep every interactive label, badge, and slider tick at `12px` (`text-xs`) or larger with at least `8px` (`py-2`) padding inside bordered badges.
- **Don't** place tiny tracked-uppercase eyebrow chips or kickers (`"About"`, `"Money"`, `"HelloMacha"`) above `<h1>` or `<h2>` headings — use clean semantic breadcrumbs or let the heading stand directly.
- **Don't** nest bordered cards inside other bordered cards — flatten sections with dividers and grid spacing instead.
