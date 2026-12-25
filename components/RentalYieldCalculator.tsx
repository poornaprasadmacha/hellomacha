'use client'

import { useState } from 'react'

function formatInr(amount: number): string {
  if (!Number.isFinite(amount)) return '₹0'
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    maximumFractionDigits: 0,
  }).format(Math.round(amount))
}

function parsePositiveNumber(value: string): number {
  const cleaned = Number(value)
  return Number.isFinite(cleaned) && cleaned >= 0 ? cleaned : 0
}

const DEFAULTS = {
  monthlyRent: '30000',
  askingPrice: '10000000',
  buyingExpenses: '500000',
  annualExpenses: '55000',
}

export default function RentalYieldCalculator() {
  const [monthlyRent, setMonthlyRent] = useState(DEFAULTS.monthlyRent)
  const [askingPrice, setAskingPrice] = useState(DEFAULTS.askingPrice)
  const [buyingExpenses, setBuyingExpenses] = useState(DEFAULTS.buyingExpenses)
  const [annualExpenses, setAnnualExpenses] = useState(DEFAULTS.annualExpenses)

  const rent = parsePositiveNumber(monthlyRent)
  const price = parsePositiveNumber(askingPrice)
  const extraCost = parsePositiveNumber(buyingExpenses)
  const opEx = parsePositiveNumber(annualExpenses)

  const annualRent = rent * 12
  const totalAcquisitionCost = price + extraCost
  const annualNetRent = Math.max(0, annualRent - opEx)

  const grossYieldOnPrice = price > 0 ? (annualRent / price) * 100 : 0
  const grossYieldOnTotal = totalAcquisitionCost > 0 ? (annualRent / totalAcquisitionCost) * 100 : 0
  const netOperatingYield = totalAcquisitionCost > 0 ? (annualNetRent / totalAcquisitionCost) * 100 : 0
  const priceToRentRatio = annualRent > 0 ? price / annualRent : 0

  function handleReset() {
    setMonthlyRent(DEFAULTS.monthlyRent)
    setAskingPrice(DEFAULTS.askingPrice)
    setBuyingExpenses(DEFAULTS.buyingExpenses)
    setAnnualExpenses(DEFAULTS.annualExpenses)
  }

  return (
    <section
      aria-labelledby="rental-yield-calc-heading"
      className="not-prose my-8 rounded-lg border border-[var(--line)] bg-[var(--surface)] p-5 sm:p-6"
    >
      <div className="flex flex-wrap items-start justify-between gap-3 border-b border-[var(--line)] pb-4">
        <div>
          <h3
            id="rental-yield-calc-heading"
            className="font-heading text-xl font-bold text-[var(--ink)] sm:text-2xl"
          >
            Rental Yield &amp; Price-to-Rent Calculator
          </h3>
          <p className="mt-1 text-sm text-[var(--muted)]">
            Test your landlord&apos;s asking price with real Indian stamp duty and upkeep costs.
          </p>
        </div>
        <button
          type="button"
          onClick={handleReset}
          className="min-h-10 rounded border border-[var(--line)] bg-[var(--page)] px-3 py-1.5 text-sm font-medium text-[var(--ink)] hover:border-[var(--brand-red)] hover:text-[var(--brand-red)]"
        >
          Reset defaults
        </button>
      </div>

      <div className="mt-5 grid grid-cols-1 gap-4 sm:grid-cols-2">
        <div>
          <label htmlFor="ry-monthly-rent" className="block text-sm font-semibold text-[var(--ink)]">
            Monthly rent (₹)
          </label>
          <input
            id="ry-monthly-rent"
            type="number"
            min="0"
            step="500"
            value={monthlyRent}
            onChange={(e) => setMonthlyRent(e.target.value)}
            className="mt-1.5 w-full rounded border border-[var(--line)] bg-[var(--page)] px-3 py-2 text-base text-[var(--ink)] focus:border-[var(--brand-red)] focus:outline-none"
          />
        </div>

        <div>
          <label htmlFor="ry-asking-price" className="block text-sm font-semibold text-[var(--ink)]">
            Property asking price (₹)
          </label>
          <input
            id="ry-asking-price"
            type="number"
            min="0"
            step="50000"
            value={askingPrice}
            onChange={(e) => setAskingPrice(e.target.value)}
            className="mt-1.5 w-full rounded border border-[var(--line)] bg-[var(--page)] px-3 py-2 text-base text-[var(--ink)] focus:border-[var(--brand-red)] focus:outline-none"
          />
        </div>

        <div>
          <label htmlFor="ry-extra-cost" className="block text-sm font-semibold text-[var(--ink)]">
            Stamp duty, registration &amp; repairs (₹)
          </label>
          <input
            id="ry-extra-cost"
            type="number"
            min="0"
            step="10000"
            value={buyingExpenses}
            onChange={(e) => setBuyingExpenses(e.target.value)}
            className="mt-1.5 w-full rounded border border-[var(--line)] bg-[var(--page)] px-3 py-2 text-base text-[var(--ink)] focus:border-[var(--brand-red)] focus:outline-none"
          />
        </div>

        <div>
          <label htmlFor="ry-annual-expenses" className="block text-sm font-semibold text-[var(--ink)]">
            Annual maintenance, tax &amp; upkeep (₹)
          </label>
          <input
            id="ry-annual-expenses"
            type="number"
            min="0"
            step="1000"
            value={annualExpenses}
            onChange={(e) => setAnnualExpenses(e.target.value)}
            className="mt-1.5 w-full rounded border border-[var(--line)] bg-[var(--page)] px-3 py-2 text-base text-[var(--ink)] focus:border-[var(--brand-red)] focus:outline-none"
          />
        </div>
      </div>

      <div className="mt-6 overflow-x-auto rounded border border-[var(--line)] bg-[var(--surface-hover)]">
        <table className="w-full border-collapse text-left text-sm">
          <tbody>
            <tr className="border-b border-[var(--line)]">
              <th scope="row" className="px-4 py-2.5 font-medium text-[var(--muted)]">
                Annual rental income
              </th>
              <td className="px-4 py-2.5 font-semibold text-[var(--ink)]">{formatInr(annualRent)}</td>
              <th scope="row" className="px-4 py-2.5 font-medium text-[var(--muted)]">
                Total acquisition cost
              </th>
              <td className="px-4 py-2.5 font-semibold text-[var(--ink)]">
                {formatInr(totalAcquisitionCost)}
              </td>
            </tr>
            <tr className="border-b border-[var(--line)]">
              <th scope="row" className="px-4 py-2.5 font-medium text-[var(--muted)]">
                Gross yield (asking price)
              </th>
              <td className="px-4 py-2.5 font-bold text-[var(--brand-red)]">
                {grossYieldOnPrice.toFixed(2)}%
              </td>
              <th scope="row" className="px-4 py-2.5 font-medium text-[var(--muted)]">
                Gross yield (total cost)
              </th>
              <td className="px-4 py-2.5 font-semibold text-[var(--ink)]">
                {grossYieldOnTotal.toFixed(2)}%
              </td>
            </tr>
            <tr>
              <th scope="row" className="px-4 py-2.5 font-medium text-[var(--muted)]">
                Net operating yield
              </th>
              <td className="px-4 py-2.5 font-bold text-[var(--brand-red)]">
                {netOperatingYield.toFixed(2)}%
              </td>
              <th scope="row" className="px-4 py-2.5 font-medium text-[var(--muted)]">
                Price-to-rent ratio
              </th>
              <td className="px-4 py-2.5 font-semibold text-[var(--ink)]">
                {priceToRentRatio > 0 ? `${priceToRentRatio.toFixed(1)} years` : '—'}
              </td>
            </tr>
          </tbody>
        </table>
      </div>

      <p className="mt-3 text-xs leading-5 text-[var(--muted)]">
        Annual net rent after operating costs: <strong>{formatInr(annualNetRent)}</strong>. Illustrative calculation only; excludes income tax, home loan interest, and future property appreciation.
      </p>
    </section>
  )
}
