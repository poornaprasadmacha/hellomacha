'use client'

import { useEffect, useMemo, useState } from 'react'
import Link from 'next/link'
import { FiArrowRight, FiCheck, FiExternalLink, FiInfo, FiRotateCcw } from 'react-icons/fi'

type EmergencyFaq = { question: string; answer: string }

const STORAGE_KEY = 'hellomacha-emergency-fund'

type EmploymentType = 'stable-salaried' | 'variable-salaried' | 'self-employed' | 'business-owner'

type EmergencyFundValues = {
  housing: number
  utilities: number
  groceries: number
  insurance: number
  transport: number
  childcare: number
  debt: number
  other: number
  currentSavings: number
  monthlySaving: number
  coverageMonths: number
  employment: EmploymentType
  dependents: number
  healthCosts: boolean
  targetMonths: number
}

const defaults: EmergencyFundValues = {
  housing: 25000,
  utilities: 5000,
  groceries: 10000,
  insurance: 3000,
  transport: 5000,
  childcare: 0,
  debt: 5000,
  other: 2000,
  currentSavings: 100000,
  monthlySaving: 10000,
  coverageMonths: 6,
  employment: 'stable-salaried',
  dependents: 0,
  healthCosts: false,
  targetMonths: 12,
}

const moneyFields: { key: keyof EmergencyFundValues; label: string; hint?: string }[] = [
  { key: 'housing', label: 'Rent or home loan EMI', hint: 'Include property tax or maintenance if you pay it monthly.' },
  { key: 'utilities', label: 'Utilities and bills', hint: 'Electricity, phone, internet, and basic household bills.' },
  { key: 'groceries', label: 'Groceries and essentials' },
  { key: 'insurance', label: 'Insurance premiums', hint: 'Health, life, vehicle, and other essential premiums.' },
  { key: 'transport', label: 'Transport and fuel' },
  { key: 'childcare', label: 'Childcare or education' },
  { key: 'debt', label: 'Minimum debt payments' },
  { key: 'other', label: 'Other essential costs' },
]

const employmentLabels: Record<EmploymentType, string> = {
  'stable-salaried': 'Stable salaried income',
  'variable-salaried': 'Salaried with variable pay',
  'self-employed': 'Self-employed or freelancer',
  'business-owner': 'Business owner',
}

const employmentFloors: Record<EmploymentType, number> = {
  'stable-salaried': 3,
  'variable-salaried': 5,
  'self-employed': 6,
  'business-owner': 9,
}

function formatCurrency(value: number) {
  return `₹${Math.max(0, Math.round(value)).toLocaleString('en-IN')}`
}

function clamp(value: number, min: number, max: number) {
  return Math.min(max, Math.max(min, value))
}

function MoneyInput({
  value,
  onChange,
  label,
  hint,
}: {
  value: number
  onChange: (value: number) => void
  label: string
  hint?: string
}) {
  const [draft, setDraft] = useState(String(value))

  return (
    <label className="block">
      <span className="text-sm font-semibold text-[var(--ink)]">{label}</span>
      {hint && <span className="mt-1 block text-xs leading-relaxed text-[var(--muted)]">{hint}</span>}
      <span className="mt-2 flex items-center rounded-lg border border-[var(--line)] bg-white px-3 py-2 focus-within:border-[var(--brand-red)] focus-within:ring-2 focus-within:ring-[var(--brand-red)]/10">
        <span className="mr-2 font-mono text-sm text-[var(--muted)]">₹</span>
        <input
          type="text"
          inputMode="decimal"
          value={draft}
          aria-label={label}
          onFocus={() => setDraft(String(value))}
          onChange={(event) => {
            const nextDraft = event.target.value.replace(/,/g, '')
            if (!/^\d*\.?\d*$/.test(nextDraft)) return
            setDraft(nextDraft)
            const parsed = Number(nextDraft)
            if (Number.isFinite(parsed)) onChange(Math.max(0, parsed))
          }}
          onBlur={() => {
            const parsed = Number(draft)
            const nextValue = Number.isFinite(parsed) ? Math.max(0, parsed) : 0
            onChange(nextValue)
            setDraft(String(nextValue))
          }}
          className="w-full bg-transparent text-right font-mono text-sm font-bold text-[var(--brand-red)] outline-none"
        />
      </span>
    </label>
  )
}

