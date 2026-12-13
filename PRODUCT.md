# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Users

Primary users are Indian households, salaried employees, retail investors, and small business owners researching practical personal finance, tax rules, government schemes, loans, and home/tech buying decisions.

## Product Purpose

HelloMacha translates complex Indian financial regulations, banking products, and consumer specs into plain-language, source-cited guides and interactive rupee-based calculators so readers can make faster, better-informed everyday decisions.

## Positioning

Unlike generic global finance blogs or unverified advice aggregators, HelloMacha anchors articles to primary Indian sources (RBI circulars, SEBI disclosures, EPFO updates, Income Tax rules, and official product specifications) alongside transparent rupee worked examples.

## Operating Context

- Desktop and mobile reading workflows arriving primarily via search and direct navigation.
- Dual reading themes (`light` default, `dark` sage-slate toggle stored under `hellomacha-theme`).
- Interactive browser-side financial calculators displaying non-advisory scenario estimates (`₹` India defaults plus clearly marked U.S. calculators).
- Google Consent Mode v2 cookie banner + GA4 (`G-33PLLZZW52`) + AdSense monetization (`ca-pub-7224147187406212`).

## Capabilities and Constraints

- Static Next.js App Router (`output: 'export'`) deployed on Cloudflare Pages (`main`), backed by Cloudflare Pages Functions and D1 CMS (`/admin`).
- Strict Content Security Policy (`public/_headers`) and accessible semantic landmarks (`<main>`, breadcrumbs, `focus-visible` outlines).
- Editorial restraint: never fabricate financial returns, guarantees, credentials, or testimonials; clearly label assumptions and affiliate/coupon disclosures.

## Brand Commitments

- Brand name: **HelloMacha** (`hellomacha.com`).
- Wordmark font: `YapaW00-Regular` (`font-yapa`) for the primary logotype only.
- Signature accent: Terracotta Red (`#a52e28` light / `#f08b7f` dark).

## Evidence on Hand

- 40+ long-form MDX guides (`content/articles/`) plus D1-published CMS guides.
- Core editorial authors: Macha Venkata Sivarama Krishna, Poorna Prasad, Chaitanya (`app/authors/`).
- Dedicated calculators hub and bespoke India calculators (`app/financial-calculators/`).

## Product Principles

1. **Evidence before opinion:** Cite primary regulatory and product documents.
2. **Reading comfort first:** Maintain a 65ch article measure, crisp contrast, and quiet editorial hierarchy.
3. **Transparent math:** Show editable inputs, limits, formulas, and clear disclaimers on every calculator.
4. **Honest restraint:** Avoid decorative clutter, popups, or manufactured urgency.

## Accessibility & Inclusion

- Minimum body size 16px, minimum functional UI text >= 11px (`12px` default), keyboard focus rings (`2px solid --brand-red`), explicit dark/light contrast, and print stylesheet support.