function parseStoredEmergencyFund(raw: string): Partial<EmergencyFundValues> {
  const parsed: unknown = JSON.parse(raw)
  if (typeof parsed !== 'object' || parsed === null || Array.isArray(parsed)) return {}
  const record = parsed as Record<string, unknown>
  const validated: Partial<EmergencyFundValues> = {}
  const numericKeys: (keyof Omit<EmergencyFundValues, 'employment' | 'healthCosts'>)[] = [
    'housing', 'utilities', 'groceries', 'insurance', 'transport', 'childcare',
    'debt', 'other', 'currentSavings', 'monthlySaving', 'coverageMonths', 'dependents', 'targetMonths',
  ]
  for (const key of numericKeys) {
    const val = record[key]
    if (typeof val === 'number' && Number.isFinite(val) && val >= 0) {
      validated[key] = val
    }
  }
  if (typeof record.healthCosts === 'boolean') {
    validated.healthCosts = record.healthCosts
  }
  if (typeof record.employment === 'string' && record.employment in employmentLabels) {
    validated.employment = record.employment as EmploymentType
  }
  return validated
}

export default function EmergencyFundClient({ faqs }: { faqs: EmergencyFaq[] }) {
  const [values, setValues] = useState<EmergencyFundValues>(defaults)
  const [isLoaded, setIsLoaded] = useState(false)
  const [inputRevision, setInputRevision] = useState(0)

  useEffect(() => {
    const timer = window.setTimeout(() => {
      try {
        const stored = window.localStorage.getItem(STORAGE_KEY)
        if (stored) setValues({ ...defaults, ...parseStoredEmergencyFund(stored) })
      } catch {
        // Keep the default inputs if browser storage is unavailable or invalid.
      } finally {
        setIsLoaded(true)
        setInputRevision((current) => current + 1)
      }
    }, 0)
    return () => window.clearTimeout(timer)
  }, [])

  useEffect(() => {
    if (isLoaded) window.localStorage.setItem(STORAGE_KEY, JSON.stringify(values))
  }, [isLoaded, values])

  const update = <K extends keyof EmergencyFundValues>(key: K, value: EmergencyFundValues[K]) => {
    setValues((current) => ({ ...current, [key]: value }))
  }

  const result = useMemo(() => {
    const essentialExpenses = moneyFields.reduce((total, field) => total + Number(values[field.key] || 0), 0)
    const employmentFloor = employmentFloors[values.employment]
    const dependentAdjustment = values.dependents >= 2 ? 1 : values.dependents === 1 ? 0.5 : 0
    const healthFloor = values.healthCosts ? 9 : 0
    const recommendedMonths = clamp(Math.max(values.coverageMonths, employmentFloor, values.coverageMonths + dependentAdjustment, healthFloor), 3, 12)
    const target = essentialExpenses * recommendedMonths
    const currentSavings = Math.max(0, values.currentSavings)
    const gap = Math.max(0, target - currentSavings)
    const fundedPercent = target > 0 ? clamp((currentSavings / target) * 100, 0, 100) : 0
    const currentMonths = essentialExpenses > 0 ? currentSavings / essentialExpenses : 0
    const monthlyToTarget = gap / Math.max(1, values.targetMonths)
    const milestones = [1, 3, 6, 9, 12]

    return {
      essentialExpenses,
      employmentFloor,
      recommendedMonths,
      target,
      currentSavings,
      gap,
      fundedPercent,
      currentMonths,
      monthlyToTarget,
      milestones,
    }
  }, [values])

  const reset = () => {
    setValues(defaults)
    setInputRevision((current) => current + 1)
    window.localStorage.removeItem(STORAGE_KEY)
  }

  return (
    <div className="mx-auto max-w-6xl px-4 py-5 sm:px-6 sm:py-9">
      <nav className="mb-6 text-xs text-[var(--muted)]" aria-label="Breadcrumb">
        <Link href="/" className="hover:text-[var(--brand-red)]">Home</Link>
        <span className="px-2">/</span>
        <Link href="/financial-calculators" className="hover:text-[var(--brand-red)]">Financial Calculators</Link>
        <span className="px-2">/</span>
        <span>Emergency Fund Calculator</span>
      </nav>

      <section className="mb-6 border-b border-[var(--line)] pb-6 sm:pb-8">
        <p className="text-xs font-semibold text-[var(--brand-red)]">
          Savings &amp; Safety · India Personal Finance Tool
        </p>
        <h1 className="mt-2 font-heading text-3xl font-bold leading-tight text-[var(--ink)] sm:text-5xl">Emergency Fund Calculator</h1>
        <p className="mt-3 max-w-3xl text-base leading-relaxed text-[var(--muted)]">
          Use this Emergency Fund Calculator to size a 3 to 12-month Indian household cash buffer based on rent, EMIs, groceries, dependants, health risks, and existing liquid savings.
        </p>
      </section>

      <aside aria-hidden="true" className="sticky top-12 md:top-16 z-20 mb-4 flex items-center justify-between gap-3 rounded-xl border border-[var(--brand-red)]/25 bg-[var(--surface)] px-4 py-3 shadow-sm xl:hidden">
        <div className="min-w-0">
          <p className="truncate text-xs font-semibold text-[var(--muted)]">{result.recommendedMonths} months buffer · {Math.round(result.fundedPercent)}% funded</p>
          <p className="text-xs font-semibold text-[var(--brand-red)]">Recommended target</p>
        </div>
        <p className="max-w-[55%] shrink-0 overflow-hidden text-ellipsis whitespace-nowrap text-right text-base font-extrabold tabular-nums text-[var(--ink)] sm:text-lg">
          {formatCurrency(result.target)}
        </p>
      </aside>

      <section className="grid grid-cols-1 gap-8 xl:grid-cols-[1.1fr_0.9fr]">
        <div className="rounded-2xl border border-[var(--line)] bg-[var(--surface)] p-5 sm:p-8">
          <div className="mb-6 flex items-start justify-between gap-4">
            <div>
              <h2 className="text-xl font-bold text-[var(--ink)]">Your essential monthly expenses</h2>
              <p className="mt-2 text-sm leading-relaxed text-[var(--muted)]">Leave out holidays, dining out, entertainment, and other costs you could pause during an income disruption.</p>
            </div>
            <button type="button" onClick={reset} title="Reset calculator" aria-label="Reset calculator" className="inline-flex min-h-11 shrink-0 items-center gap-2 rounded-lg border border-[var(--line)] px-4 py-2.5 text-xs font-bold text-[var(--muted)] transition hover:border-[var(--brand-red)] hover:text-[var(--brand-red)]">
              <FiRotateCcw size={14} /> Reset
            </button>
          </div>

          <div className="grid gap-5 sm:grid-cols-2">
            {moneyFields.map((field) => (
              <MoneyInput key={`${field.key}-${inputRevision}`} label={field.label} hint={field.hint} value={values[field.key] as number} onChange={(next) => update(field.key, next)} />
            ))}
          </div>

          <div className="mt-8 border-t border-[var(--line)] pt-6">
            <h2 className="text-xl font-bold text-[var(--ink)]">Risk profile</h2>
            <div className="mt-5 grid gap-5 sm:grid-cols-2">
              <label className="block">
                <span className="text-sm font-semibold text-[var(--ink)]">Income type</span>
                <select value={values.employment} onChange={(event) => update('employment', event.target.value as EmploymentType)} className="mt-2 w-full rounded-lg border border-[var(--line)] bg-white px-3 py-2.5 text-sm text-[var(--ink)] outline-none focus:border-[var(--brand-red)]">
                  {Object.entries(employmentLabels).map(([key, label]) => <option key={key} value={key}>{label}</option>)}
                </select>
              </label>
              <label className="block">
                <span className="text-sm font-semibold text-[var(--ink)]">Number of dependants</span>
                <select value={values.dependents} onChange={(event) => update('dependents', Number(event.target.value))} className="mt-2 w-full rounded-lg border border-[var(--line)] bg-white px-3 py-2.5 text-sm text-[var(--ink)] outline-none focus:border-[var(--brand-red)]">
                  {[0, 1, 2, 3, 4, 5, 6].map((count) => <option key={count} value={count}>{count}</option>)}
                </select>
              </label>
              <label className="flex min-h-11 cursor-pointer items-start gap-3 rounded-lg border border-[var(--line)] p-3.5 text-sm text-[var(--ink)] sm:col-span-2">
                <input type="checkbox" checked={values.healthCosts} onChange={(event) => update('healthCosts', event.target.checked)} className="mt-0.5 h-5 w-5 shrink-0 accent-[var(--brand-red)]" />
                <span><strong>Include ongoing health costs or a higher medical risk</strong><span className="mt-1 block text-xs text-[var(--muted)]">This raises the suggested reserve floor to 9 months. Keep suitable health insurance separate from this cash target.</span></span>
              </label>
            </div>

            <label className="mt-6 block">
              <span className="flex justify-between gap-4 text-sm font-semibold text-[var(--ink)]"><span className="min-w-0">Your starting coverage preference</span><span className="shrink-0 whitespace-nowrap">{values.coverageMonths} months</span></span>
              <input type="range" min="3" max="12" step="1" value={values.coverageMonths} onChange={(event) => update('coverageMonths', Number(event.target.value))} className="mt-4 w-full accent-[var(--brand-red)]" />
              <span className="mt-1 flex justify-between text-xs text-[var(--muted)]"><span>3 months</span><span>12 months</span></span>
            </label>
          </div>

          <div className="mt-8 border-t border-[var(--line)] pt-6">
            <h2 className="text-xl font-bold text-[var(--ink)]">Your current position</h2>
            <div className="mt-5 grid gap-5 sm:grid-cols-2">
              <MoneyInput key={`current-savings-${inputRevision}`} label="Current emergency savings" value={values.currentSavings} onChange={(next) => update('currentSavings', next)} hint="Include only cash or near-cash money you could access for an emergency." />
              <MoneyInput key={`monthly-saving-${inputRevision}`} label="Monthly amount you can save" value={values.monthlySaving} onChange={(next) => update('monthlySaving', next)} hint="Used to estimate how long it may take to close the gap." />
            </div>
            <label className="mt-6 block">
              <span className="flex justify-between gap-4 text-sm font-semibold text-[var(--ink)]"><span className="min-w-0">Target timeline for the gap</span><span className="shrink-0 whitespace-nowrap">{values.targetMonths} months</span></span>
              <input type="range" min="3" max="24" step="1" value={values.targetMonths} onChange={(event) => update('targetMonths', Number(event.target.value))} className="mt-4 w-full accent-[var(--brand-red)]" />
              <span className="mt-1 flex justify-between text-xs text-[var(--muted)]"><span>3 months</span><span>24 months</span></span>
            </label>
          </div>
        </div>

        <aside className="h-fit overflow-hidden rounded-2xl border border-[var(--brand-red)]/25 bg-[var(--surface)] xl:sticky xl:top-24">
          <div className="bg-[var(--brand-red)] p-6 text-white sm:p-7">
            <p className="text-xs font-semibold text-white/85">Recommended target</p>
            <p aria-live="polite" aria-atomic="true" className="mt-3 break-words text-4xl font-extrabold tabular-nums sm:text-5xl">{formatCurrency(result.target)}</p>
            <p className="mt-2 text-sm text-white/85">{result.recommendedMonths} months of essential expenses</p>
          </div>

          <div className="p-5 sm:p-6">
            <div className="grid grid-cols-2 gap-4 border-b border-[var(--line)] pb-5">
              <div><p className="text-xs text-[var(--muted)]">Monthly essentials</p><p className="mt-1 text-lg font-bold tabular-nums text-[var(--ink)]">{formatCurrency(result.essentialExpenses)}</p></div>
              <div><p className="text-xs text-[var(--muted)]">Current coverage</p><p className="mt-1 text-lg font-bold tabular-nums text-[var(--ink)]">{result.currentMonths.toFixed(1)} mo</p></div>
              <div><p className="text-xs text-[var(--muted)]">Savings gap</p><p className="mt-1 text-lg font-bold tabular-nums text-[var(--ink)]">{formatCurrency(result.gap)}</p></div>
              <div><p className="text-xs text-[var(--muted)]">Planned monthly save</p><p className="mt-1 text-lg font-bold tabular-nums text-[var(--ink)]">{formatCurrency(values.monthlySaving)}</p></div>
            </div>

            <div className="mt-6">
              <div className="flex justify-between text-xs font-bold text-[var(--muted)]"><span>Funded</span><span className="tabular-nums">{Math.round(result.fundedPercent)}%</span></div>
              <div className="mt-2 h-3 overflow-hidden rounded-full bg-[#f3e7e4]"><div className="h-full rounded-full bg-[var(--brand-red)] transition-all" style={{ width: `${result.fundedPercent}%` }} /></div>
              <p className="mt-2 text-xs tabular-nums text-[var(--muted)]">{formatCurrency(result.currentSavings)} of {formatCurrency(result.target)} target</p>
            </div>

            <div className="mt-6 border-t border-[var(--line)] pt-5">
              <p className="text-sm font-bold text-[var(--ink)]">Gap plan</p>
              {result.gap === 0 ? <p className="mt-2 text-sm text-[var(--muted)]">You have reached the calculated target. Review it after major changes to your income or essential costs.</p> : <p className="mt-2 text-sm leading-relaxed text-[var(--muted)]">To close the gap in {values.targetMonths} months, plan about <strong className="text-[var(--ink)] tabular-nums">{formatCurrency(result.monthlyToTarget)} per month</strong>. Your current plan would take about <strong className="text-[var(--ink)] tabular-nums">{values.monthlySaving > 0 ? Math.ceil(result.gap / values.monthlySaving) : 'an indefinite'} months</strong>.</p>}
            </div>

            <div className="mt-6 flex items-start gap-2 border-t border-[var(--line)] pt-5 text-xs leading-relaxed text-[var(--muted)]"><FiInfo className="mt-0.5 shrink-0 text-[var(--brand-red)]" size={15} />This is an educational estimate. Coverage needs vary with job security, dependants, insurance, debt, and access to other support.</div>
          </div>
        </aside>
      </section>

      <section className="mt-5 grid gap-5 lg:grid-cols-2">
        <div className="rounded-2xl border border-[var(--line)] bg-[var(--surface)] p-5 sm:p-7">
          <h2 className="text-xl font-bold text-[var(--ink)]">Milestones</h2>
          <p className="mt-2 text-sm leading-relaxed text-[var(--muted)]">Build the reserve in stages instead of waiting for the full target before starting.</p>
          <div className="mt-5 space-y-3">
            {result.milestones.map((months) => {
              const milestone = result.essentialExpenses * months
              const completed = result.currentSavings >= milestone
              return <div key={months} className="flex items-center justify-between gap-4 border-b border-[var(--line)] pb-3 text-sm"><span className="flex items-center gap-2 font-semibold text-[var(--ink)]">{completed ? <FiCheck className="text-green-700" /> : <span className="h-4 w-4 border border-[var(--line)]" />}{months} month{months === 1 ? '' : 's'}</span><span className="font-mono text-[var(--muted)]">{formatCurrency(milestone)}</span></div>
            })}
          </div>
        </div>
        <div className="rounded-2xl border border-[var(--line)] bg-[var(--surface)] p-5 sm:p-7">
          <h2 className="text-xl font-bold text-[var(--ink)]">Where to keep it</h2>
          <p className="mt-2 text-sm leading-relaxed text-[var(--muted)]">Prioritise safety and access over chasing returns. Products, insurance limits, taxes, and withdrawal times vary.</p>
          <div className="mt-5 space-y-4 text-sm">
            <div><p className="font-bold text-[var(--ink)]">First month: savings account</p><p className="mt-1 text-[var(--muted)]">Keep the immediately needed portion accessible for urgent bills.</p></div>
            <div><p className="font-bold text-[var(--ink)]">Next layer: sweep-in FD or short-term deposit</p><p className="mt-1 text-[var(--muted)]">Check premature withdrawal rules and whether the bank automatically sweeps funds when needed.</p></div>
            <div><p className="font-bold text-[var(--ink)]">Additional layer: liquid mutual fund, only if understood</p><p className="mt-1 text-[var(--muted)]">Returns are not guaranteed, redemption is not the same as instant cash, and it is not a bank deposit.</p></div>
          </div>
        </div>
      </section>

      <article className="mt-10 divide-y divide-[var(--line)] border-t border-[var(--line)]">
        <section className="py-8">
          <h2 className="font-heading text-2xl font-bold text-[var(--ink)]">Emergency Fund Target Comparison by Household Risk Profile</h2>
          <p className="mt-2 text-sm leading-relaxed text-[var(--muted)]">
            Live scenarios calculated from your essential monthly spend of {formatCurrency(result.essentialExpenses)} and existing savings of {formatCurrency(result.currentSavings)}.
          </p>
          <div className="mt-5 overflow-x-auto rounded-xl border border-[var(--line)] bg-[var(--surface)]">
            <table className="w-full min-w-[540px] border-collapse text-left text-sm">
              <thead>
                <tr className="border-b border-[var(--line)] bg-[var(--page)] text-xs font-semibold text-[var(--ink)]">
                  <th className="px-4 py-3">Buffer Tier</th>
                  <th className="px-4 py-3 text-right">Months Covered</th>
                  <th className="px-4 py-3 text-right">Target Corpus</th>
                  <th className="px-4 py-3 text-right">Remaining Gap</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--line)] text-[var(--muted)]">
                {[
                  { label: 'Starter Cushion (Dual Income / Stable Job)', months: 3 },
                  { label: 'Standard Salaried Buffer', months: 6 },
                  { label: 'Variable / Freelance / Dependant Care', months: 9 },
                  { label: 'Full Business / High Medical Buffer', months: 12 },
                ].map((tier) => {
                  const corpus = result.essentialExpenses * tier.months
                  const remaining = Math.max(0, corpus - result.currentSavings)
                  return (
                    <tr key={tier.months} className="hover:bg-[var(--page)]/60">
                      <td className="px-4 py-3 font-semibold text-[var(--ink)]">{tier.label}</td>
                      <td className="px-4 py-3 text-right tabular-nums">{tier.months} months</td>
                      <td className="px-4 py-3 text-right font-semibold tabular-nums text-[var(--ink)]">{formatCurrency(corpus)}</td>
                      <td className="px-4 py-3 text-right tabular-nums">{remaining === 0 ? 'Funded' : formatCurrency(remaining)}</td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
          <p className="mt-2.5 text-xs text-[var(--muted)]">Notice how removing discretionary spending focuses your target strictly on survival expenses.</p>
        </section>

        <section className="py-8">
          <h2 className="font-heading text-2xl font-bold text-[var(--ink)]">Best Places to Park Your Emergency Fund in India Compared</h2>
          <p className="mt-2 text-sm leading-relaxed text-[var(--muted)]">
            Compare instant liquidity, deposit protection, and tax treatment before splitting your {formatCurrency(result.target)} emergency cushion.
          </p>
          <div className="mt-5 overflow-x-auto rounded-xl border border-[var(--line)] bg-[var(--surface)]">
            <table className="w-full min-w-[540px] border-collapse text-left text-sm">
              <thead>
                <tr className="border-b border-[var(--line)] bg-[var(--page)] text-xs font-semibold text-[var(--ink)]">
                  <th className="px-4 py-3">Parking Option</th>
                  <th className="px-4 py-3 text-right">Suggested Share</th>
                  <th className="px-4 py-3 text-right">Withdrawal Speed</th>
                  <th className="px-4 py-3 text-right">Safety &amp; Tax Note</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--line)] text-[var(--muted)]">
                <tr>
                  <td className="px-4 py-3 font-semibold text-[var(--ink)]">Dedicated Savings Account (No UPI Link)</td>
                  <td className="px-4 py-3 text-right tabular-nums">15% – 25% ({formatCurrency(result.target * 0.2)})</td>
                  <td className="px-4 py-3 text-right">Instant ATM / IMPS</td>
                  <td className="px-4 py-3 text-right">DICGC covered up to ₹5L; slab tax on interest</td>
                </tr>
                <tr>
                  <td className="px-4 py-3 font-semibold text-[var(--ink)]">Sweep-In / Online Short-Term Bank FD</td>
                  <td className="px-4 py-3 text-right tabular-nums">50% – 60% ({formatCurrency(result.target * 0.55)})</td>
                  <td className="px-4 py-3 text-right">Same day online break</td>
                  <td className="px-4 py-3 text-right">Fixed return; spread above ₹5L per bank</td>
                </tr>
                <tr>
                  <td className="px-4 py-3 font-semibold text-[var(--ink)]">Overnight / Liquid Mutual Fund</td>
                  <td className="px-4 py-3 text-right tabular-nums">20% – 30% ({formatCurrency(result.target * 0.25)})</td>
                  <td className="px-4 py-3 text-right">T+1 working day (or ₹50K instant)</td>
                  <td className="px-4 py-3 text-right">Market-linked low duration; taxed only at sale</td>
                </tr>
              </tbody>
            </table>
          </div>
          <p className="mt-2.5 text-xs text-[var(--muted)]">Never keep emergency cash inside volatile equity funds or locked 5-year tax-saving deposits.</p>
        </section>

        <section className="py-8 grid gap-8 lg:grid-cols-2">
          <div>
            <h2 className="font-heading text-2xl font-bold text-[var(--ink)]">5-Point Indian Emergency Fund Checklist</h2>
            <ul className="mt-4 space-y-3 text-sm leading-relaxed text-[var(--muted)]">
              <li className="border-l-2 border-[var(--line)] pl-3.5"><span className="font-semibold text-[var(--ink)]">Separate From Daily UPI Account:</span> Keep your emergency bank account unlinked from daily food and shopping UPI apps so impulse spends stay blocked.</li>
              <li className="border-l-2 border-[var(--line)] pl-3.5"><span className="font-semibold text-[var(--ink)]">Spread Across Two Insured Banks:</span> Whenever balances approach ₹5 lakh, split deposits across two scheduled banks so DICGC protection stays full.</li>
              <li className="border-l-2 border-[var(--line)] pl-3.5"><span className="font-semibold text-[var(--ink)]">Inform Your Spouse &amp; Family Nominee:</span> Make sure trusted family members know which bank accounts and folios hold urgent cash and confirm nominee KYC.</li>
              <li className="border-l-2 border-[var(--line)] pl-3.5"><span className="font-semibold text-[var(--ink)]">Pair With Independent Health Insurance:</span> Employer medical policies stop if a layoff hits; maintain a personal family floater cover alongside cash.</li>
              <li className="border-l-2 border-[var(--line)] pl-3.5"><span className="font-semibold text-[var(--ink)]">Refill Immediately After Any Crisis:</span> Using emergency cash during hospital visits or job gaps is a win—rebuild monthly savings right after stabilization.</li>
            </ul>
          </div>
          <div>
            <h2 className="font-heading text-2xl font-bold text-[var(--ink)]">Step-by-Step Guide to Funding Your Buffer</h2>
            <ol className="mt-4 space-y-3 text-sm leading-relaxed text-[var(--muted)]">
              <li className="flex gap-3"><span className="font-mono font-bold text-[var(--brand-red)]">1.</span><span>Enter strictly essential monthly costs—rent, home EMI, groceries, school fees, utilities, and insurance—excluding entertainment or travel wants.</span></li>
              <li className="flex gap-3"><span className="font-mono font-bold text-[var(--brand-red)]">2.</span><span>Select employment stability, dependant count, and parental medical risk to determine whether 6, 9, or 12 months makes your household resilient.</span></li>
              <li className="flex gap-3"><span className="font-mono font-bold text-[var(--brand-red)]">3.</span><span>Subtract accessible savings today and automate a monthly salary-day transfer toward the first 1-month and 3-month milestones immediately.</span></li>
            </ol>
            <p className="mt-4 rounded-xl border border-[var(--line)] bg-[var(--surface)] p-4 text-sm leading-relaxed text-[var(--muted)]">
              <strong className="text-[var(--ink)]">Review cadence for Indian families:</strong> Re-check your Emergency Fund Calculator target every 6 to 12 months and immediately after moving cities, adding parents to your care budget, or changing loan obligations. Keeping emergency deposits spread across insured banks with updated family nominees guarantees cash works right when urgency strikes.
            </p>
          </div>
        </section>

        <section className="py-8">
          <h2 className="font-heading text-2xl font-bold text-[var(--ink)]">How the Emergency Fund Calculator formula works</h2>
          <div className="mt-4 rounded-xl border border-[var(--line)] bg-[var(--surface)] p-5">
            <p className="font-mono text-sm font-semibold text-[var(--ink)] sm:text-base">
              Target Corpus = Essential Monthly Spend × max(Selected Months, Risk Floor, Dependant &amp; Health Floor)
            </p>
            <dl className="mt-4 grid gap-3 border-t border-[var(--line)] pt-4 sm:grid-cols-2">
              <div className="text-sm">
                <dt className="font-mono font-bold text-[var(--brand-red)]">Essential Monthly Spend</dt>
                <dd className="mt-0.5 text-[var(--muted)]">Rent or home EMI, groceries, utilities, insurance premiums, minimum debt dues, and school/medical basics.</dd>
              </div>
              <div className="text-sm">
                <dt className="font-mono font-bold text-[var(--brand-red)]">Risk Floor</dt>
                <dd className="mt-0.5 text-[var(--muted)]">6 months minimum for steady jobs; 9–12 months when income varies or dependants rely on one earner.</dd>
              </div>
            </dl>
          </div>
          <p className="mt-4 text-sm leading-relaxed text-[var(--muted)]">
            A dedicated cash buffer stops temporary emergencies from turning into high-interest personal loans or credit-card debt at 36%+ APR.
          </p>
        </section>

        <section className="py-8 grid gap-8 lg:grid-cols-2">
          <div>
            <h2 className="font-heading text-2xl font-bold text-[var(--ink)]">Where to park emergency money safely in India</h2>
            <div className="mt-4 space-y-4 text-sm leading-relaxed text-[var(--muted)]">
              <div>
                <h3 className="font-bold text-[var(--ink)]">Layer 1 (1–2 Months): High-liquidity savings account</h3>
                <p className="mt-1">Instant ATM and UPI availability for hospital admission deposits, repairs, or urgent family travel without waiting for redemption cut-offs.</p>
              </div>
              <div>
                <h3 className="font-bold text-[var(--ink)]">Layer 2 (3–6 Months): Sweep-in FD or short-term bank FD</h3>
                <p className="mt-1">Earns FD yields while remaining withdrawable within minutes online; spread balances if exceeding the ₹5 lakh per-bank DICGC cover.</p>
              </div>
              <div>
                <h3 className="font-bold text-[var(--ink)]">Layer 3 (Remainder): Overnight or Liquid Mutual Funds</h3>
                <p className="mt-1">Low duration risk and deferred taxation until redemption, though settlement normally takes T+1 business day unless instant redemption caps apply.</p>
              </div>
            </div>
          </div>
          <div className="rounded-xl border border-[var(--line)] bg-[var(--surface)] p-5 sm:p-6">
            <h3 className="font-heading text-lg font-bold text-[var(--ink)]">Worked Emergency Fund Calculator example</h3>
            <p className="mt-2 text-sm font-medium text-[var(--ink)]">
              A Bengaluru household spending ₹45,000/month on rent, groceries, insurance, and EMIs with 1 dependant.
            </p>
            <p className="mt-2 text-sm leading-relaxed text-[var(--muted)]">
              A 6.5-month safety target works out to ₹2,92,500. With ₹1,00,000 already in a sweep-in FD and ₹15,000 saved monthly, the remaining ₹1,92,500 fills cleanly inside 13 months.
            </p>
            <p className="mt-3 border-t border-[var(--line)] pt-3 text-xs leading-relaxed text-[var(--muted)]">
              <strong className="text-[var(--ink)]">Takeaway:</strong> Never delay starting because ₹3 lakh looks large—even saving the first ₹45,000 eliminates panic during small shocks.
            </p>
          </div>
        </section>

        <section className="py-8 grid gap-8 lg:grid-cols-2">
          <div>
            <h2 className="font-heading text-xl font-bold text-[var(--ink)]">Official sources and safety rules</h2>
            <ul className="mt-4 space-y-2.5 text-sm">
              <li>
                <a href="https://www.dicgc.org.in/" target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1.5 font-medium text-[var(--brand-red)] hover:underline">
                  <span>DICGC — ₹5 Lakh Bank Deposit Insurance Protection</span>
                  <FiExternalLink size={13} aria-hidden="true" />
                </a>
              </li>
              <li>
                <a href="https://www.rbi.org.in/" target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1.5 font-medium text-[var(--brand-red)] hover:underline">
                  <span>Reserve Bank of India (RBI) — Banking &amp; Deposit Guidelines</span>
                  <FiExternalLink size={13} aria-hidden="true" />
                </a>
              </li>
              <li>
                <a href="https://investor.sebi.gov.in/" target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1.5 font-medium text-[var(--brand-red)] hover:underline">
                  <span>SEBI Investor Portal — Liquid Mutual Fund Risk Disclosures</span>
                  <FiExternalLink size={13} aria-hidden="true" />
                </a>
              </li>
            </ul>
          </div>
          <div>
            <h2 className="font-heading text-xl font-bold text-[var(--ink)]">Related HelloMacha guides</h2>
            <div className="mt-4 space-y-2.5">
              <Link href="/emergency-fund-how-much-do-you-need" className="group flex items-center justify-between rounded-lg border border-[var(--line)] bg-[var(--surface)] px-4 py-3 text-sm font-semibold text-[var(--ink)] transition hover:border-[var(--brand-red)]/60 hover:text-[var(--brand-red)]">
                <span>Emergency Fund: How Much Cash Buffer You Actually Need</span>
                <FiArrowRight size={14} className="shrink-0 text-[var(--brand-red)]" aria-hidden="true" />
              </Link>
              <Link href="/save-money-on-a-tight-budget-start-with-100" className="group flex items-center justify-between rounded-lg border border-[var(--line)] bg-[var(--surface)] px-4 py-3 text-sm font-semibold text-[var(--ink)] transition hover:border-[var(--brand-red)]/60 hover:text-[var(--brand-red)]">
                <span>Save Money on a Tight Budget: Start With Just ₹100</span>
                <FiArrowRight size={14} className="shrink-0 text-[var(--brand-red)]" aria-hidden="true" />
              </Link>
              <Link href="/tax-on-fd-interest-india-rules-2026" className="group flex items-center justify-between rounded-lg border border-[var(--line)] bg-[var(--surface)] px-4 py-3 text-sm font-semibold text-[var(--ink)] transition hover:border-[var(--brand-red)]/60 hover:text-[var(--brand-red)]">
                <span>Tax on FD Interest in India: Slabs, Form 121 &amp; DICGC Rules</span>
                <FiArrowRight size={14} className="shrink-0 text-[var(--brand-red)]" aria-hidden="true" />
              </Link>
            </div>
          </div>
        </section>

        <section className="py-8">
          <h2 className="font-heading text-2xl font-bold text-[var(--ink)]">Frequently asked questions about Emergency Fund Calculator</h2>
          <div className="mt-5 grid gap-5 md:grid-cols-2 text-sm leading-relaxed text-[var(--muted)]">
            {faqs.map((faq) => (
              <div key={faq.question}>
                <h3 className="text-base font-semibold text-[var(--ink)]">{faq.question}</h3>
                <p className="mt-1.5">{faq.answer}</p>
              </div>
            ))}
          </div>
        </section>
      </article>

      <p className="mt-4 text-sm text-[var(--muted)]">
        Explore more tools <FiArrowRight className="inline text-[var(--brand-red)]" size={14} /> from the{' '}
        <Link href="/financial-calculators" className="font-semibold text-[var(--brand-red)] hover:underline">Financial Calculators section</Link>.
      </p>
    </div>
  )
}
