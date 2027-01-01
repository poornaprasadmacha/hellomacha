import type { CalculatorDefinition } from './calculatorData'
import {
  annualContributionFutureValue,
  calculateEmi,
  compareRentAndBuy,
  delayedMonthlyFutureValue,
  monthlyCompoundValue,
  monthlyFutureValue,
  projectSystematicWithdrawal,
  recurringDepositMaturity,
  stepUpSipFutureValue,
} from './calculatorMath'

export interface CalculatorFormulaGuide {
  expression: string
  variables: Array<{ symbol: string; meaning: string }>
  explanation: string
}

export interface CalculatorProjectionTable {
  title: string
  subtitle: string
  columns: string[]
  rows: string[][]
  caption: string
}

export interface CalculatorResultShare {
  primaryLabel: string
  primarySharePct: number
  secondaryLabel: string
  secondarySharePct: number
}

export interface CalculatorEditorialGuide {
  intro: string
  steps: string[]
  rulesAndBenchmarks: Array<{ heading: string; body: string }>
  example: { scenario: string; math: string; takeaway: string }
  mistakes: string[]
}

export interface CalculatorExtendedGuide {
  checklistTitle: string
  checklistItems: Array<{ label: string; detail: string }>
  comparisonTitle: string
  comparisonItems: Array<{ option: string; summary: string; bestFor: string }>
}

function fmtMoney(value: number, currency: 'INR' | 'USD' = 'INR'): string {
  if (!Number.isFinite(value)) return '-'
  return new Intl.NumberFormat(currency === 'USD' ? 'en-US' : 'en-IN', {
    style: 'currency',
    currency,
    maximumFractionDigits: 0,
  }).format(value)
}

function fmtNum(value: number, suffix = ''): string {
  if (!Number.isFinite(value)) return '-'
  return `${value.toLocaleString('en-IN', { maximumFractionDigits: 2 })}${suffix}`
}

function num(values: Record<string, number>, key: string, fallback = 0): number {
  const v = values[key]
  return Number.isFinite(v) ? v : fallback
}

function buildMilestoneYears(totalYears: number): number[] {
  const capped = Math.max(1, Math.min(40, Math.round(totalYears)))
  const base = [1, 3, 5, 10, 15, 20, 25, 30].filter((y) => y < capped)
  const list = [...base, capped]
  return Array.from(new Set(list)).slice(-6)
}

export function getCalculatorFormula(calculator: CalculatorDefinition): CalculatorFormulaGuide {
  const bySlug: Record<string, CalculatorFormulaGuide> = {
    sip: {
      expression: 'FV = P × [((1 + i)^n − 1) / i]',
      variables: [
        { symbol: 'FV', meaning: 'Estimated future corpus at the end of the SIP tenure' },
        { symbol: 'P', meaning: 'Monthly SIP contribution amount' },
        { symbol: 'i', meaning: 'Monthly rate of return (annual expected return ÷ 12 ÷ 100)' },
        { symbol: 'n', meaning: 'Total number of monthly instalments (years × 12)' },
      ],
      explanation:
        'Each monthly instalment compounds for its remaining holding period, which is why extending tenure by 5 years expands total gains disproportionately.',
    },
    'step-up-sip': {
      expression: 'FV = Σ [P × (1 + g)^(year − 1) × compounding factor]',
      variables: [
        { symbol: 'P', meaning: 'Starting monthly SIP amount in year 1' },
        { symbol: 'g', meaning: 'Annual percentage step-up added every 12 months' },
        { symbol: 'i', meaning: 'Expected monthly return rate (annual rate ÷ 12 ÷ 100)' },
        { symbol: 'n', meaning: 'Total months invested across the tenure' },
      ],
      explanation:
        'Increasing your SIP alongside salary increments lowers dependence on a huge starting ticket size while accelerating corpus growth in later years.',
    },
    'delay-cost': {
      expression: 'Cost of Delay = FV(start today) − FV(start after d years)',
      variables: [
        { symbol: 'd', meaning: 'Delay period in years before starting the monthly SIP' },
        { symbol: 'P', meaning: 'Monthly SIP invested for the remaining (T − d) years' },
        { symbol: 'T', meaning: 'Total target horizon from today' },
      ],
      explanation:
        'Delaying removes the longest-compounding early instalments rather than the final ones, making postponed goals significantly costlier to fund.',
    },
    'target-amount': {
      expression: 'P = Target ÷ [((1 + i)^n − 1) / i]',
      variables: [
        { symbol: 'Target', meaning: 'Desired maturity goal corpus in today’s entered currency' },
        { symbol: 'P', meaning: 'Required monthly SIP contribution' },
        { symbol: 'i', meaning: 'Expected monthly rate of return' },
        { symbol: 'n', meaning: 'Number of monthly SIP instalments (years × 12)' },
      ],
      explanation:
        'Solving the standard SIP equation backwards converts a vague future rupee goal into an actionable monthly debit budget.',
    },
    'child-education': {
      expression: 'Future Fee = Cost₀ × (1 + inf)^T  →  Required SIP from Future Fee',
      variables: [
        { symbol: 'Cost₀', meaning: 'Current annual or total degree cost today' },
        { symbol: 'inf', meaning: 'Education inflation rate per year' },
        { symbol: 'T', meaning: 'Years left until college admission' },
      ],
      explanation:
        'Education fees often rise faster than general CPI; inflating the goal first ensures your target corpus pays actual future tuition without education debt.',
    },
    retirement: {
      expression: 'Annual Need(T) = 12 × Exp₀ × (1 + inf)^T  →  Corpus ≈ 25 × Annual Need(T)',
      variables: [
        { symbol: 'Exp₀', meaning: 'Current monthly household living expenses' },
        { symbol: 'inf', meaning: 'Expected annual consumer inflation until retirement' },
        { symbol: 'T', meaning: 'Years remaining before retirement begins' },
      ],
      explanation:
        'Using an inflation-adjusted expense baseline plus a 25× corpus rule gives an early anchor before layering EPF, NPS, or pension streams.',
    },
    swp: {
      expression: 'B(m) = B(m − 1) × (1 + r/12) − W',
      variables: [
        { symbol: 'B(m)', meaning: 'Remaining portfolio value after month m withdrawal' },
        { symbol: 'W', meaning: 'Fixed monthly SWP payout redeemed from the corpus' },
        { symbol: 'r', meaning: 'Annual expected portfolio return during retirement' },
      ],
      explanation:
        'As long as monthly portfolio returns stay near or above withdrawals, capital depletes slowly; steep early market drops speed up principal drawdown.',
    },
    'fixed-monthly-withdrawal': {
      expression: 'W = Corpus × [i × (1 + i)^n] ÷ [(1 + i)^n − 1]',
      variables: [
        { symbol: 'Corpus', meaning: 'Starting retirement or lump-sum balance' },
        { symbol: 'i', meaning: 'Monthly portfolio return rate (annual rate ÷ 12 ÷ 100)' },
        { symbol: 'n', meaning: 'Total withdrawal months (years × 12)' },
      ],
      explanation:
        'This amortization-style formula calculates the maximum steady monthly cash flow that exhausts both principal and interest smoothly by year N.',
    },
    'sip-emi': {
      expression: 'Monthly Outflow = Loan EMI + Monthly SIP  |  Net End Position = SIP FV − Loan Principal',
      variables: [
        { symbol: 'EMI', meaning: 'Fixed monthly repayment calculated on loan balance' },
        { symbol: 'SIP', meaning: 'Parallel monthly investment running for the same duration' },
      ],
      explanation:
        'Comparing loan interest outflow against disciplined parallel SIP growth shows when prepaying expensive debt beats investing surplus cash.',
    },
    lumpsum: {
      expression: 'FV = P × (1 + r / 12)^(12 × t)',
      variables: [
        { symbol: 'P', meaning: 'Initial one-time capital deployed upfront' },
        { symbol: 'r', meaning: 'Expected annual return rate (decimal)' },
        { symbol: 't', meaning: 'Holding period in years' },
      ],
      explanation:
        'Every rupee works from day one in a lumpsum deposit, making return stability and entry valuation more sensitive than staggered monthly SIPs.',
    },
    inflation: {
      expression: 'Future Price = Amount × (1 + inf)^t  |  Purchasing Power Today = Amount ÷ (1 + inf)^t',
      variables: [
        { symbol: 'Amount', meaning: 'Current rupee value or goal estimate' },
        { symbol: 'inf', meaning: 'Annual inflation rate assumed' },
        { symbol: 't', meaning: 'Time horizon in years' },
      ],
      explanation:
        'Even 6% annual inflation cuts money’s buying power roughly in half every 12 years, which is why long-term cash reserves lose real value.',
    },
    cagr: {
      expression: 'CAGR = [(Ending Value ÷ Beginning Value)^(1 / n)] − 1',
      variables: [
        { symbol: 'Beginning Value', meaning: 'Initial portfolio value or purchase price' },
        { symbol: 'Ending Value', meaning: 'Final portfolio value or redemption proceeds' },
        { symbol: 'n', meaning: 'Holding period in years' },
      ],
      explanation:
        'CAGR smooths interim market volatility into a constant yearly growth rate so mutual funds, gold, and property can be compared fairly.',
    },
    'fixed-deposit': {
      expression: 'A = P × (1 + r / 4)^(4 × t)',
      variables: [
        { symbol: 'P', meaning: 'Initial bank Fixed Deposit principal' },
        { symbol: 'r', meaning: 'Nominal annual FD interest rate (decimal)' },
        { symbol: 't', meaning: 'Deposit tenure in years (quarterly compounding in Indian banks)' },
      ],
      explanation:
        'Indian bank FDs generally compound quarterly (n = 4), producing a slightly higher effective annual yield than the headline coupon rate before taxes.',
    },
    ppf: {
      expression: 'M = Σ [(Balance + Annual Deposit) × (1 + r)] for 15 years',
      variables: [
        { symbol: 'Annual Deposit', meaning: 'Yearly PPF contribution (₹500 to ₹1,50,000 cap)' },
        { symbol: 'r', meaning: 'Government-notified annual PPF interest rate (currently 7.1%)' },
      ],
      explanation:
        'PPF calculates interest monthly on the lowest balance between the 5th and end of the month and credits it once a year under EEE tax-free rules.',
    },
    nps: {
      expression: 'Total Corpus = Monthly NPS Contribution × [((1 + i)^n − 1) / i]  |  Annuity = 40% share',
      variables: [
        { symbol: 'i', meaning: 'Expected monthly return blended across Equity (E), Corporate (C), and Govt (G)' },
        { symbol: 'n', meaning: 'Months until age 60 retirement exit' },
      ],
      explanation:
        'Under standard NPS exit rules at age 60, up to 60% of the corpus can be withdrawn tax-free while at least 40% purchases an annuity pension plan.',
    },
    epf: {
      expression: 'EPF Balance = Σ [(Employee Share + Employer EPF Share) × monthly compounding at EPFO rate]',
      variables: [
        { symbol: 'Employee Share', meaning: '12% of Basic + DA contributed monthly' },
        { symbol: 'Employer EPF', meaning: '3.67% into EPF (remaining 8.33% capped goes to EPS)' },
        { symbol: 'r', meaning: 'Annual EPFO declared rate (8.25% benchmark)' },
      ],
      explanation:
        'EPF rewards long uninterrupted service with tax-free compounding up to ₹2.5 lakh annual employee contribution limit, provided accounts stay merged across job switches.',
    },
    'hra-calculator': {
      expression: 'Exempt HRA = min(Actual HRA Received, Metro/Non-Metro % of Basic, Rent Paid − 10% Basic)',
      variables: [
        { symbol: 'Basic', meaning: 'Annual Basic Salary + Dearness Allowance (if part of retirement benefits)' },
        { symbol: 'Rent − 10%', meaning: 'Annual rent paid minus 10% of annual basic pay' },
        { symbol: 'City Limit', meaning: '50% of Basic for Delhi, Mumbai, Kolkata, Chennai; 40% elsewhere' },
      ],
      explanation:
        'Under Section 10(13A) of the old tax regime, the lowest of the three statutory limits becomes exempt from taxable salary; the new tax regime does not allow HRA exemption.',
    },
    'ssy-calculator': {
      expression: 'SSY Maturity (21 yrs) = Annual Deposits (15 yrs) × (1 + r)^t + 6 yrs Pure Compounding',
      variables: [
        { symbol: 'Annual', meaning: 'Yearly deposit up to ₹1.5 lakh for the first 15 years only' },
        { symbol: 'r', meaning: 'Notified Sukanya Samriddhi rate (currently 8.2% p.a.)' },
      ],
      explanation:
        'You contribute only in years 1 through 15 while the account continues earning full tax-free EEE interest all the way to maturity at year 21.',
    },
    'scss-calculator': {
      expression: 'Quarterly Interest = P × (r / 4)  |  Total Interest = Quarterly Interest × 4 × Years',
      variables: [
        { symbol: 'P', meaning: 'Senior Citizen Savings Scheme lump sum (max ₹30 lakh per individual)' },
        { symbol: 'r', meaning: 'Annual notified SCSS rate (currently 8.2% p.a.)' },
      ],
      explanation:
        'SCSS pays steady quarterly interest directly into the linked bank account rather than compounding inside the deposit, making cash-flow budgeting predictable.',
    },
    'post-office-mis-calculator': {
      expression: 'Monthly Income = (Principal × Annual Rate) ÷ 12',
      variables: [
        { symbol: 'Principal', meaning: 'Deposit amount (capped at ₹9L single / ₹15L joint account)' },
        { symbol: 'Annual Rate', meaning: 'Notified Post Office MIS rate (currently 7.4% p.a.)' },
      ],
      explanation:
        'POMIS pays fixed monthly simple interest straight to your savings account over a 5-year lock-in period and returns 100% principal at maturity.',
    },
    'gratuity-calculator': {
      expression: 'Gratuity = (15 × Last Drawn Salary × Completed Years of Service) ÷ 26',
      variables: [
        { symbol: 'Last Drawn Salary', meaning: 'Monthly Basic Salary + Dearness Allowance' },
        { symbol: 'Service Years', meaning: 'Completed years (rounded up if extra months ≥ 6)' },
        { symbol: '26', meaning: 'Working days per month divisor under Payment of Gratuity Act' },
      ],
      explanation:
        'Covered employees who complete 5 years of continuous service receive 15 days of wages per year on a 26-day month convention, tax-exempt up to ₹20 lakh.',
    },
    'gst-calculator': {
      expression: 'Exclusive GST = Amount × (Rate ÷ 100)  |  Inclusive GST = Total × [Rate ÷ (100 + Rate)]',
      variables: [
        { symbol: 'Amount', meaning: 'Taxable base price before GST' },
        { symbol: 'Rate', meaning: 'Applicable GST slab (5%, 12%, 18%, or 28%)' },
      ],
      explanation:
        'B2B quotes normally add GST on top of taxable value, whereas MRP/B2C retail billing back-calculates embedded GST using Rate ÷ (100 + Rate).',
    },
    'tds-calculator': {
      expression: 'TDS Deducted = Gross Payment × (TDS Rate ÷ 100)  |  Net Payout = Gross − TDS',
      variables: [
        { symbol: 'Gross Payment', meaning: 'Invoice, salary component, rent, or interest credit before deduction' },
        { symbol: 'TDS Rate', meaning: 'Applicable section rate (1%–2% contractor, 10% professional/FD, 20% without PAN)' },
      ],
      explanation:
        'TDS is prepaid tax withheld at source and credited to your Form 26AS/AIS; final tax due depends on your total slab income when filing ITR.',
    },
    'pmay-calculator': {
      expression: 'Subsidized EMI = calculateEmi(Principal, Rate − Subsidy Credit, Tenure)',
      variables: [
        { symbol: 'Principal', meaning: 'Home loan amount considered under PMAY planning' },
        { symbol: 'Subsidy Rate', meaning: 'Effective interest reduction benefit modeled on eligible tranche' },
      ],
      explanation:
        'Under PMAY housing support, interest relief reduces the effective principal burden early on, cutting lifetime interest outflow over long tenures.',
    },
    'apy-calculator': {
      expression: 'Monthly Contribution f(Entry Age, Target Pension) → Guaranteed ₹1,000–₹5,000/mo at Age 60',
      variables: [
        { symbol: 'Entry Age', meaning: 'Subscriber age between 18 and 40 years (younger age lowers contribution)' },
        { symbol: 'Target Pension', meaning: 'Guaranteed monthly pension tier from age 60 onwards' },
      ],
      explanation:
        'Because compounding time shrinks sharply after age 30, joining Atal Pension Yojana in your 20s locks in a fraction of the monthly auto-debit cost.',
    },
    'fire-calculator': {
      expression: 'FIRE Target = [Monthly Expense × 12 × (1 + inf)^Years] ÷ Withdrawal Rate',
      variables: [
        { symbol: 'Years', meaning: 'Gap between current age and target retirement age' },
        { symbol: 'Withdrawal Rate', meaning: 'Safe annual withdrawal % (e.g. 3.5%–4% in India)' },
        { symbol: 'Coast FIRE', meaning: 'Corpus today needed to grow untouched until retirement age' },
      ],
      explanation:
        'In India where inflation averages 6%, using a 3.5%–4% withdrawal rate rather than aggressive rules keeps early retirement portfolios resilient across market cycles.',
    },
    'flat-vs-reducing-rate-calculator': {
      expression: 'Flat Interest = P × R_flat × t  |  Reducing Interest = (EMI × 12t) − P',
      variables: [
        { symbol: 'R_flat', meaning: 'Flat rate charged on the original principal throughout tenure' },
        { symbol: 'R_red', meaning: 'Reducing rate charged only on the shrinking monthly balance' },
      ],
      explanation:
        'A 7% flat car or personal loan actually costs roughly 12.5%–13% per year on a reducing-balance basis because you never pay interest on less than 100% principal.',
    },
    'stamp-duty-calculator': {
      expression: 'Total Govt Registration Outlay = (Property Value × Stamp Duty %) + Registration Fees',
      variables: [
        { symbol: 'Property Value', meaning: 'Higher of agreement value or local circle/ready-reckoner rate' },
        { symbol: 'Duty Rate', meaning: 'State stamp duty rate (often 4%–8%, with rebates for women buyers in many states)' },
      ],
      explanation:
        'Stamp duty and registration must be paid upfront from own savings because Indian home loans generally exclude registration taxes from the financed principal.',
    },
    'capital-gains-calculator': {
      expression: 'Taxable Gain = Sale Proceeds − Purchase Cost − Selling Costs  |  Tax = Gain × Rate%',
      variables: [
        { symbol: 'Sale Proceeds', meaning: 'Gross sale consideration received for the asset' },
        { symbol: 'Purchase Cost', meaning: 'Original acquisition cost (or indexed/FMV cost if eligible)' },
      ],
      explanation:
        'Under Indian tax rules, listed equity LTCG above ₹1.25 lakh attracts 12.5%, equity STCG attracts 20%, and debt/FD gains follow slab taxation.',
    },
  }

  if (bySlug[calculator.slug]) {
    return bySlug[calculator.slug]
  }

  // Formula-family defaults for remaining slugs
  const byFormula: Record<string, CalculatorFormulaGuide> = {
    loan: {
      expression: 'EMI = [P × r × (1 + r)^n] ÷ [(1 + r)^n − 1]',
      variables: [
        { symbol: 'P', meaning: 'Net loan principal borrowed after down payment' },
        { symbol: 'r', meaning: 'Monthly interest rate (annual rate ÷ 12 ÷ 100)' },
        { symbol: 'n', meaning: 'Total monthly EMIs (loan years × 12)' },
      ],
      explanation:
        'Early EMIs pay mostly interest while later EMIs retire principal faster - making early partial prepayments highly effective at cutting total interest.',
    },
    rd: {
      expression: 'M = Monthly Deposit × Quarterly Compounding Factor over (n × 4) quarters',
      variables: [
        { symbol: 'Monthly Deposit', meaning: 'Fixed monthly bank RD instalment' },
        { symbol: 'Rate', meaning: 'Annual RD interest rate compounded quarterly' },
      ],
      explanation:
        'Indian bank RDs compound quarterly rather than monthly, and interest earned above ₹50,000/yr (₹1L seniors) triggers standard bank TDS rules.',
    },
    'house-affordability': {
      expression: 'Max Safe EMI ≈ 40% Net Monthly Income − Existing EMIs  →  Max Loan from EMI',
      variables: [
        { symbol: 'Income', meaning: 'Monthly take-home household income' },
        { symbol: 'Down Payment', meaning: 'Upfront cash available (banks typically lend 75%–85% LTV)' },
      ],
      explanation:
        'Keeping all EMIs combined below 35%–40% of net pay protects cash flow against rate resets, maintenance fees, and emergencies.',
    },
    'debt-to-income': {
      expression: 'DTI (%) = (Total Monthly Debt EMIs ÷ Gross Monthly Income) × 100',
      variables: [
        { symbol: 'Debt EMIs', meaning: 'Sum of home, car, personal loan EMIs and credit card dues' },
        { symbol: 'Income', meaning: 'Gross or verifiable monthly income considered by lenders' },
      ],
      explanation:
        'Banks prefer DTI under 35%–40% before approving fresh home loans; crossing 50% raises rejection risk or forces smaller loan eligibility.',
    },
    'down-payment': {
      expression: 'Target Corpus = Property Price × Down Payment %  |  Months = Target ÷ Monthly Saving',
      variables: [
        { symbol: 'Down Payment %', meaning: 'RBI LTV norms typically require 10%–25% own contribution plus stamp duty' },
      ],
      explanation:
        'Budgeting registration and stamp duty separately from the 20% builder down payment prevents last-minute personal loan top-ups.',
    },
    'rent-vs-buy': {
      expression: 'Net Buy Position = Property Value − Loan Balance − Cumulative Costs vs Invested Down Payment + Saved Rent Difference',
      variables: [
        { symbol: 'Down Payment', meaning: 'Capital locked in home equity instead of compounding in mutual funds/FDs' },
        { symbol: 'Appreciation', meaning: 'Assumed annual property growth net of maintenance & society dues' },
      ],
      explanation:
        'In Indian metros where gross rental yields hover around 2.7%–4.8%, holding for at least 7–10+ years is usually needed for buying to beat disciplined renting.',
    },
    'auto-loan-emi': {
      expression: 'Loan = On-Road Price − Down Payment  |  EMI = Loan × r(1+r)^n ÷ ((1+r)^n − 1)',
      variables: [
        { symbol: 'Down Payment', meaning: 'Upfront cash (20%+ prevents negative equity on depreciating cars)' },
      ],
      explanation:
        'Vehicles lose value while loan interest compounds daily; keeping tenure ≤ 4 years prevents overpaying on a depreciating asset.',
    },
    'net-worth': {
      expression: 'Net Worth = Total Financial & Real Assets − Total Outstanding Liabilities',
      variables: [
        { symbol: 'Assets', meaning: 'Cash, bank balances, mutual funds, EPF/PPF, gold, real estate' },
        { symbol: 'Liabilities', meaning: 'Home loan principal, personal/auto loans, credit card balances' },
      ],
      explanation:
        'Tracking net worth quarterly reveals whether EMI payoffs and investments are lifting real wealth rather than just lifestyle cash flow.',
    },
    'bond-yield': {
      expression: 'Approx YTM ≈ [C + (F − P) / n] ÷ [(F + P) / 2]',
      variables: [
        { symbol: 'C', meaning: 'Annual coupon payout (Face Value × Coupon Rate)' },
        { symbol: 'F / P', meaning: 'Face value at maturity vs current market purchase price' },
      ],
      explanation:
        'When a bond trades below face value, Yield to Maturity exceeds coupon rate because you earn both periodic coupons and par gain at maturity.',
    },
    'compound-interest': {
      expression: 'A = P × (1 + r / k)^(k × t)',
      variables: [
        { symbol: 'k', meaning: 'Compounding frequency per year (12 monthly, 4 quarterly, 1 yearly)' },
        { symbol: 't', meaning: 'Total investment duration in years' },
      ],
      explanation:
        'Higher compounding frequency earns interest on previously credited interest faster, creating a noticeable gap over 10–20 year spans.',
    },
    'present-value': {
      expression: 'PV = FV ÷ (1 + r)^t',
      variables: [
        { symbol: 'FV', meaning: 'Future cash flow or goal target amount' },
        { symbol: 'r', meaning: 'Annual discount rate or opportunity cost of capital' },
      ],
      explanation:
        'Discounting future rupees back to today tests whether a guaranteed payout 15 years ahead actually beats investing the cash right now.',
    },
    'annuity-payout': {
      expression: 'Monthly Payout = Corpus × [i × (1 + i)^n] ÷ [(1 + i)^n − 1]',
      variables: [
        { symbol: 'Corpus', meaning: 'Retirement corpus or NPS annuity purchase price' },
        { symbol: 'n', meaning: 'Total payout months across the annuity duration' },
      ],
      explanation:
        'Annuities lock in certainty at the cost of inflation protection - always compare pre-tax guaranteed payouts against your post-tax expenses.',
    },
    'apr-calculator': {
      expression: 'True APR = Internal Rate equating Loan Proceeds (Loan − Fees) to Monthly EMI Stream',
      variables: [
        { symbol: 'Fees', meaning: 'Upfront processing fee, legal charges, and insurance deducted at disbursal' },
      ],
      explanation:
        'Adding upfront processing fees shrinks the net cash you receive while EMIs run on the full sanctioned principal, lifting true APR above the headline rate.',
    },
  }
  byFormula['home-loan-emi'] = byFormula.loan

  return (
    (calculator.formula ? byFormula[calculator.formula] : undefined) ??
    byFormula[calculator.slug] ?? {
      expression: 'Output = f(Principal, Rate, Tenure) computed under consistent compounding periods',
      variables: [
        { symbol: 'Principal', meaning: 'Starting investment, loan balance, or base income value' },
        { symbol: 'Rate / Years', meaning: 'Annual percentage rate and holding horizon entered above' },
      ],
      explanation: 'Adjust any variable above to isolate how rate sensitivity and duration shift total cost or return.',
    }
  )
}

export function buildCalculatorProjectionTable(
  calculator: CalculatorDefinition,
  values: Record<string, number>,
): CalculatorProjectionTable {
  const c = calculator.currency ?? 'INR'
  const slug = calculator.slug
  const f = calculator.formula

  if (slug === 'sip' || slug === 'sip-emi') {
    const monthly = Math.max(0, num(values, 'monthly', 5000))
    const rate = Math.max(0, num(values, 'rate', 12))
    const years = Math.max(1, num(values, 'years', 10))
    const milestones = buildMilestoneYears(years)
    return {
      title: `Year-by-Year ${calculator.title} Growth Schedule`,
      subtitle: `Live projection at ${fmtMoney(monthly, c)}/month and ${fmtNum(rate, '% p.a.')}`,
      columns: ['Milestone', 'Total Invested', 'Estimated Gains', 'Projected Value'],
      rows: milestones.map((yr) => {
        const val = monthlyFutureValue(monthly, rate, yr)
        const inv = monthly * yr * 12
        return [`Year ${yr}`, fmtMoney(inv, c), fmtMoney(Math.max(0, val - inv), c), fmtMoney(val, c)]
      }),
      caption: 'Calculated live using monthly compounding across your selected SIP horizon.',
    }
  }

  if (slug === 'step-up-sip') {
    const monthly = Math.max(0, num(values, 'monthly', 5000))
    const stepUp = Math.max(0, num(values, 'stepUp', 10))
    const rate = Math.max(0, num(values, 'rate', 12))
    const years = Math.max(1, num(values, 'years', 15))
    const milestones = buildMilestoneYears(years)
    return {
      title: 'Step-Up SIP vs Flat SIP Comparison Schedule',
      subtitle: `Live comparison adding ${fmtNum(stepUp, '%')} every year vs keeping SIP flat`,
      columns: ['Year', 'Flat SIP Value', 'Step-Up Invested', 'Step-Up Value'],
      rows: milestones.map((yr) => {
        const flat = monthlyFutureValue(monthly, rate, yr)
        const su = stepUpSipFutureValue(monthly, rate, yr, stepUp)
        return [`Year ${yr}`, fmtMoney(flat, c), fmtMoney(su.invested, c), fmtMoney(su.balance, c)]
      }),
      caption: 'Annual step-up begins from month 13 and lifts later-year compounding without straining Year 1 cash flow.',
    }
  }

  if (slug === 'delay-cost') {
    const monthly = Math.max(0, num(values, 'monthly', 10000))
    const rate = Math.max(0, num(values, 'rate', 12))
    const years = Math.max(5, num(values, 'years', 20))
    const delaySelected = Math.max(1, Math.round(num(values, 'delay', 3)))
    const delays = Array.from(new Set([0, 1, 3, delaySelected, 5, 7].filter((d) => d < years))).sort((a, b) => a - b)
    const zeroDelay = monthlyFutureValue(monthly, rate, years)
    return {
      title: 'Impact of Delaying Your SIP Start Date',
      subtitle: `Starting today vs postponing a ${fmtMoney(monthly, c)}/month SIP over a ${years}-year target`,
      columns: ['Delay Before Starting', 'Active SIP Years', 'Projected Value', 'Wealth Lost by Waiting'],
      rows: delays.slice(0, 6).map((d) => {
        const activeYears = Math.max(0, years - d)
        const val = d === 0 ? zeroDelay : delayedMonthlyFutureValue(monthly, rate, years, d)
        return [
          d === 0 ? 'Start Today (0 yrs)' : `Wait ${d} ${d === 1 ? 'year' : 'years'}`,
          `${activeYears} yrs`,
          fmtMoney(val, c),
          fmtMoney(Math.max(0, zeroDelay - val), c),
        ]
      }),
      caption: 'Waiting cuts the highest-compounding early years out of your investment window.',
    }
  }

  if (slug === 'target-amount' || slug === 'child-education' || slug === 'retirement') {
    const rate = Math.max(1, num(values, 'rate', 12))
    const years = Math.max(1, num(values, 'years', 15))
    let futureGoal = num(values, 'target', 5000000)
    if (slug === 'child-education') {
      const currentCost = num(values, 'currentCost', 1500000)
      const inf = num(values, 'inflation', 8)
      futureGoal = currentCost * Math.pow(1 + inf / 100, years)
    } else if (slug === 'retirement') {
      const monthlyExp = num(values, 'monthlyExpense', 50000)
      const inf = num(values, 'inflation', 6)
      futureGoal = monthlyExp * 12 * Math.pow(1 + inf / 100, years) * 25
    }
    const rates = [Math.max(4, rate - 2), rate, rate + 2]
    return {
      title: 'Required Monthly SIP Across Return Assumptions',
      subtitle: `Goal corpus modeled: ${fmtMoney(futureGoal, c)} over ${years} years`,
      columns: ['Return Scenario', 'Expected Return', 'Required Monthly SIP', 'Total Own Outflow'],
      rows: rates.map((r, idx) => {
        const factor = monthlyFutureValue(1, r, years)
        const sip = factor > 0 ? futureGoal / factor : 0
        const labels = ['Conservative', 'Your Base Plan', 'Optimistic']
        return [labels[idx], fmtNum(r, '% p.a.'), fmtMoney(sip, c), fmtMoney(sip * years * 12, c)]
      }),
      caption: 'Lower return assumptions demand higher monthly savings - always stress-test goals at conservative rates.',
    }
  }

  if (slug === 'swp' || slug === 'fixed-monthly-withdrawal' || slug === 'annuity-payout') {
    const corpus = Math.max(0, num(values, 'corpus', 5000000))
    const rate = Math.max(1, num(values, 'rate', 8))
    const years = Math.max(1, num(values, 'years', 20))
    if (slug === 'swp') {
      const monthly = Math.max(0, num(values, 'monthly', 30000))
      const stepYears = buildMilestoneYears(years)
      return {
        title: 'SWP Corpus Longevity & Estate Balance Schedule',
        subtitle: `Withdrawing ${fmtMoney(monthly, c)}/month from ${fmtMoney(corpus, c)} at ${fmtNum(rate, '% p.a.')}`,
        columns: ['Year', 'Cumulative Withdrawn', 'Remaining Corpus', 'Status'],
        rows: stepYears.map((yr) => {
          const proj = projectSystematicWithdrawal(corpus, monthly, rate, yr)
          return [
            `Year ${yr}`,
            fmtMoney(proj.totalWithdrawn, c),
            fmtMoney(Math.max(0, proj.remaining), c),
            proj.depletedAtMonth ? `Depleted (~${(proj.depletedAtMonth / 12).toFixed(1)}y)` : 'Active balance',
          ]
        }),
        caption: 'Assumes steady monthly return; real equity/hybrid portfolios experience sequence-of-returns risk.',
      }
    }
    const rates = [Math.max(3, rate - 1.5), rate, rate + 1.5]
    return {
      title: 'Monthly Payout Sensitivity by Portfolio Return',
      subtitle: `Starting balance ${fmtMoney(corpus, c)} depleted evenly over ${years} years`,
      columns: ['Scenario', 'Annual Yield', 'Monthly Payout', 'Total Lifetime Payout'],
      rows: rates.map((r, idx) => {
        const w = calculateEmi(corpus, r, years)
        const labels = ['Conservative', 'Selected Rate', 'Optimistic']
        return [labels[idx], fmtNum(r, '% p.a.'), fmtMoney(w, c), fmtMoney(w * years * 12, c)]
      }),
      caption: 'Shows maximum level monthly payout sustainable over the full tenure before reaching zero.',
    }
  }

  if (slug === 'lumpsum' || slug === 'fixed-deposit' || slug === 'compound-interest') {
    const principal = Math.max(0, num(values, 'principal', 500000))
    const rate = Math.max(0, num(values, 'rate', 7.5))
    const years = Math.max(1, num(values, 'years', 10))
    const k = slug === 'fixed-deposit' ? 4 : slug === 'compound-interest' ? Math.max(1, Math.round(num(values, 'compounding', 4))) : 12
    const milestones = buildMilestoneYears(years)
    return {
      title: `${calculator.title} Maturity Growth Table`,
      subtitle: `${fmtMoney(principal, c)} compounded ${k === 4 ? 'quarterly' : k === 12 ? 'monthly' : `${k}× yearly`} at ${fmtNum(rate, '% p.a.')}`,
      columns: ['Year', 'Starting Principal', 'Interest Earned', 'Maturity Value'],
      rows: milestones.map((yr) => {
        const maturity = principal * Math.pow(1 + rate / 100 / k, k * yr)
        return [`Year ${yr}`, fmtMoney(principal, c), fmtMoney(maturity - principal, c), fmtMoney(maturity, c)]
      }),
      caption: 'Gross pre-tax projection. FD interest in India is taxable annually at your income slab rate.',
    }
  }

  if (slug === 'ppf' || slug === 'ssy-calculator') {
    const annual = Math.max(0, num(values, 'annual', 150000))
    const rate = Math.max(0, num(values, 'rate', slug === 'ssy-calculator' ? 8.2 : 7.1))
    const years = Math.max(1, num(values, 'years', slug === 'ssy-calculator' ? 21 : 15))
    const contribYears = slug === 'ssy-calculator' ? Math.min(years, Math.max(1, num(values, 'contributionYears', 15))) : years
    const milestones = buildMilestoneYears(years)
    return {
      title: `${calculator.title} Year-by-Year Milestone Table`,
      subtitle: `${fmtMoney(annual, c)}/year deposited at ${fmtNum(rate, '% p.a.')}`,
      columns: ['Year', 'Total Deposited', 'Tax-Free Interest', 'Account Balance'],
      rows: milestones.map((yr) => {
        let bal = 0
        let dep = 0
        for (let y = 1; y <= yr; y += 1) {
          const add = y <= contribYears ? annual : 0
          dep += add
          bal = (bal + add) * (1 + rate / 100)
        }
        return [`Year ${yr}`, fmtMoney(dep, c), fmtMoney(Math.max(0, bal - dep), c), fmtMoney(bal, c)]
      }),
      caption: 'Both PPF and Sukanya Samriddhi carry Exempt-Exempt-Exempt (EEE) status up to the ₹1.5L/yr cap.',
    }
  }

  if (slug === 'nps' || slug === 'epf' || slug === 'rd-calculator') {
    const monthly =
      slug === 'epf'
        ? Math.max(0, num(values, 'employeeMonthly', 4500) + num(values, 'employerMonthly', 1800))
        : Math.max(0, num(values, 'monthly', 10000))
    const rate = Math.max(0, num(values, 'rate', slug === 'epf' ? 8.25 : slug === 'rd-calculator' ? 7 : 10))
    const years = Math.max(1, num(values, 'years', slug === 'rd-calculator' ? 5 : 20))
    const milestones = buildMilestoneYears(years)
    return {
      title: `${calculator.title} Growth Schedule`,
      subtitle: `${fmtMoney(monthly, c)}/month at ${fmtNum(rate, '% p.a.')}`,
      columns: ['Year', 'Cumulative Contribution', 'Interest / Gains', 'Projected Balance'],
      rows: milestones.map((yr) => {
        const val =
          slug === 'rd-calculator'
            ? recurringDepositMaturity(monthly, rate, yr)
            : monthlyFutureValue(monthly, rate, yr)
        const inv = monthly * yr * 12
        return [`Year ${yr}`, fmtMoney(inv, c), fmtMoney(Math.max(0, val - inv), c), fmtMoney(val, c)]
      }),
      caption:
        slug === 'nps'
          ? 'At age 60, up to 60% NPS corpus is tax-free withdrawal while 40% purchases a retirement annuity.'
          : 'Compounded schedule using your selected monthly contribution and annual yield.',
    }
  }

  if (f === 'loan' || slug === 'home-loan-emi' || slug === 'pmay-calculator' || slug === 'flat-vs-reducing-rate-calculator') {
    const principal = Math.max(1000, num(values, 'principal', 3500000))
    const rate =
      slug === 'pmay-calculator'
        ? Math.max(0, 8.5 - num(values, 'subsidyRate', 4))
        : slug === 'flat-vs-reducing-rate-calculator'
          ? Math.max(0, num(values, 'reducingRate', 12))
          : Math.max(0, num(values, 'rate', 8.75))
    const years = Math.max(1, Math.round(num(values, 'years', slug === 'personal-loan-calculator' ? 4 : 20)))
    if (slug === 'flat-vs-reducing-rate-calculator') {
      const flatRate = Math.max(0, num(values, 'flatRate', 7))
      const flatTotalInt = principal * (flatRate / 100) * years
      const flatEmi = (principal + flatTotalInt) / (years * 12)
      const redEmi = calculateEmi(principal, rate, years)
      const redTotalInt = redEmi * years * 12 - principal
      return {
        title: 'Flat Rate vs Reducing-Balance Loan Cost Comparison',
        subtitle: `Comparing quotes on a ${fmtMoney(principal, c)} loan over ${years} years`,
        columns: ['Method', 'Quoted Rate', 'Monthly EMI', 'Total Interest Paid'],
        rows: [
          ['Flat-Rate Loan', `${flatRate.toFixed(2)}% flat`, fmtMoney(flatEmi, c), fmtMoney(flatTotalInt, c)],
          ['Reducing-Balance Loan', `${rate.toFixed(2)}% p.a.`, fmtMoney(redEmi, c), fmtMoney(redTotalInt, c)],
        ],
        caption: 'Always compare total interest paid - a lower flat rate often charges more interest than a higher reducing rate.',
      }
    }
    const tenureOptions = Array.from(
      new Set([Math.max(1, years - 5), years, Math.min(30, years + 5)].filter((y) => y > 0)),
    )
    if (tenureOptions.length < 3) {
      tenureOptions.push(Math.min(30, years + 3))
    }
    return {
      title: `Tenure Comparison for Your ${calculator.title}`,
      subtitle: `How changing loan tenure shifts EMI and lifetime interest on ${fmtMoney(principal, c)} at ${fmtNum(rate, '% p.a.')}`,
      columns: ['Loan Tenure', 'Monthly EMI', 'Total Interest Cost', 'Total Repayment'],
      rows: tenureOptions.map((y) => {
        const emi = calculateEmi(principal, rate, y)
        const total = emi * y * 12
        return [y === years ? `${y} yrs (Selected)` : `${y} yrs`, fmtMoney(emi, c), fmtMoney(Math.max(0, total - principal), c), fmtMoney(total, c)]
      }),
      caption: 'Shorter tenures raise monthly EMI slightly but slash cumulative interest dramatically.',
    }
  }

  if (slug === 'auto-loan-emi' || slug === 'apr-calculator') {
    const principal =
      slug === 'auto-loan-emi'
        ? Math.max(0, num(values, 'carPrice', 1200000) - num(values, 'downPayment', 250000))
        : Math.max(0, num(values, 'loanAmount', 1000000))
    const rate = Math.max(0, num(values, slug === 'apr-calculator' ? 'interestRate' : 'rate', 9.5))
    const years = Math.max(1, Math.round(num(values, 'years', 5)))
    const options = Array.from(new Set([Math.max(1, years - 2), years, years + 2]))
    return {
      title: `${calculator.title} Tenure & Interest Breakdown`,
      subtitle: `Financed principal: ${fmtMoney(principal, c)} at ${fmtNum(rate, '% p.a.')}`,
      columns: ['Tenure', 'Monthly EMI', 'Total Interest', 'Total Paid'],
      rows: options.map((y) => {
        const emi = calculateEmi(principal, rate, y)
        const total = emi * y * 12
        return [y === years ? `${y} yrs (Selected)` : `${y} yrs`, fmtMoney(emi, c), fmtMoney(Math.max(0, total - principal), c), fmtMoney(total, c)]
      }),
      caption: 'Includes financed principal and interest; remember insurance, processing fees, and resale depreciation separately.',
    }
  }

  if (slug === 'hra-calculator') {
    const basic = Math.max(0, num(values, 'basic', 600000))
    const hraReceived = Math.max(0, num(values, 'hraReceived', 240000))
    const annualRent = Math.max(0, num(values, 'annualRent', 300000))
    const rentMinus10 = Math.max(0, annualRent - 0.1 * basic)
    const metroCap = 0.5 * basic
    const nonMetroCap = 0.4 * basic
    const metroExempt = Math.max(0, Math.min(hraReceived, rentMinus10, metroCap))
    const nonMetroExempt = Math.max(0, Math.min(hraReceived, rentMinus10, nonMetroCap))
    return {
      title: 'Section 10(13A) HRA Limit Comparison: Metro vs Non-Metro',
      subtitle: `Live calculation on ${fmtMoney(basic, c)} annual Basic Pay and ${fmtMoney(annualRent, c)} annual rent`,
      columns: ['Statutory Limit Rule', 'Metro City (50%)', 'Non-Metro City (40%)'],
      rows: [
        ['1. Actual HRA Received', fmtMoney(hraReceived, c), fmtMoney(hraReceived, c)],
        ['2. % of Basic Salary Cap', fmtMoney(metroCap, c), fmtMoney(nonMetroCap, c)],
        ['3. Rent Paid Minus 10% Basic', fmtMoney(rentMinus10, c), fmtMoney(rentMinus10, c)],
        ['Exempt HRA (Lowest of 3)', fmtMoney(metroExempt, c), fmtMoney(nonMetroExempt, c)],
        ['Taxable HRA Portion', fmtMoney(Math.max(0, hraReceived - metroExempt), c), fmtMoney(Math.max(0, hraReceived - nonMetroExempt), c)],
      ],
      caption: 'HRA exemption applies only under the Old Tax Regime; New Regime removes Section 10(13A).',
    }
  }

  if (slug === 'gst-calculator') {
    const amount = Math.max(0, num(values, 'amount', 10000))
    const slabs = [5, 12, 18, 28]
    return {
      title: 'India GST Slab Comparison (Exclusive vs Inclusive)',
      subtitle: `Live tax math across standard Indian GST slabs on ${fmtMoney(amount, c)}`,
      columns: ['GST Slab', 'Add GST (Exclusive Total)', 'Extract GST (Inclusive Split)', 'CGST / SGST Each'],
      rows: slabs.map((s) => {
        const addTax = (amount * s) / 100
        const incTax = (amount * s) / (100 + s)
        return [
          `${s}% GST`,
          `${fmtMoney(amount + addTax, c)} (+${fmtMoney(addTax, c)})`,
          `${fmtMoney(amount - incTax, c)} + ${fmtMoney(incTax, c)} tax`,
          `${fmtMoney(addTax / 2, c)}`,
        ]
      }),
      caption: 'Intra-state supplies split GST evenly into CGST and SGST; inter-state billing uses combined IGST.',
    }
  }

  if (slug === 'tds-calculator') {
    const payment = Math.max(0, num(values, 'payment', 100000))
    const selectedRate = Math.max(0, num(values, 'taxRate', 10))
    const scenarios = [
      { label: '1% (Individual Contractor / 194C)', rate: 1 },
      { label: '2% (Company Contractor / Rent Plant)', rate: 2 },
      { label: '10% (Professional Fees / FD Interest)', rate: 10 },
      { label: '20% (No PAN Submitted)', rate: 20 },
    ]
    if (![1, 2, 10, 20].includes(selectedRate)) {
      scenarios.unshift({ label: `Selected Rate (${selectedRate}%)`, rate: selectedRate })
    }
    return {
      title: 'TDS Deduction Scenarios Across Common Indian Sections',
      subtitle: `Applied to gross invoice or interest payment of ${fmtMoney(payment, c)}`,
      columns: ['TDS Category', 'Rate', 'TDS Withheld', 'Net Cash Received'],
      rows: scenarios.map((sc) => {
        const tds = (payment * sc.rate) / 100
        return [sc.label, `${sc.rate}%`, fmtMoney(tds, c), fmtMoney(payment - tds, c)]
      }),
      caption: 'Verify deducted TDS inside Form 26AS / AIS on the Income Tax portal before filing your ITR.',
    }
  }

  if (slug === 'gratuity-calculator') {
    const salary = Math.max(0, num(values, 'salary', 60000))
    const selectedYears = Math.max(1, Math.round(num(values, 'serviceYears', 7)))
    const yearList = Array.from(new Set([5, selectedYears, 10, 15, 20])).sort((a, b) => a - b)
    return {
      title: 'Statutory Gratuity Payout by Service Tenure',
      subtitle: `Using the Payment of Gratuity Act 15/26 formula on ${fmtMoney(salary, c)} Basic + DA`,
      columns: ['Completed Tenure', 'Eligibility Status', 'Calculated Gratuity', 'Tax Status (Up to ₹20L)'],
      rows: yearList.map((yr) => {
        const amount = (15 * salary * yr) / 26
        return [
          yr === selectedYears ? `${yr} yrs (Selected)` : `${yr} yrs`,
          yr >= 5 ? 'Eligible' : 'Below 5-yr rule',
          fmtMoney(amount, c),
          amount <= 2000000 ? 'Tax Exempt' : `₹20L exempt; ${fmtMoney(amount - 2000000, c)} taxable`,
        ]
      }),
      caption: 'Statutory exemption ceiling for private employees is ₹20 lakh aggregate across lifetime employment.',
    }
  }

  if (slug === 'scss-calculator' || slug === 'post-office-mis-calculator') {
    const isScss = slug === 'scss-calculator'
    const principal = Math.max(0, num(values, 'principal', isScss ? 1500000 : 900000))
    const rate = Math.max(0, num(values, 'rate', isScss ? 8.2 : 7.4))
    const tiers = isScss ? [500000, 1000000, principal, 3000000] : [300000, 500000, principal, 1500000]
    const uniqueTiers = Array.from(new Set(tiers)).sort((a, b) => a - b)
    return {
      title: `${calculator.title} Deposit Tier Payout Comparison`,
      subtitle: `Annual and periodic payout at ${fmtNum(rate, '% p.a.')}`,
      columns: ['Deposit Size', 'Monthly Equivalent', 'Quarterly Payout', 'Annual Interest'],
      rows: uniqueTiers.map((p) => {
        const annualInt = (p * rate) / 100
        return [
          p === principal ? `${fmtMoney(p, c)} (Selected)` : fmtMoney(p, c),
          fmtMoney(annualInt / 12, c),
          fmtMoney(annualInt / 4, c),
          fmtMoney(annualInt, c),
        ]
      }),
      caption: isScss
        ? 'SCSS pays quarterly and caps deposits at ₹30 lakh per senior citizen.'
        : 'POMIS pays monthly and caps deposits at ₹9 lakh single / ₹15 lakh joint.',
    }
  }

  if (slug === 'fire-calculator') {
    const exp = Math.max(0, num(values, 'monthlyExpense', 40000))
    const curAge = Math.max(18, num(values, 'currentAge', 30))
    const retAge = Math.max(curAge + 1, num(values, 'retirementAge', 50))
    const inf = Math.max(0, num(values, 'inflation', 6))
    const wr = Math.max(1, num(values, 'withdrawalRate', 4))
    const yrs = retAge - curAge
    const futureAnnual = exp * 12 * Math.pow(1 + inf / 100, yrs)
    const stdFire = futureAnnual / (wr / 100)
    return {
      title: 'FIRE Variants Compared at Your Target Retirement Age',
      subtitle: `Inflation-adjusted at ${inf}% p.a. over ${yrs} years (Age ${curAge} → ${retAge})`,
      columns: ['FIRE Track', 'Monthly Lifestyle Basis', 'Safe Withdrawal Rate', 'Required Target Corpus'],
      rows: [
        ['Lean FIRE (75% expenses)', fmtMoney((futureAnnual * 0.75) / 12, c), `${wr}%`, fmtMoney(stdFire * 0.75, c)],
        ['Standard FIRE (100%)', fmtMoney(futureAnnual / 12, c), `${wr}%`, fmtMoney(stdFire, c)],
        ['Fat FIRE (150% cushion)', fmtMoney((futureAnnual * 1.5) / 12, c), `${Math.max(3, wr - 0.5)}%`, fmtMoney((futureAnnual * 1.5) / (Math.max(3, wr - 0.5) / 100), c)],
      ],
      caption: 'Keeping safe withdrawal rate at 3.5%–4% improves sustainability over 35–45 year Indian early retirements.',
    }
  }

  if (slug === 'stamp-duty-calculator' || slug === 'capital-gains-calculator') {
    if (slug === 'stamp-duty-calculator') {
      const price = Math.max(0, num(values, 'propertyPrice', 5000000))
      const reg = Math.max(0, num(values, 'registrationFee', 30000))
      const selectedRate = Math.max(0, num(values, 'dutyRate', 6))
      const rates = Array.from(new Set([4, 5, selectedRate, 7])).sort((a, b) => a - b)
      return {
        title: 'Property Stamp Duty Cost Across State Rate Slabs',
        subtitle: `Applied to ${fmtMoney(price, c)} agreement value + ${fmtMoney(reg, c)} registration fee`,
        columns: ['Stamp Duty Slab', 'Stamp Duty Amount', 'Registration Fee', 'Total Cash Needed'],
        rows: rates.map((r) => {
          const duty = (price * r) / 100
          return [r === selectedRate ? `${r}% (Selected)` : `${r}%`, fmtMoney(duty, c), fmtMoney(reg, c), fmtMoney(duty + reg, c)]
        }),
        caption: 'Several Indian states offer a 1%–2% stamp duty rebate when registered solely or jointly in a woman’s name.',
      }
    }
    const sale = Math.max(0, num(values, 'salePrice', 1500000))
    const buy = Math.max(0, num(values, 'purchasePrice', 1000000))
    const exp = Math.max(0, num(values, 'expenses', 25000))
    const gain = Math.max(0, sale - buy - exp)
    const rateList = [
      { label: '12.5% (Listed Equity / Property LTCG)', r: 12.5, exempt: 125000 },
      { label: '20% (Listed Equity STCG)', r: 20, exempt: 0 },
      { label: '30% (Top Debt / Slab Tax Bracket)', r: 30, exempt: 0 },
    ]
    return {
      title: 'Capital Gains Tax Comparison Across Indian Tax Rates',
      subtitle: `Net gain before exemption: ${fmtMoney(gain, c)}`,
      columns: ['Tax Classification', 'Taxable Gain After Exemption', 'Estimated Tax', 'Net Profit Retained'],
      rows: rateList.map((t) => {
        const taxable = Math.max(0, gain - t.exempt)
        const tax = (taxable * t.r) / 100
        return [t.label, fmtMoney(taxable, c), fmtMoney(tax, c), fmtMoney(gain - tax, c)]
      }),
      caption: 'LTCG ₹1.25 lakh exemption applies specifically to listed equity shares and equity-oriented mutual funds.',
    }
  }

  if (slug === 'rent-vs-buy') {
    const monthlyRent = Math.max(0, num(values, 'monthlyRent', 28000))
    const homePrice = Math.max(0, num(values, 'homePrice', 6500000))
    const downPayment = Math.max(0, num(values, 'downPayment', 1300000))
    const annualRate = Math.max(0, num(values, 'rate', 8.75))
    const years = Math.max(3, Math.round(num(values, 'years', 10)))
    const annualAppreciation = Math.max(0, num(values, 'appreciation', 6))
    const annualMaintenance = Math.max(0, num(values, 'maintenance', 1))
    const horizons = Array.from(new Set([5, years, 15, 20])).sort((a, b) => a - b)
    return {
      title: 'Rent vs Buy Net Cost Comparison Across Holding Horizons',
      subtitle: `Home price ${fmtMoney(homePrice, c)} vs starting rent ${fmtMoney(monthlyRent, c)}/month`,
      columns: ['Horizon', 'Total Cumulative Rent', 'Net Buying Cost After Resale', 'Financial Advantage'],
      rows: horizons.slice(0, 5).map((y) => {
        const res = compareRentAndBuy({
          monthlyRent,
          homePrice,
          downPayment,
          annualRate,
          years: y,
          annualAppreciation,
          annualMaintenance,
        })
        return [
          y === years ? `${y} yrs (Selected)` : `${y} yrs`,
          fmtMoney(res.totalRent, c),
          fmtMoney(res.buyNetCost, c),
          `${res.difference <= 0 ? 'Buying saves ' : 'Renting saves '}${fmtMoney(Math.abs(res.difference), c)}`,
        ]
      }),
      caption: 'Short horizons usually favor renting due to upfront down payment and early interest outflow.',
    }
  }

  // Remaining specialized tools (inflation, cagr, present-value, house-affordability, debt-to-income, down-payment, net-worth, bond-yield, apy)
  if (slug === 'inflation' || slug === 'present-value') {
    const base = Math.max(0, num(values, slug === 'inflation' ? 'amount' : 'futureValue', 1000000))
    const rate = Math.max(0, num(values, slug === 'inflation' ? 'inflation' : 'rate', 7))
    const years = Math.max(1, Math.round(num(values, 'years', 10)))
    const milestones = buildMilestoneYears(years)
    return {
      title: `${calculator.title} Horizon Schedule`,
      subtitle: `Tracking value changes at ${fmtNum(rate, '% p.a.')}`,
      columns: ['Horizon', slug === 'inflation' ? 'Inflated Cost' : 'Future Amount', 'Today’s Purchasing Power'],
      rows: milestones.map((yr) => {
        const factor = Math.pow(1 + rate / 100, yr)
        return [
          `Year ${yr}`,
          fmtMoney(slug === 'inflation' ? base * factor : base, c),
          fmtMoney(base / factor, c),
        ]
      }),
      caption: 'Illustrates how compounding inflation erodes real purchasing power over multi-decade plans.',
    }
  }

  if (slug === 'cagr') {
    const initial = Math.max(1, num(values, 'initial', 100000))
    const finalVal = Math.max(1, num(values, 'final', 250000))
    const years = Math.max(1, num(values, 'years', 5))
    const computedCagr = (Math.pow(finalVal / initial, 1 / years) - 1) * 100
    const horizonSet = Array.from(new Set([Math.max(1, years - 2), years, years + 3])).sort((a, b) => a - b)
    return {
      title: 'CAGR Sensitivity by Holding Period',
      subtitle: `Growth from ${fmtMoney(initial, c)} to ${fmtMoney(finalVal, c)} across different durations`,
      columns: ['Holding Years', 'Implied CAGR', 'Absolute Multiple'],
      rows: horizonSet.map((yr) => {
        const r = (Math.pow(finalVal / initial, 1 / yr) - 1) * 100
        return [
          yr === years ? `${yr} yrs (Selected: ${computedCagr.toFixed(2)}%)` : `${yr} yrs`,
          `${r.toFixed(2)}% p.a.`,
          `${(finalVal / initial).toFixed(2)}×`,
        ]
      }),
      caption: 'The same absolute gain delivers sharply lower CAGR when spread across more years.',
    }
  }

  if (slug === 'apy-calculator') {
    const pension = Math.max(1000, num(values, 'pension', 5000))
    const selectedAge = Math.min(39, Math.max(18, Math.round(num(values, 'age', 25))))
    const ages = Array.from(new Set([18, 25, selectedAge, 35, 39])).sort((a, b) => a - b)
    const rate = Math.max(4, num(values, 'rate', 8))
    const corpusFactor = pension * 170
    return {
      title: 'Atal Pension Yojana Entry Age vs Monthly Contribution Estimate',
      subtitle: `Illustrative monthly auto-debit to build ~${fmtMoney(corpusFactor, c)} pension base by age 60`,
      columns: ['Joining Age', 'Years Contributing', 'Estimated Monthly Contribution'],
      rows: ages.map((a) => {
        const yrs = Math.max(1, 60 - a)
        const fFactor = monthlyFutureValue(1, rate, yrs)
        const m = fFactor > 0 ? corpusFactor / fFactor : 0
        return [a === selectedAge ? `Age ${a} (Selected)` : `Age ${a}`, `${yrs} yrs`, fmtMoney(m, c)]
      }),
      caption: 'Exact APY bank schedules follow official PFRDA contribution slabs by entry age.',
    }
  }

  // Fallback structured scenario table for remaining tools (house-affordability, debt-to-income, down-payment, net-worth, bond-yield)
  if (slug === 'debt-to-income') {
    const inc = Math.max(1, num(values, 'monthlyIncome', 100000))
    const debt = Math.max(0, num(values, 'monthlyDebt', 28000))
    const dti = (debt / inc) * 100
    return {
      title: 'Lender Debt-to-Income (DTI) Threshold Benchmarks',
      subtitle: `Your current DTI ratio is ${dti.toFixed(1)}% (${fmtMoney(debt, c)} / ${fmtMoney(inc, c)})`,
      columns: ['DTI Band', 'Monthly EMI Cap at Your Income', 'Typical Lender View'],
      rows: [
        ['Under 30% (Conservative)', fmtMoney(inc * 0.3, c), 'Strong buffer for emergencies and SIPs'],
        ['30% – 40% (Standard)', fmtMoney(inc * 0.4, c), 'Normal Indian bank home-loan comfort zone'],
        ['Above 50% (Stretched)', fmtMoney(inc * 0.5, c), 'High rejection risk; clear short debt first'],
      ],
      caption: 'Most banks evaluate FOIR (Fixed Obligation to Income Ratio) on post-tax monthly salary.',
    }
  }

  if (slug === 'bond-yield') {
    const face = Math.max(100, num(values, 'faceValue', 1000))
    const coupon = Math.max(0, num(values, 'couponRate', 8))
    const price = Math.max(100, num(values, 'marketPrice', 960))
    const annualCpn = (face * coupon) / 100
    return {
      title: 'Bond Price vs Current Yield Comparison',
      subtitle: `Comparing coupon ${fmtNum(coupon, '%')} on ${fmtMoney(face, c)} face value`,
      columns: ['Purchase Scenario', 'Market Price', 'Current Yield', 'Premium / Discount'],
      rows: [
        ['5% Discount', fmtMoney(face * 0.95, c), `${((annualCpn / (face * 0.95)) * 100).toFixed(2)}%`, 'Discount to par'],
        ['Your Entered Price', fmtMoney(price, c), `${((annualCpn / price) * 100).toFixed(2)}%`, price < face ? 'Discount' : price > face ? 'Premium' : 'At Par'],
        ['5% Premium', fmtMoney(face * 1.05, c), `${((annualCpn / (face * 1.05)) * 100).toFixed(2)}%`, 'Premium to par'],
      ],
      caption: 'Buying below face value boosts effective YTM above the stated annual coupon.',
    }
  }

  // Final cover for house-affordability, down-payment, net-worth
  const incomeOrVal = num(values, 'monthlyIncome', num(values, 'housePrice', num(values, 'cash', 100000)))
  const baseAmt = Math.max(1000, incomeOrVal)
  return {
    title: `${calculator.title} Benchmark Comparison`,
    subtitle: 'Illustrative three-tier stress check on your entered household numbers',
    columns: ['Planning Tier', 'Reference Figure', 'Practical Guideline'],
    rows: [
      ['Conservative Buffer (80%)', fmtMoney(baseAmt * 0.8, c), 'Maximum cash-flow resilience'],
      ['Base Input (100%)', fmtMoney(baseAmt, c), 'Your active planning assumption'],
      ['Stretched Scenario (120%)', fmtMoney(baseAmt * 1.2, c), 'Requires higher emergency reserves'],
    ],
    caption: 'Review numbers alongside existing liabilities and 6-month liquid reserves.',
  }
}

export function getCalculatorResultShare(
  calculator: CalculatorDefinition,
  values: Record<string, number>,
): CalculatorResultShare | null {
  const f = calculator.formula
  const slug = calculator.slug

  if (slug === 'sip' || slug === 'sip-emi') {
    const m = Math.max(0, num(values, 'monthly', 5000))
    const r = Math.max(0, num(values, 'rate', 12))
    const y = Math.max(1, num(values, 'years', 10))
    const total = monthlyFutureValue(m, r, y)
    const inv = m * y * 12
    if (total <= 0) return null
    const invPct = Math.min(100, Math.round((inv / total) * 100))
    return { primaryLabel: 'Invested Capital', primarySharePct: invPct, secondaryLabel: 'Wealth Gained', secondarySharePct: 100 - invPct }
  }

  if (slug === 'step-up-sip') {
    const m = Math.max(0, num(values, 'monthly', 5000))
    const s = Math.max(0, num(values, 'stepUp', 10))
    const r = Math.max(0, num(values, 'rate', 12))
    const y = Math.max(1, num(values, 'years', 15))
    const res = stepUpSipFutureValue(m, r, y, s)
    if (res.balance <= 0) return null
    const invPct = Math.min(100, Math.round((res.invested / res.balance) * 100))
    return { primaryLabel: 'Invested Capital', primarySharePct: invPct, secondaryLabel: 'Compounded Gains', secondarySharePct: 100 - invPct }
  }

  if (slug === 'lumpsum' || slug === 'fixed-deposit' || slug === 'compound-interest') {
    const p = Math.max(0, num(values, 'principal', 500000))
    const r = Math.max(0, num(values, 'rate', 7.5))
    const y = Math.max(1, num(values, 'years', 10))
    const total = monthlyCompoundValue(p, r, y)
    if (total <= 0) return null
    const pPct = Math.min(100, Math.round((p / total) * 100))
    return { primaryLabel: 'Principal', primarySharePct: pPct, secondaryLabel: 'Interest Earned', secondarySharePct: 100 - pPct }
  }

  if (slug === 'ppf' || slug === 'ssy-calculator') {
    const ann = Math.max(0, num(values, 'annual', 150000))
    const r = Math.max(0, num(values, 'rate', 7.1))
    const y = Math.max(1, num(values, 'years', 15))
    const cY = slug === 'ssy-calculator' ? Math.min(y, Math.max(1, num(values, 'contributionYears', 15))) : y
    const inv = ann * cY
    let bal = annualContributionFutureValue(ann, r, cY)
    if (y > cY) bal *= Math.pow(1 + r / 100, y - cY)
    if (bal <= 0) return null
    const invPct = Math.min(100, Math.round((inv / bal) * 100))
    return { primaryLabel: 'Total Deposited', primarySharePct: invPct, secondaryLabel: 'Tax-Free Interest', secondarySharePct: 100 - invPct }
  }

  if (f === 'loan' || slug === 'home-loan-emi' || slug === 'auto-loan-emi' || slug === 'pmay-calculator') {
    const p =
      slug === 'auto-loan-emi'
        ? Math.max(0, num(values, 'carPrice', 1200000) - num(values, 'downPayment', 250000))
        : Math.max(0, num(values, 'principal', 3000000))
    const r = slug === 'pmay-calculator' ? Math.max(0, 8.5 - num(values, 'subsidyRate', 4)) : Math.max(0, num(values, 'rate', 8.75))
    const y = Math.max(1, num(values, 'years', 20))
    const emi = calculateEmi(p, r, y)
    const total = emi * y * 12
    if (total <= 0) return null
    const pPct = Math.min(100, Math.round((p / total) * 100))
    return { primaryLabel: 'Loan Principal', primarySharePct: pPct, secondaryLabel: 'Total Interest', secondarySharePct: 100 - pPct }
  }

  if (slug === 'tds-calculator') {
    const rate = Math.min(99, Math.max(0, num(values, 'taxRate', 10)))
    return { primaryLabel: 'Net Cash Received', primarySharePct: Math.round(100 - rate), secondaryLabel: 'TDS Withheld', secondarySharePct: Math.round(rate) }
  }

  if (slug === 'gst-calculator') {
    const rate = Math.min(50, Math.max(0, num(values, 'taxRate', 18)))
    const basePct = Math.round((100 / (100 + rate)) * 100)
    return { primaryLabel: 'Taxable Base Value', primarySharePct: basePct, secondaryLabel: 'GST Share', secondarySharePct: 100 - basePct }
  }

  return null
}

// Per-slug deep domain guide content (unique context, India tax/regulatory details, worked example, pitfalls)
const GUIDE_ENTRIES: Record<string, CalculatorEditorialGuide> = {
  sip: {
    intro:
      'Use this SIP Calculator to project how small monthly mutual fund investments compound into long-term wealth across Indian equity, hybrid, or debt schemes.',
    steps: [
      'Enter the monthly SIP amount you can sustain without straining rent, EMIs, or household groceries.',
      'Set a realistic expected annual return (10%–12% for diversified equity funds, 7%–8% for conservative debt/hybrid funds).',
      'Select your holding period in years and inspect the Year-by-Year Growth Table below to see how gains overtake deposits after Year 8.',
    ],
    rulesAndBenchmarks: [
      {
        heading: 'Rupee-Cost Averaging Across Market Cycles',
        body: 'Because your Systematic Investment Plan buys more units when markets dip and fewer when NAVs peak, staying invested across 7+ years cushions short-term volatility better than timing entries.',
      },
      {
        heading: 'Indian Capital Gains Tax Note (FY 2026-27)',
        body: 'Gains from equity-oriented mutual funds held over 12 months qualify for LTCG at 12.5% above ₹1.25 lakh per financial year; each monthly SIP tranche tracks its own 12-month holding clock.',
      },
    ],
    example: {
      scenario: 'A salaried earner invests ₹10,000/month in a Nifty 50 index fund for 15 years at 12% p.a.',
      math: 'Total invested capital is ₹18,00,000, while projected wealth reaches roughly ₹50,45,760 - over ₹32.45 lakh coming from compounded market returns.',
      takeaway: 'Extending the same ₹10,000 SIP from 10 years to 15 years more than doubles final wealth because returns compound on top of earlier returns.',
    },
    mistakes: [
      'Expecting 18%–20% straight-line returns every year and underfunding real financial goals.',
      'Pausing monthly SIPs during market corrections - the exact phase when your rupee buys extra fund units.',
      'Forgetting to account for 6%–7% Indian inflation before setting target corpus amounts.',
    ],
  },
  'step-up-sip': {
    intro:
      'Use the Step-Up SIP Calculator to measure how boosting your monthly mutual fund investment by 5% to 15% every salary cycle dramatically shrinks the time needed to reach crore-scale wealth.',
    steps: [
      'Enter your comfortable Year 1 monthly SIP amount based on today’s budget.',
      'Pick an annual step-up percentage (10% aligns with typical Indian appraisal cycles).',
      'Compare the Step-Up Value column against the Flat SIP column in the projection table below.',
    ],
    rulesAndBenchmarks: [
      {
        heading: 'Beating Lifestyle Creep Automatically',
        body: 'When income grows 8%–10% yearly and SIPs remain frozen at ₹5,000, your savings rate quietly falls. Automated annual step-ups route part of every increment directly into assets.',
      },
      {
        heading: 'Pause Flexibility in Tight Years',
        body: 'Most AMCs and investment platforms let you edit or pause an annual top-up mandate if cash flow tightens during a job switch or family expense.',
      },
    ],
    example: {
      scenario: 'Starting at ₹8,000/month with a 10% yearly step-up for 15 years at 12% p.a.',
      math: 'Flat ₹8,000 SIP reaches ~₹40.36 lakh, whereas stepping up 10% annually reaches roughly ₹69.1 lakh on ₹30.5 lakh invested.',
      takeaway: 'A small automatic raise each year adds nearly ₹29 lakh extra wealth without demanding big sacrifices in Year 1.',
    },
    mistakes: [
      'Setting an unrealistic 25% annual step-up that becomes unaffordable in Year 6 or Year 7.',
      'Counting step-ups in future projections without setting a yearly calendar reminder or auto-mandate.',
    ],
  },
  'delay-cost': {
    intro:
      'This Cost of Delaying SIP Calculator shows the exact rupee opportunity lost when you postpone starting a systematic investment by 1, 3, or 5 years.',
    steps: [
      'Enter the monthly SIP you plan to invest once you start.',
      'Select expected annual return and your total target horizon (for example, 20 years until retirement).',
      'Inspect the delay rows below to see how much extra monthly cash flow waiting requires.',
    ],
    rulesAndBenchmarks: [
      {
        heading: 'Compounding Is Back-Loaded in Time',
        body: 'The first three years of a 20-year SIP appear small on paper, yet they sit invested the longest and often generate over a third of final maturity wealth.',
      },
      {
        heading: 'Catch-Up Cost Rises Non-Linearly',
        body: 'Wait 5 years on a 20-year plan and simply saving 33% more per month still may not match the lost early compounding window unless you raise step-ups aggressively.',
      },
    ],
    example: {
      scenario: 'Postponing a ₹10,000/month SIP at 12% p.a. by just 5 years inside a 20-year plan.',
      math: 'Starting today builds ~₹99.91 lakh, whereas waiting 5 years drops your 20-year finish to ~₹50.45 lakh - a ₹49.4 lakh gap for saving only ₹6 lakh less.',
      takeaway: 'Starting small today with ₹2,000–₹3,000 usually beats waiting five years to start a big SIP.',
    },
    mistakes: [
      'Waiting until salary doubles or all minor expenses end before beginning an initial SIP.',
      'Assuming a later lump-sum bonus will easily replace 3–5 missed years of automated monthly investing.',
    ],
  },
  'target-amount': {
    intro:
      'Use this Target Amount SIP Calculator to reverse-engineer the exact monthly investment required to hit a concrete rupee milestone like ₹50 lakh, ₹1 crore, or a home down payment.',
    steps: [
      'Enter your target future rupee goal after accounting for inflation.',
      'Choose a conservative return assumption aligned with your horizon.',
      'Review the Conservative vs Base vs Optimistic table to pick a safe monthly debit.',
    ],
    rulesAndBenchmarks: [
      {
        heading: 'Asset Allocation by Horizon',
        body: 'Goals under 3 years belong in bank RDs, FDs, or liquid funds; goals 7+ years out can rely on diversified equity mutual funds for inflation-beating growth.',
      },
      {
        heading: 'Step-Up Reduces Initial Cash Pressure',
        body: 'If your required monthly SIP feels steep today, combine a lower starting SIP with an automatic 8%–10% annual top-up aligned to appraisals.',
      },
    ],
    example: {
      scenario: 'Targeting ₹1 crore in 15 years with a 12% annualized equity assumption.',
      math: 'You need roughly ₹20,000/month consistently across 180 instalments (total principal ₹36 lakh).',
      takeaway: 'Breaking ₹1 crore down into ₹20,000/month turns an intimidating target into an actionable payroll habit.',
    },
    mistakes: [
      'Using 15%+ return assumptions to artificially lower today’s required monthly SIP.',
      'Keeping a 100% equity allocation right up to the final 12 months before the goal date.',
    ],
  },
  'child-education': {
    intro:
      'This Child Education Planner adjusts current college tuition for steep education inflation and calculates the exact monthly SIP needed before admission arrives.',
    steps: [
      'Enter today’s full fee for the target degree (engineering, medical, MBA, or overseas study).',
      'Input realistic education inflation (8%–10% in India) and remaining years until college.',
      'Use the monthly SIP figure to start a dedicated goal folio separate from household savings.',
    ],
    rulesAndBenchmarks: [
      {
        heading: 'Why General CPI Underestimates College Fees',
        body: 'Indian professional degrees and coaching costs historically compound faster than everyday household inflation, making 8%–10% a safer planning assumption.',
      },
      {
        heading: 'De-Risk 24–36 Months Before Admission',
        body: 'Gradually shift accumulated education equity corpus into short-duration debt funds or bank FDs once admission is under 3 years away so market drops never force an education loan.',
      },
    ],
    example: {
      scenario: 'A degree costing ₹15 lakh today when your child is 12 years away from college at 9% inflation.',
      math: 'Future fee balloons to roughly ₹42.19 lakh, requiring ~₹13,200/month at an 11% blended return.',
      takeaway: 'Derisk at least 2–3 years before admission by shifting accumulated corpus into liquid or short-duration debt funds.',
    },
    mistakes: [
      'Saving in rigid traditional endowment policies yielding 4%–5% instead of matching education inflation.',
      'Leaving 100% of college funds in small-cap or mid-cap funds during the final two years before admission.',
    ],
  },
  retirement: {
    intro:
      'Use our Retirement Planner to calculate the inflation-adjusted nest egg required to cover living expenses for decades after salary stops, plus the monthly SIP to get there.',
    steps: [
      'Enter current monthly household expenses excluding temporary EMIs or child tuition.',
      'Set inflation (6% benchmark in India) and years remaining until retirement.',
      'Check how much EPF/PPF/NPS already covers before funding the remaining monthly gap.',
    ],
    rulesAndBenchmarks: [
      {
        heading: 'Healthcare Inflation Buffer',
        body: 'Medical costs rise faster than general living expenses in retirement. Maintain dedicated senior health insurance outside your core retirement corpus.',
      },
      {
        heading: 'Subtract Existing EPF, PPF & NPS',
        body: 'Once you estimate your target nest egg, deduct projected balances from EPF, PPF, and NPS so your active mutual fund SIP funds only the real remaining gap.',
      },
    ],
    example: {
      scenario: 'Spending ₹50,000/month today with 25 years to retire at 6% annual inflation.',
      math: 'Monthly expenses grow to ~₹2.15 lakh/month at retirement, implying a 25× base corpus near ₹6.44 crore.',
      takeaway: 'Combine EPF, NPS, and equity mutual fund SIPs rather than relying on one fixed-income product alone.',
    },
    mistakes: [
      'Planning retirement around ₹50,000/month in today’s rupees instead of inflation-adjusted future expenses.',
      'Withdrawing employer provident fund cash during early job hops instead of transferring the UAN balance.',
    ],
  },
  swp: {
    intro:
      'Use the SWP with Estate Planner to simulate Systematic Withdrawal Plan payouts from your mutual fund corpus and see whether your principal outlasts retirement.',
    steps: [
      'Enter your starting lump-sum retirement or investment corpus.',
      'Set the monthly SWP income needed and expected annual portfolio return.',
      'Inspect the Year-by-Year longevity table to spot depletion risk early.',
    ],
    rulesAndBenchmarks: [
      {
        heading: 'Tax Advantage of SWP Over Fixed Deposits',
        body: 'Unlike FD interest where 100% of annual interest is taxed at slab rates, only the capital-gain portion embedded inside each redeemed SWP unit is taxed.',
      },
      {
        heading: 'Two-Year Liquid Bucket Shield',
        body: 'Parking 18–24 months of SWP payouts inside liquid or arbitrage funds protects you from selling equity units at depressed NAVs during market corrections.',
      },
    ],
    example: {
      scenario: 'Withdrawing ₹35,000/month from a ₹60 lakh hybrid corpus earning 8.5% p.a.',
      math: 'Over 15 years you withdraw ₹63 lakh total while preserving significant estate value if average returns stay near 8.5%.',
      takeaway: 'Keep 2 years of expenses in liquid/arbitrage funds so you never redeem equity units during a sharp market crash.',
    },
    mistakes: [
      'Withdrawing 10%–12% annually from a volatile equity fund during early retirement.',
      'Ignoring annual expense inflation of 6% when locking a permanent fixed monthly SWP figure.',
    ],
  },
  'fixed-monthly-withdrawal': {
    intro:
      'Use this Fixed Monthly Withdrawal Calculator to calculate the exact level monthly payout a lump sum can pay before exhausting principal at the end of your chosen tenure.',
    steps: [
      'Enter your lump-sum retirement or inheritance corpus.',
      'Set expected post-fee portfolio yield and desired payout duration.',
      'Review Conservative vs Selected vs Optimistic payout scenarios below.',
    ],
    rulesAndBenchmarks: [
      {
        heading: 'Safe Withdrawal Guardrail',
        body: 'Using a finite amortization schedule works best for fixed-duration bridges (like ages 58–68) while keeping permanent healthcare reserves aside.',
      },
      {
        heading: 'Tax Impact on Interest vs Capital Gains',
        body: 'Bank annuity or FD payouts are taxed every year at slab rates, whereas balanced mutual fund redemptions tax only the proportional gain component.',
      },
    ],
    example: {
      scenario: 'Distributing ₹50 lakh smoothly over 20 years at 7.5% annualized yield.',
      math: 'Monthly level withdrawal works out to roughly ₹40,280/month, totaling ₹96.67 lakh over 240 months.',
      takeaway: 'Notice how payouts stay flat in rupee terms - build a parallel buffer if expenses grow 6% yearly.',
    },
    mistakes: [
      'Assuming a depleting level-payout schedule leaves leftover inheritance at year N.',
      'Overlooking bank TDS and slab taxes that reduce net spendable monthly cash flow.',
    ],
  },
  'sip-emi': {
    intro:
      'Use our SIP with EMI Planner to test whether running a disciplined monthly mutual fund SIP alongside a loan can offset part or all of your interest burden.',
    steps: [
      'Enter the monthly amount representing your EMI or matching parallel SIP.',
      'Compare projected SIP gains against cumulative loan interest over the same years.',
      'Keep emergency reserves funded before locking extra monthly cash into illiquid prepayments.',
    ],
    rulesAndBenchmarks: [
      {
        heading: 'Prepay Expensive Debt First',
        body: 'If your loan charges 12%–16% (personal loan or credit line), paying off debt beats chasing uncertain market returns. Home loans around 8.5% leave room for balanced SIP + prepayment.',
      },
      {
        heading: 'Protect Liquidity Before Aggressive Prepayments',
        body: 'Once cash prepays a home loan, getting it back requires another loan. Maintain 6 months of emergency cash before aggressively splitting surplus into SIP or prepayment.',
      },
    ],
    example: {
      scenario: 'Matching a 20-year home loan with a ₹10,000/month parallel SIP earning 12% p.a.',
      math: 'Total SIP corpus hits ~₹99.9 lakh - enough to recover decades of mortgage interest.',
      takeaway: 'Never skip EMIs to invest; run parallel SIPs only from genuine monthly surplus after obligations.',
    },
    mistakes: [
      'Treating guaranteed loan interest cost as equal to uncertain short-term equity return projections.',
      'Comparing gross pre-tax SIP projections against net loan costs without factoring 12.5% LTCG tax.',
    ],
  },
  lumpsum: {
    intro:
      'Use this Lumpsum Calculator to project how a one-time bonus, maturity payout, or property proceeds compound over 1 to 30 years.',
    steps: [
      'Enter the one-time capital amount available to invest upfront.',
      'Select expected annual CAGR and holding period.',
      'Review Year-by-Year compounding milestones to gauge long-term doubling time.',
    ],
    rulesAndBenchmarks: [
      {
        heading: 'Rule of 72 Doubling Check',
        body: 'Divide 72 by your expected return rate to estimate doubling years: at 9% money doubles every 8 years; at 12% it doubles roughly every 6 years.',
      },
      {
        heading: 'Stagger Large Equity Deployments With STP',
        body: 'If deploying a large property sale or bonus into equity mutual funds during market peaks, parking in a liquid fund and running a 6–12 month STP softens entry risk.',
      },
    ],
    example: {
      scenario: 'Investing a ₹5,00,000 bonus upfront for 12 years at 11% annualized return.',
      math: 'Total corpus reaches ~₹17.49 lakh, generating ₹12.49 lakh pure compounded profit without extra deposits.',
      takeaway: 'When deploying large equity lumpsums at high valuations, staggering across 6–12 months via STP reduces entry-timing regret.',
    },
    mistakes: [
      'Leaving bonus cash idle in a 2.5%–3% savings account for months waiting for a market dip.',
      'Putting money needed inside 18 months into aggressive small-cap mutual fund lumpsums.',
    ],
  },
  inflation: {
    intro:
      'Use the Impact of Inflation Calculator to see how 6% to 10% Indian price inflation multiplies future living costs and erodes idle cash.',
    steps: [
      'Enter today’s cost of an expense, goal, or cash balance.',
      'Set annual inflation (6% general household, 8%–10% healthcare/education).',
      'Inspect both the inflated cost and today’s purchasing-power equivalent across milestones.',
    ],
    rulesAndBenchmarks: [
      {
        heading: 'Real Return = Nominal Return − Inflation',
        body: 'A 7% FD during 6% inflation yields barely ~1% real return before tax - and can turn negative after 20%–30% slab taxes.',
      },
      {
        heading: 'Personal Lifestyle Inflation Differs From CPI',
        body: 'Urban households spending heavily on school fees, healthcare, and domestic help often face 7.5%–9% personal inflation rather than headline 5%–6% retail averages.',
      },
    ],
    example: {
      scenario: 'Checking what ₹10 lakh cash buys in 15 years at 6% annual Indian inflation.',
      math: 'You will need ~₹23.96 lakh to afford the exact same lifestyle basket, while fixed ₹10 lakh shrinks to ₹4.17 lakh in today’s value.',
      takeaway: 'Use FDs for near-term safety and inflation-beating assets like equity funds for 7+ year goals.',
    },
    mistakes: [
      'Planning retirement or child college goals in today’s rupee prices.',
      'Celebrating high-dividend or traditional policy payouts without discounting them back to future purchasing power.',
    ],
  },
  cagr: {
    intro:
      'Use this CAGR Calculator to measure the true Compound Annual Growth Rate of stocks, mutual funds, gold, or property across multi-year holding periods.',
    steps: [
      'Enter your starting purchase price or initial portfolio balance.',
      'Enter the ending market value and exact holding years.',
      'Compare annualized CAGR directly against NIFTY benchmarks or FD yields.',
    ],
    rulesAndBenchmarks: [
      {
        heading: 'CAGR vs Absolute Return',
        body: 'Doubling money (100% absolute gain) in 3 years equals a strong 25.99% CAGR, whereas doubling over 12 years is just 5.95% CAGR - less than a basic bank FD.',
      },
      {
        heading: 'Use XIRR Instead of CAGR for Monthly SIPs',
        body: 'CAGR works accurately for single lumpsums with one entry and exit date; whenever you add or withdraw cash at different dates, XIRR measures your true annualized return.',
      },
    ],
    example: {
      scenario: 'Buying a plot or fund for ₹10 lakh and selling for ₹25 lakh after 8 years.',
      math: 'Absolute profit is 150%, while annualized CAGR works out to 12.14% p.a.',
      takeaway: 'Never celebrate multi-year absolute returns without converting them to annualized CAGR.',
    },
    mistakes: [
      'Comparing a 1-year gain directly against an 8-year cumulative percentage without annualizing.',
      'Forgetting property registration fees, maintenance, or brokerage when entering initial asset cost.',
    ],
  },
  'fixed-deposit': {
    intro:
      'Use this Fixed Deposit Calculator to estimate quarterly-compounded bank FD maturity values and track how taxes affect real take-home yields in India.',
    steps: [
      'Enter your deposit principal and quoted bank annual FD rate.',
      'Choose tenure in years (Indian bank cumulative FDs normally compound quarterly).',
      'Compare pre-tax interest in the table and remember slab-rate tax + Form 121 / TDS thresholds.',
    ],
    rulesAndBenchmarks: [
      {
        heading: 'FD Taxation & TDS Rules (Income-tax Act, 2025 / FY 2026-27)',
        body: 'FD interest is taxed every year at your slab rate whether withdrawn or left to compound. Banks deduct 10% TDS (20% without PAN) once interest per bank crosses ₹50,000/yr (₹1,00,000 for seniors); eligible nil-tax earners can submit consolidated Form 121.',
      },
      {
        heading: 'DICGC ₹5 Lakh Deposit Cover',
        body: 'Scheduled commercial banks and small finance banks carry ₹5 lakh per depositor insurance under DICGC - spread oversized FDs across banks if chasing higher small-bank/NBFC yields.',
      },
    ],
    example: {
      scenario: 'Depositing ₹10 lakh in a 7% bank cumulative FD for 5 years.',
      math: 'Quarterly compounding grows ₹10 lakh to ~₹14,14,778 gross; someone in the 30% tax slab nets closer to ~4.8% after tax.',
      takeaway: 'Check post-tax real return carefully before locking multi-year FDs when earning above ₹12 lakh taxable income.',
    },
    mistakes: [
      'Assuming cumulative FD interest is only taxed at maturity instead of annually in AIS/ITR.',
      'Ignoring DICGC coverage limits when moving huge sums into high-rate cooperative or NBFC schemes.',
    ],
  },
  ppf: {
    intro:
      'Use our PPF Calculator to project 15-year tax-free maturity wealth from your Public Provident Fund deposits under Government of India small-savings rules.',
    steps: [
      'Enter your planned annual PPF deposit (between ₹500 and ₹1,50,000 per FY).',
      'Use the notified interest rate (7.1% p.a.) and 15-year statutory tenure or 5-year extensions.',
      'Deposit before the 5th of April each year if investing lump sum to maximize interest credit.',
    ],
    rulesAndBenchmarks: [
      {
        heading: 'Exempt-Exempt-Exempt (EEE) Protection',
        body: 'Contributions (up to ₹1.5L under old regime Section 80C), annual compounded interest, and full 15-year maturity proceeds are 100% income-tax exempt, backed by sovereign guarantee.',
      },
      {
        heading: 'Deposit Timing & 5-Year Extension Rules',
        body: 'Interest calculates on the lowest balance between the 5th and month-end - deposit before April 5th for lumpsums. After 15 years you can extend in 5-year blocks with or without fresh deposits.',
      },
    ],
    example: {
      scenario: 'Depositing the maximum ₹1,50,000 every year for 15 years at 7.1% p.a.',
      math: 'Total deposits equal ₹22.50 lakh while tax-free maturity crosses ₹40.68 lakh.',
      takeaway: 'Always transfer monthly PPF deposits before the 5th of the month so that month earns interest.',
    },
    mistakes: [
      'Investing on March 30th and losing an entire year of monthly interest balance calculation.',
      'Exceeding the ₹1.5 lakh combined cap across self and minor child PPF accounts, where excess deposits earn 0% interest.',
    ],
  },
  nps: {
    intro:
      'Use this NPS Calculator to project your National Pension System corpus until age 60, splitting maturity wealth between the tax-free 60% lump sum and mandatory annuity.',
    steps: [
      'Enter your combined monthly Tier-I NPS contribution.',
      'Select realistic blended asset returns (typically 9%–11% depending on Equity Allocation E).',
      'Review both total corpus growth and the 40% annuity income share at retirement.',
    ],
    rulesAndBenchmarks: [
      {
        heading: 'NPS Tax Rules Under Both Regimes',
        body: 'Employer NPS contributions up to 14% of Basic+DA (for government/eligible corporate new-regime rules up to 14%) remain tax-deductible even under India’s New Tax Regime; at 60 exit, 60% lump sum is tax-free.',
      },
      {
        heading: 'Active vs Auto Choice Equity Limits',
        body: 'Under Active Choice, equity allocation (Asset Class E) goes up to 75% in your younger years, helping long-term returns outpace pure fixed-income pension schemes.',
      },
    ],
    example: {
      scenario: 'Contributing ₹10,000/month into NPS from age 30 to 60 at 10% blended return.',
      math: 'Total ₹36 lakh invested builds roughly ₹2.28 crore, giving ~₹1.37 crore tax-free lump sum plus ₹91 lakh annuity reserve.',
      takeaway: 'Combine Auto Choice / Active equity tilt in your 30s with disciplined liquidity outside NPS.',
    },
    mistakes: [
      'Treating the full 100% NPS corpus as immediately withdrawable cash instead of planning for the 40% annuity lock.',
      'Leaving Asset Class G at 100% in your 20s and losing decades of equity compounding.',
    ],
  },
  epf: {
    intro:
      'Use this EPF Calculator to track how monthly 12% employee and employer provident fund deductions compound tax-free across your salaried career.',
    steps: [
      'Enter monthly Employee PF contribution (12% of Basic + DA) and Employer EPF share (3.67% after 8.33% EPS split).',
      'Keep the EPFO benchmark rate (8.25%) or test slightly lower rates for conservatism.',
      'Inspect long-tenure milestones below to see why never breaking PF between job switches creates massive retirement security.',
    ],
    rulesAndBenchmarks: [
      {
        heading: '₹2.5 Lakh Annual Employee Contribution Cap',
        body: 'Interest earned on total employee EPF contributions up to ₹2.5 lakh per financial year stays tax-free; interest above that threshold becomes taxable annually.',
      },
      {
        heading: '8.33% EPS Pension Allocation Split',
        body: 'While employees put 12% of Basic into EPF, the employer’s 12% splits first toward EPS pension (8.33% capped on ₹15,000 wage ceiling unless eligible) with the balance going to EPF.',
      },
    ],
    example: {
      scenario: 'Combined ₹8,000/month EPF flow over 25 continuous working years at 8.25% p.a.',
      math: 'Accumulates over ₹78 lakh tax-free core debt cushion even before voluntary VPF or salary increments.',
      takeaway: 'Always transfer your existing UAN balance when switching employers instead of withdrawing early inside 5 years.',
    },
    mistakes: [
      'Cashing out EPF during job switches and losing decades of compounding plus incurring tax before 5 years of service.',
      'Forgetting to link PAN, Aadhaar, and bank KYC inside the EPFO UAN member portal.',
    ],
  },
  'home-loan-emi': {
    intro:
      'Use this Home Loan EMI Calculator to check exact monthly repayments, total bank interest outflow, and how shortening loan tenure or prepaying principal saves lakhs.',
    steps: [
      'Enter the sanctioned loan amount after subtracting your down payment.',
      'Set the bank floating interest rate and loan tenure (15, 20, or 25 years).',
      'Inspect the tenure comparison table below to weigh slightly higher EMIs against huge interest savings.',
    ],
    rulesAndBenchmarks: [
      {
        heading: 'Zero Prepayment Penalty on Floating-Rate Retail Loans',
        body: 'Under RBI rules, banks cannot levy foreclosure or part-prepayment penalties on floating-rate individual home loans - even paying just 1 extra EMI per year slashes years off a 20-year mortgage.',
      },
      {
        heading: 'Repo-Linked Rate Resets & Spread Checks',
        body: 'Review your loan spread against the RBI repo rate every 12 months. Existing borrowers paying 0.40%–0.75% higher than new customer rates can request rate conversion inside the same bank.',
      },
    ],
    example: {
      scenario: 'A ₹50 lakh home loan at 8.75% over 20 years vs 15 years.',
      math: '20-year EMI is ₹44,186 with ₹56.04 lakh interest; switching to 15 years raises EMI to ₹49,972 but cuts interest by ₹16.1 lakh.',
      takeaway: 'Always pair a manageable EMI with annual part-prepayments during early loan years.',
    },
    mistakes: [
      'Stretching to a 30-year tenure just to qualify for a bigger house while paying over 1.8× principal in interest.',
      'Assuming bank interest deduction under Old Regime justifies keeping expensive home debt when you already prefer the New Tax Regime.',
    ],
  },
  'house-affordability': {
    intro:
      'Use our House Affordability Calculator to find a safe home budget based on take-home income, existing EMIs, down payment savings, and realistic lending ratios.',
    steps: [
      'Enter net monthly household income and existing recurring EMIs.',
      'Add liquid down-payment cash excluding stamp duty and emergency savings.',
      'Review safe affordability tiers so housing EMIs never choke daily savings.',
    ],
    rulesAndBenchmarks: [
      {
        heading: 'Don’t Forget Stamp Duty & Interiors',
        body: 'In India, registration, stamp duty (4%–8%), GST on under-construction flats, and basic woodwork typically require an extra 10%–14% cash outside the bank’s LTV loan.',
      },
      {
        heading: 'Preserve Safe FOIR Below 40%',
        body: 'Banks may stretch eligibility near 50% of take-home salary, yet keeping total housing plus auto EMIs under 35%–40% leaves healthy room for SIPs and emergencies.',
      },
    ],
    example: {
      scenario: 'Household earning ₹1.5 lakh/month net with ₹15 lakh down payment and no existing EMIs.',
      math: 'Keeping housing EMI under ₹55,000 supports roughly a ₹63 lakh loan - a ~₹78 lakh total property budget.',
      takeaway: 'Leave at least 6 months of expenses liquid after handing over the down payment cheque.',
    },
    mistakes: [
      'Emptying 100% of emergency funds and mutual funds to pay a builder down payment.',
      'Assuming rental income from the purchased flat will cover 100% of EMI shortfalls immediately.',
    ],
  },
  'debt-to-income': {
    intro:
      'Check your Debt-to-Income Ratio Calculator score before applying for a home, car, or personal loan so you know how banks measure your repayment capacity.',
    steps: [
      'Enter monthly verifiable income and add all active EMIs plus credit-card minimum obligations.',
      'Compare your calculated percentage against the lender DTI bands table below.',
    ],
    rulesAndBenchmarks: [
      {
        heading: 'FOIR Comfort Zone in India',
        body: 'Most Indian lenders cap FOIR (Fixed Obligation to Income Ratio) between 40% and 50% of net pay; staying under 35% protects lifestyle cash flow.',
      },
      {
        heading: 'Co-Applicant Income Lowers DTI',
        body: 'Including a salaried spouse with clean CIBIL history pools household income and helps drop combined DTI cleanly inside prime bank lending slabs.',
      },
    ],
    example: {
      scenario: 'Earning ₹90,000/month with ₹18,000 car EMI and ₹12,000 personal loan.',
      math: 'DTI is 33.3% - manageable, though adding another ₹30,000 EMI pushes total debt service to 66.7%.',
      takeaway: 'Clear high-interest small loans before applying for a major mortgage.',
    },
    mistakes: [
      'Omitting BNPL, bike EMIs, or spouse co-signed obligations that automatically appear in CIBIL reports.',
      'Applying at five lenders simultaneously and triggering multiple hard credit inquiries.',
    ],
  },
  'down-payment': {
    intro:
      'Use this Down Payment Calculator to work out how much upfront cash you need for a home or car purchase and how many months of saving it takes.',
    steps: [
      'Enter total property price and target down-payment share (20% benchmark).',
      'Input how much you can save monthly into safe liquid instruments.',
      'Add a separate registration/stamp duty buffer before picking your move-in timeline.',
    ],
    rulesAndBenchmarks: [
      {
        heading: 'RBI Loan-to-Value (LTV) Slabs',
        body: 'Depending on property ticket size, banks lend 75% to 90% of property cost; arranging 20%+ upfront keeps EMIs and interest sharply lower.',
      },
      {
        heading: 'Separate Registration Cash From Equity Goal',
        body: 'Budget stamp duty, GST, club membership, and basic interior essentials alongside your builder down payment so possession day brings zero surprise loans.',
      },
    ],
    example: {
      scenario: 'Saving a 20% down payment (₹14 lakh) on a ₹70 lakh apartment by setting aside ₹40,000/month.',
      math: 'Requires 35 months of dedicated saving - plus roughly ₹4–5 lakh separately for stamp duty and registration.',
      takeaway: 'Park near-term down-payment funds in FDs or liquid/arbitrage funds, not volatile small-cap equity.',
    },
    mistakes: [
      'Borrowing a personal loan to fund the home down payment - doubling monthly debt pressure.',
      'Parking cash needed in 18 months inside small-cap funds that could dip right before agreement signing.',
    ],
  },
  'rent-vs-buy': {
    intro:
      'Use this Rent vs Buy Calculator to compare buying a house against renting and investing the saved down payment and monthly EMI difference in India.',
    steps: [
      'Enter current monthly rent, quoted property price, down payment, and home loan rate.',
      'Set realistic maintenance costs and local appreciation (5%–7% realistic Indian urban average).',
      'Check the 5, 10, 15, and 20-year break-even table below.',
    ],
    rulesAndBenchmarks: [
      {
        heading: 'Indian Rental Yield Reality (2.7%–4.8%)',
        body: 'Metro gross residential yields sit around 3%–4.8% while home loans cost 8.5%–9%. Buying financially wins primarily when you stay put for 8–10+ years.',
      },
      {
        heading: 'Include Down-Payment Opportunity Cost',
        body: 'Every ₹15 lakh locked upfront as down payment + registration stops earning 10%–12% in mutual funds - always count that foregone compounding inside ownership cost.',
      },
    ],
    example: {
      scenario: 'Renting at ₹28,000/month versus buying the same ₹80 lakh flat at 8.75% loan rate.',
      math: 'Monthly ownership EMI + society dues easily exceed ₹60,000 - making disciplined SIP investing of the difference ahead for short stays.',
      takeaway: 'Never compare rent against EMI alone; factor down-payment opportunity cost, stamp duty, and repairs.',
    },
    mistakes: [
      'Buying an overpriced flat expecting 12% yearly real-estate appreciation indefinitely.',
      'Ignoring society maintenance, property tax, and annual repair costs on owned homes.',
    ],
  },
  'auto-loan-emi': {
    intro:
      'Use our Auto Loan Calculator to calculate exact car loan EMIs, total financing cost, and how a 20% down payment keeps repayment comfortable.',
    steps: [
      'Enter the on-road car price and your upfront cash down payment.',
      'Compare 3-year versus 5-year and 7-year loan interest totals in the table below.',
    ],
    rulesAndBenchmarks: [
      {
        heading: '20/4/10 Car Buying Rule',
        body: 'Put down at least 20%, cap tenure at 4 years, and keep EMI + fuel + insurance within 10%–15% of net monthly take-home pay.',
      },
      {
        heading: 'Verify Reducing vs Flat Dealer Quotes',
        body: 'Showroom finance desks frequently quote low flat-rate percentages - always verify reducing-balance APR and foreclosure penalties before signing.',
      },
    ],
    example: {
      scenario: 'Financing ₹10 lakh at 9.5% p.a. over 4 years vs 7 years.',
      math: '4-year total interest is ~₹2.06 lakh versus ₹3.73 lakh on 7 years - paying ₹1.67 lakh extra on a depreciating vehicle.',
      takeaway: 'Avoid 7-year car loans where resale value drops faster than outstanding loan balance.',
    },
    mistakes: [
      'Shopping purely by dealer monthly EMI quotes without verifying reducing vs flat rates and add-on insurance.',
      'Rolling old unpaid car balances into a brand-new 7-year auto loan.',
    ],
  },
  'net-worth': {
    intro:
      'Use this Net Worth Calculator to tally everything you own against everything you owe so you can track real wealth building every quarter.',
    steps: [
      'Enter cash, bank balances, mutual funds, EPF/PPF, gold, and realistic property resale value.',
      'Subtract home loan principal, car/personal loans, and credit card balances.',
    ],
    rulesAndBenchmarks: [
      {
        heading: 'Liquid vs Illiquid Split',
        body: 'Track financial net worth separately from your primary house so you see how much productive, cash-generating capital actually backs your lifestyle.',
      },
      {
        heading: 'Quarterly Snapshot Habit',
        body: 'Updating your net worth sheet once every 90 days keeps debt reduction, EPF accruals, and mutual fund SIPs visible without daily market obsession.',
      },
    ],
    example: {
      scenario: 'Owning ₹65 lakh flat + ₹18 lakh funds/EPF with a ₹42 lakh home loan.',
      math: 'Total assets ₹83 lakh minus ₹42 lakh liabilities equals ₹41 lakh net worth (₹18 lakh liquid).',
      takeaway: 'Watching liabilities shrink alongside rising financial assets beats comparing gross salaries.',
    },
    mistakes: [
      'Valuing illiquid real estate at optimistic asking prices rather than realistic distress sale value.',
      'Leaving out credit card bills, gold loans, or pending tax dues on the liability column.',
    ],
  },
  'bond-yield': {
    intro:
      'Use the Bond Yield Calculator to compute Current Yield and Yield to Maturity (YTM) before buying RBI bonds, corporate NCDs, or government securities.',
    steps: [
      'Enter face value (usually ₹1,000), annual coupon rate, current clean market price, and remaining years.',
      'Compare Current Yield vs YTM across discount and premium scenarios below.',
    ],
    rulesAndBenchmarks: [
      {
        heading: 'Credit Risk Beyond Headline Coupon',
        body: 'Corporate bonds offering 11%–13% carry credit/default risk - always inspect SEBI-regulated ratings and seniority before comparing against G-Secs.',
      },
      {
        heading: 'Taxation on Coupons & Capital Gains',
        body: 'Bond interest adds directly to annual taxable income at slab rates, while capital gains depend on listed status and holding duration.',
      },
    ],
    example: {
      scenario: 'Buying an 8% ₹1,000 bond at ₹950 with 5 years left to maturity.',
      math: 'Current yield is 8.42%, while effective YTM rises above 9.2% because you gain ₹50 principal at redemption.',
      takeaway: 'Check post-tax yield as bond interest normally taxes at your income slab.',
    },
    mistakes: [
      'Chasing high coupon rates on illiquid unlisted debentures without reading credit ratings.',
      'Confusing annual coupon percentage with true Yield to Maturity when buying above or below par.',
    ],
  },
  'compound-interest': {
    intro:
      'Use this Compound Interest Calculator to compare monthly, quarterly, and annual compounding on deposits, debt funds, or long-term savings.',
    steps: [
      'Enter starting principal, annual nominal rate, compounding frequency, and horizon.',
      'Inspect the milestone table to see how interest-on-interest accelerates after Year 7.',
    ],
    rulesAndBenchmarks: [
      {
        heading: 'Nominal Rate vs Effective Annual Yield',
        body: 'An 8% nominal rate compounded quarterly yields 8.24% effective annual return - always confirm compounding intervals when comparing products.',
      },
      {
        heading: 'Why Time Beats Rate Jumps',
        body: 'Extending tenure from 10 to 20 years expands compounded wealth far more reliably than chasing risky 2%–3% extra yield on weak instruments.',
      },
    ],
    example: {
      scenario: '₹5 lakh growing at 8% p.a. over 10 years compounded quarterly vs annually.',
      math: 'Quarterly hits ₹11,04,020 while annual ends at ₹10,79,462 - earning ~₹24,558 extra from frequency alone.',
      takeaway: 'Combine frequent compounding with uninterrupted holding years for maximum wealth effect.',
    },
    mistakes: [
      'Paying out interest monthly when you don’t need cash flow, breaking the compounding loop.',
      'Ignoring annual TDS and slab tax leakage that lowers net compounding velocity.',
    ],
  },
  'present-value': {
    intro:
      'Use the Present Value Calculator to discount future insurance maturity proceeds, pensions, or lump sums back into today’s real money.',
    steps: [
      'Enter the promised future maturity payout and horizon years.',
      'Set your discount rate (6% inflation or 8%–10% opportunity return).',
    ],
    rulesAndBenchmarks: [
      {
        heading: 'Exposing Low-Yield Endowment Policies',
        body: 'Agents often quote ₹25 lakh maturity 25 years from now; discounting at 7% immediately shows that future cheque equals roughly ₹4.6 lakh today.',
      },
      {
        heading: 'Matching Discount Rate to Risk',
        body: 'Use 6% to check pure inflation buying power, 7% for sovereign G-Sec opportunity cost, or 10%–11% when comparing against long-term equity SIPs.',
      },
    ],
    example: {
      scenario: 'Evaluating a guaranteed ₹20 lakh payout arriving in 15 years at an 8% discount rate.',
      math: 'Present value equals just ₹6,30,483 today - making it easy to compare against investing right now.',
      takeaway: 'Always discount distant payouts back to present value before comparing financial policies.',
    },
    mistakes: [
      'Treating a rupee 20 years from now as worth the same as a rupee in your hand today.',
      'Using an unrealistically low 2%–3% discount rate when comparing long Indian insurance plans.',
    ],
  },
  'annuity-payout': {
    intro:
      'Use this Annuity Payout Calculator to estimate fixed monthly retirement income generated by investing a lump-sum corpus into an annuity plan.',
    steps: [
      'Enter the purchase corpus allocated to the annuity.',
      'Enter assumed annuity rate and payout horizon to test monthly cash flow.',
    ],
    rulesAndBenchmarks: [
      {
        heading: 'Fully Taxable Annuity Cash Flow',
        body: 'In India, pension income from annuity plans is taxed at your normal income slab rate in the year received - compare net after-tax income.',
      },
      {
        heading: 'Joint-Life & Purchase-Price Return Options',
        body: 'Single-life plans quote higher monthly cash flow but stop upon death; joint-life annuity protects your spouse at a slightly lower starting payout.',
      },
    ],
    example: {
      scenario: 'Converting ₹40 lakh NPS annuity allocation over 25 years at 6.5% p.a.',
      math: 'Provides roughly ₹27,008/month steady stream over the 300-month window.',
      takeaway: 'Compare insurer annuity quotes across Return-of-Purchase-Price vs Life-Without-Return options.',
    },
    mistakes: [
      'Locking 100% of retirement wealth into an unindexed fixed annuity at low rates.',
      'Comparing annuity quotes without verifying whether spouse pension continues automatically.',
    ],
  },
  'apr-calculator': {
    intro:
      'Use this APR Calculator to expose the true Annual Percentage Rate of a loan once processing fees, documentation charges, and mandatory add-ons are factored in.',
    steps: [
      'Enter loan amount, stated interest rate, total upfront fees, and tenure.',
      'Compare true APR against the lender’s headline rate before signing.',
    ],
    rulesAndBenchmarks: [
      {
        heading: 'RBI Key Fact Statement (KFS) Transparency',
        body: 'RBI requires regulated lenders to disclose full APR inside a Key Fact Statement - always compare KFS APRs across banks rather than headline rates.',
      },
      {
        heading: 'Short Tenures Magnify Upfront Fee Drag',
        body: 'A 2% processing fee adds modest cost on a 20-year mortgage yet spikes effective APR dramatically on 6-month or 12-month personal loans.',
      },
    ],
    example: {
      scenario: 'A 1-year ₹2,00,000 personal loan at 12% p.a. with ₹6,000 upfront fees.',
      math: 'Because you receive ₹1.94 lakh net while repaying EMI on ₹2 lakh, effective APR jumps close to 18%.',
      takeaway: 'High upfront fees hurt short-tenure loans far more severely than long mortgages.',
    },
    mistakes: [
      'Comparing two loans solely on monthly interest rates while ignoring 2%–3% processing charges.',
      'Paying upfront fees and then preclosing the loan inside 6 months, trapping high effective APR.',
    ],
  },
  'ssy-calculator': {
    intro:
      'Use our Sukanya Samriddhi Yojana Calculator to estimate 21-year tax-free maturity savings for a girl child’s higher education or future milestones.',
    steps: [
      'Enter planned yearly deposit (₹250 to ₹1,50,000 max per FY) for the first 15 years.',
      'Review Year 15 and Year 21 balances in the projection table below.',
    ],
    rulesAndBenchmarks: [
      {
        heading: 'Deposit 15 Years, Earn 21 Years',
        body: 'SSY allows deposits only during Years 1–15 while paying government-backed tax-free interest (currently 8.2% p.a.) across all 21 years until maturity.',
      },
      {
        heading: 'Partial Higher Education Withdrawal at Age 18',
        body: 'Once the daughter reaches age 18 or clears Class 10, up to 50% of the previous year’s SSY balance can be withdrawn strictly for higher education fees.',
      },
    ],
    example: {
      scenario: 'Depositing ₹1,00,000 annually for 15 years at 8.2% SSY rate.',
      math: 'Total ₹15 lakh invested grows into roughly ₹46.18 lakh tax-free at Year 21.',
      takeaway: 'Open the account early - even at age 1 or 2 - so maturity lands right when college or adult goals start.',
    },
    mistakes: [
      'Forgetting the strict lock-in rules and expecting full liquidity before the girl turns 18 or 21.',
      'Contributing less than ₹250 minimum in a financial year, which flags the account as defaulted.',
    ],
  },
  'scss-calculator': {
    intro:
      'Use this Senior Citizens Savings Scheme Calculator to project reliable quarterly interest payouts backed by the Government of India for retirees aged 60+.',
    steps: [
      'Enter deposit lump sum up to ₹30 lakh per senior citizen.',
      'Check quarterly, monthly-equivalent, and annual interest figures across tiers below.',
    ],
    rulesAndBenchmarks: [
      {
        heading: '₹30 Lakh Limit & TDS Rules',
        body: 'SCSS carries a 5-year tenure (extendable by 3 years), ₹30 lakh cap, and senior TDS threshold of ₹1,00,000/yr; submit Form 121 if total income stays below taxable limits.',
      },
      {
        heading: 'Rate Locks at Account Opening',
        body: 'Unlike floating small-savings rates like PPF, SCSS locks the notified quarterly rate for your entire 5-year term from the day of deposit.',
      },
    ],
    example: {
      scenario: 'Investing ₹30,00,000 at the notified 8.2% annual SCSS rate.',
      math: 'Generates ₹61,500 every quarter (₹2,46,000/year) paid reliably into your bank account.',
      takeaway: 'Pair SCSS quarterly payouts with a dedicated savings/sweep buffer for monthly bills.',
    },
    mistakes: [
      'Missing premature closure penalties if withdrawing within the first 1 to 2 years.',
      'Leaving SCSS payouts idle in zero-plan checking accounts without tracking quarterly tax liability.',
    ],
  },
  'rd-calculator': {
    intro:
      'Use this Recurring Deposit Calculator to calculate bank RD maturity amounts when saving a fixed amount every month with quarterly bank compounding.',
    steps: [
      'Enter monthly RD instalment, bank interest rate, and tenure in years.',
      'Review milestone balances in the growth schedule below.',
    ],
    rulesAndBenchmarks: [
      {
        heading: 'Safe Short-Term Goal Parking',
        body: 'Bank RDs carry zero market volatility and DICGC cover up to ₹5 lakh per bank, ideal for 1–3 year goals like vacations, gadgets, or emergency buffers.',
      },
      {
        heading: 'Taxation & TDS Alignment',
        body: 'RD interest is taxed every financial year at your slab rate. Combined FD and RD interest at the same bank counts toward the ₹50,000 (₹1L senior) TDS limit.',
      },
    ],
    example: {
      scenario: 'Saving ₹5,000/month in a 3-year RD at 7.0% p.a.',
      math: 'Total deposits of ₹1,80,000 grow to roughly ₹2,00,500 pre-tax.',
      takeaway: 'RD interest adds to taxable income yearly at slab rate just like bank FD interest.',
    },
    mistakes: [
      'Using low-yield 5-year RDs for 15-year goals instead of equity mutual funds.',
      'Missing monthly RD standing instructions and incurring bank late-instalment penalties.',
    ],
  },
  'hra-calculator': {
    intro:
      'Use our HRA Exemption Calculator to compute exact House Rent Allowance tax exemptions under Section 10(13A) for Old Tax Regime salaried taxpayers.',
    steps: [
      'Enter annual Basic Salary + DA, total HRA received from employer, and actual rent paid.',
      'Compare Metro (50%) vs Non-Metro (40%) caps side-by-side in the table below.',
    ],
    rulesAndBenchmarks: [
      {
        heading: 'Old vs New Tax Regime Check',
        body: 'HRA exemption only works under the Old Tax Regime. Keep rent receipts and landlord PAN if annual rent crosses ₹1,00,000.',
      },
      {
        heading: 'Home Loan + HRA Combination',
        body: 'If you own a house in another city or live in a rented home near work, you can claim both HRA and home-loan interest under eligible Old Regime documentation.',
      },
    ],
    example: {
      scenario: 'Earning ₹6,00,000 Basic, ₹2,40,000 HRA, and paying ₹3,00,000 annual rent in Hyderabad (40% non-metro rule).',
      math: 'Minimum of ₹2.40L HRA, ₹2.40L (40% Basic), and ₹2.40L (Rent − 10% Basic) yields ₹2,40,000 full exemption.',
      takeaway: 'Always calculate total tax under both regimes before sticking to Old Regime strictly for HRA.',
    },
    mistakes: [
      'Claiming Metro 50% exemption in Bengaluru, Hyderabad, or Pune - only Delhi, Mumbai, Kolkata, and Chennai qualify as 50% metros.',
      'Forgetting landlord PAN or digital rent trail when annual rent exceeds ₹1 lakh.',
    ],
  },
  'gst-calculator': {
    intro:
      'Use this GST Calculator to add exclusive Goods & Services Tax or extract inclusive GST from retail prices across India’s 5%, 12%, 18%, and 28% tax slabs.',
    steps: [
      'Enter net price or invoice total and choose the applicable GST rate.',
      'Check both Exclusive Total and Inclusive Tax Split in the live slab table below.',
    ],
    rulesAndBenchmarks: [
      {
        heading: 'CGST + SGST vs IGST',
        body: 'Sales within the same state split GST equally into CGST and SGST (e.g., 9% + 9% = 18%), while inter-state supplies bill single 18% IGST.',
      },
      {
        heading: 'Input Tax Credit (ITC) Offset',
        body: 'Registered GST businesses subtract valid purchase GST paid from collected output GST, ensuring they only remit tax added on their margin.',
      },
    ],
    example: {
      scenario: 'Billing a ₹50,000 consulting service at 18% exclusive GST vs receiving ₹50,000 GST-inclusive.',
      math: 'Exclusive adds ₹9,000 for ₹59,000 total; inclusive embeds ₹7,627.12 GST on a ₹42,372.88 base.',
      takeaway: 'Clearly specify whether freelancer quotes are exclusive or inclusive of GST before signing contracts.',
    },
    mistakes: [
      'Taking 18% directly off a GST-inclusive bill instead of dividing by 1.18.',
      'Missing HSN/SAC codes or Place of Supply details on commercial B2B invoices.',
    ],
  },
  'apy-calculator': {
    intro:
      'Use our Atal Pension Yojana Planner to estimate the monthly contribution needed from your current age to receive ₹1,000 to ₹5,000 guaranteed pension at age 60.',
    steps: [
      'Enter your joining age (18 to 40) and desired monthly pension tier.',
      'See how delaying entry by even 5 years spikes monthly auto-debit amounts.',
    ],
    rulesAndBenchmarks: [
      {
        heading: 'Eligibility Note',
        body: 'Income-tax payers are no longer eligible to open fresh Atal Pension Yojana accounts, making APY primarily for unorganized-sector and non-taxpayer subscribers.',
      },
      {
        heading: 'Spouse & Nominee Corpus Protection',
        body: 'Upon subscriber demise after 60, the same pension continues to the spouse, and after both lifetimes the accumulated pension corpus returns to the nominee.',
      },
    ],
    example: {
      scenario: 'Joining APY at age 22 vs age 35 for ₹5,000 guaranteed monthly pension at age 60.',
      math: 'Early joiners pay a fraction of what age-35 entrants pay monthly for the exact same ₹5,000 pension.',
      takeaway: 'Maintain savings account balance on debit dates to avoid APY overdue penalties.',
    },
    mistakes: [
      'Assuming ₹5,000 monthly pension in 30 years buys as much as ₹5,000 today - supplement APY with inflation-beating assets.',
      'Letting auto-debit fail repeatedly, which freezes or closes the APY pension account.',
    ],
  },
  'tds-calculator': {
    intro:
      'Use this TDS Calculator to check Tax Deducted at Source deductions on salaries, freelance invoices, rent, commissions, or bank FD interest before payout.',
    steps: [
      'Enter gross payment or interest amount and applicable section TDS rate.',
      'Compare 1%, 2%, 10%, and 20% (no PAN) deduction scenarios below.',
    ],
    rulesAndBenchmarks: [
      {
        heading: 'TDS Is Advance Tax, Not Final Tax',
        body: 'Even if 10% TDS is cut on freelance income or FD interest, you can claim a full refund in your ITR if your total income falls below taxable thresholds.',
      },
      {
        heading: 'Preventing Excess Bank TDS With Form 121',
        body: 'If your total annual income creates zero net tax liability, submit Form 121 at the start of the financial year so banks skip deducting TDS unnecessarily.',
      },
    ],
    example: {
      scenario: 'Receiving ₹1,50,000 professional invoice under Section 194J (10% TDS).',
      math: 'Client deducts ₹15,000 TDS and transfers ₹1,35,000 net; verify ₹15,000 credit in Form 26AS.',
      takeaway: 'Always verify PAN linkage so deductions don’t spike automatically to 20%.',
    },
    mistakes: [
      'Skipping ITR filing and leaving excess TDS refunds unclaimed with the tax department.',
      'Not reconciling client TDS certificates against AIS before the July filing deadline.',
    ],
  },
  'pmay-calculator': {
    intro:
      'Use this PMAY Subsidy Estimator to model how housing interest subsidy lowers effective borrowing rate and cuts monthly home-loan EMIs.',
    steps: [
      'Enter loan principal, illustrative interest subsidy benefit, and repayment tenure.',
      'Review lifetime interest savings across different repayment horizons.',
    ],
    rulesAndBenchmarks: [
      {
        heading: 'Check Active PMAY-Urban 2.0 Rules',
        body: 'Verify current income slabs, carpet-area caps, and first-time homeownership criteria on official MoHUA / bank portals before counting on CLSS/subsidy credits.',
      },
      {
        heading: 'Subsidy Credits Reduce Loan Principal',
        body: 'When sanctioned, interest subsidy credits directly against your outstanding principal tranche, lowering ongoing EMIs or shortening repayment years.',
      },
    ],
    example: {
      scenario: 'Modeling effective EMI drop when subsidy cushions borrowing rate on a ₹15 lakh loan.',
      math: 'Lower effective rate saves thousands monthly and reduces total repayment dramatically.',
      takeaway: 'Sanction loans first with transparent bank documentation rather than unverified agent claims.',
    },
    mistakes: [
      'Assuming subsidy is automatically approved without submitting income & Aadhaar-linked family disclosures.',
      'Qualifying income on gross property quotes when carpet area exceeds scheme caps.',
    ],
  },
  'gratuity-calculator': {
    intro:
      'Use this Gratuity Calculator to calculate statutory employer gratuity payable upon resignation or retirement using India’s 15/26 working-day formula.',
    steps: [
      'Enter last drawn monthly Basic Salary plus Dearness Allowance (exclude HRA and allowances).',
      'Enter completed years of continuous service (5+ years required for standard eligibility).',
    ],
    rulesAndBenchmarks: [
      {
        heading: '240-Day Fifth-Year Rounding & ₹20L Cap',
        body: 'Service exceeding 6 months in the last year rounds up by 1 year under the Payment of Gratuity Act; statutory tax-free gratuity ceiling stands at ₹20 lakh.',
      },
      {
        heading: 'Continuous Service Includes Authorized Leave',
        body: 'Maternity leave, earned leave, and company-approved sabbaticals typically count inside continuous service under statutory gratuity rules.',
      },
    ],
    example: {
      scenario: 'Basic + DA of ₹60,000/month after 8 years and 7 months (rounded to 9 years).',
      math: '(15 × 60,000 × 9) ÷ 26 = ₹3,11,538 tax-free payout on exit.',
      takeaway: 'Check your payslip Basic/DA ratio - higher Basic boosts both EPF and gratuity accumulation.',
    },
    mistakes: [
      'Calculating gratuity on full gross CTC instead of Basic + DA alone.',
      'Resigning at 4 years and 4 months without checking 240-day / 4-year-8-month rounding eligibility.',
    ],
  },
  'post-office-mis-calculator': {
    intro:
      'Use this Post Office MIS Calculator to project guaranteed monthly income from India Post Monthly Income Scheme deposits over a 5-year term.',
    steps: [
      'Enter deposit lump sum (up to ₹9 lakh single account or ₹15 lakh joint account).',
      'Inspect monthly and annual payouts across deposit tiers below.',
    ],
    rulesAndBenchmarks: [
      {
        heading: 'Sovereign Safety + Taxable Monthly Payout',
        body: 'POMIS carries sovereign Government of India backing with zero default risk; interest pays monthly at 7.4% p.a. and adds to taxable income.',
      },
      {
        heading: 'Lock-In & Premature Exit Rules',
        body: 'No withdrawal is permitted during Year 1; closing between Years 1–3 deducts 2% principal penalty, and between Years 3–5 deducts 1%.',
      },
    ],
    example: {
      scenario: 'Opening a joint ₹15,00,000 POMIS account at 7.4% p.a.',
      math: 'Delivers ₹9,250 guaranteed monthly cash flow (₹1,11,000/year) for 60 months plus full ₹15L return at maturity.',
      takeaway: 'Auto-credit POMIS interest into a Post Office Recurring Deposit if you don’t immediately spend the monthly cash.',
    },
    mistakes: [
      'Forgetting that Post Office MIS does not carry Section 80C tax deduction and incurs early-exit penalties before Year 3.',
      'Attempting to open accounts exceeding the ₹9L single / ₹15L joint aggregate ceiling across post offices.',
    ],
  },
  'mudra-loan-emi-calculator': {
    intro:
      'Use this Mudra Loan EMI Calculator to plan monthly repayments across PMMY Shishu, Kishore, and Tarun business financing tiers.',
    steps: [
      'Enter small-business loan amount (up to ₹20 lakh under expanded PMMY Tarun limits).',
      'Enter lender rate and repayment tenure to check monthly working-capital cash needs.',
    ],
    rulesAndBenchmarks: [
      {
        heading: 'No Collateral Required Under PMMY',
        body: 'Pradhan Mantri Mudra Yojana loans support micro and non-farm small businesses without collateral, though banks verify business viability and cash flows.',
      },
      {
        heading: 'Shishu, Kishore, Tarun & Tarun Plus Tiers',
        body: 'Choose the right bucket based on ticket size - from starter Shishu (up to ₹50,000) to Tarun/Tarun Plus (up to ₹20 lakh for strong repeat borrowers).',
      },
    ],
    example: {
      scenario: 'Borrowing ₹5 lakh Kishore loan at 10.5% for 5 years.',
      math: 'Monthly EMI works out to ₹10,747, costing ~₹1,44,817 total interest across 60 instalments.',
      takeaway: 'Keep GST, Udyam registration, and clean bank statements ready before visiting a PSU bank branch.',
    },
    mistakes: [
      'Ignoring total interest impact and borrowing more working capital than business margins can service.',
      'Paying middlemen commissions instead of applying directly through PSU banks or the JanSamarth portal.',
    ],
  },
  'stamp-duty-calculator': {
    intro:
      'Use our Stamp Duty Calculator to estimate upfront state property transfer taxes and registration fees before signing a sale agreement.',
    steps: [
      'Enter total property agreement or circle value and applicable state duty percentage.',
      'Add fixed state registration fees and review upfront cash required outside your home loan.',
    ],
    rulesAndBenchmarks: [
      {
        heading: 'Circle Rate vs Agreement Price',
        body: 'State registrars charge stamp duty on whichever is higher between your purchase price and official government Ready Reckoner / Circle Rate.',
      },
      {
        heading: 'Old-Regime 80C Deduction Note',
        body: 'Under the Old Tax Regime, residential stamp duty and registration fees paid in the year of possession qualify inside the ₹1.5 lakh Section 80C deduction limit.',
      },
    ],
    example: {
      scenario: 'Registering a ₹60 lakh home at 6% stamp duty plus ₹30,000 registration charge.',
      math: 'Total non-financeable statutory cash outlay equals ₹3,90,000 before interior work.',
      takeaway: 'Check if your state discounts duty by 1%–2% when registered in a female family member’s name.',
    },
    mistakes: [
      'Forgetting stamp duty in total home budget calculations because banks rarely finance registration fees.',
      'Ignoring state-specific woman buyer rebates or metro surcharge levies during registration budgeting.',
    ],
  },
  'capital-gains-calculator': {
    intro:
      'Use this Capital Gains Calculator to estimate net sale profit and applicable Indian STCG/LTCG tax across shares, mutual funds, gold, and property.',
    steps: [
      'Enter final sale proceeds, original purchase cost, and eligible brokerage/transfer expenses.',
      'Select the applicable tax rate (12.5% LTCG, 20% equity STCG, or slab rate) and check tax comparisons below.',
    ],
    rulesAndBenchmarks: [
      {
        heading: 'Updated Indian Capital Gains Framework',
        body: 'Standardized 12.5% LTCG (with ₹1.25L annual equity exemption) and 20% STCG on listed equity/equity funds apply - keep purchase contract notes safe.',
      },
      {
        heading: 'Tax-Loss Harvesting Before March 31',
        body: 'Realized short-term or long-term capital losses can be offset against eligible gains inside the same financial year or carried forward up to 8 assessment years.',
      },
    ],
    example: {
      scenario: 'Redeeming ₹15 lakh from mutual funds bought for ₹10 lakh with ₹25,000 expenses.',
      math: 'Net profit is ₹4,75,000; after ₹1.25 lakh annual LTCG exemption, 12.5% applies on ₹3.5 lakh (~₹43,750 base tax).',
      takeaway: 'Harvest up to ₹1.25 lakh long-term equity gains cleanly each financial year where portfolio strategy permits.',
    },
    mistakes: [
      'Deducting tax from gross sale value instead of net profit after purchase basis and brokerage.',
      'Ignoring advance-tax payment dates after booking large mid-year property or share profits.',
    ],
  },
  'personal-loan-calculator': {
    intro:
      'Use this Personal Loan Calculator to check monthly EMIs and high unsecured interest costs across 1 to 5-year tenures before taking emergency debt.',
    steps: [
      'Enter loan amount, bank interest rate (typically 10.5%–18% p.a.), and tenure.',
      'Compare 2-year vs 4-year interest costs in the table below before deciding.',
    ],
    rulesAndBenchmarks: [
      {
        heading: 'Avoid Replacing Budgeting With Personal Loans',
        body: 'High unsecured APRs compound quickly alongside processing fees - use personal loans only for true uncovered emergencies and prepay whenever bonuses arrive.',
      },
      {
        heading: 'Consider Gold Loans or Secured Overdrafts First',
        body: 'When genuine cash crunches arise, secured gold loans or overdraft against FDs often charge 8.5%–10% with zero prepayment friction compared to 14%–18% personal credit.',
      },
    ],
    example: {
      scenario: 'Borrowing ₹3 lakh at 14% p.a. over 4 years vs 2 years.',
      math: '2-year EMI costs ~₹45,693 interest; 4-year tenure doubles total interest to ~₹93,315.',
      takeaway: 'Always verify foreclosure lock-in clauses and KFS APR before accepting instant app loans.',
    },
    mistakes: [
      'Accepting pre-approved instant loan pop-ups without checking processing GST and foreclosure charges.',
      'Taking overlapping personal loans simultaneously, which crashes CIBIL credit scores quickly.',
    ],
  },
  'business-loan-calculator': {
    intro:
      'Use this Business Loan Calculator to model monthly MSME loan EMIs, total interest cost, and repayment capacity before expanding inventory or equipment.',
    steps: [
      'Enter required business capital, quoted rate, and repayment years.',
      'Match EMI outflow strictly against conservative off-season operating profits.',
    ],
    rulesAndBenchmarks: [
      {
        heading: 'Tax Deductibility vs Cash Flow',
        body: 'Genuine business loan interest reduces taxable business profit, yet principal + interest still demand monthly cash liquidity every 30 days.',
      },
      {
        heading: 'Debt Service Coverage Ratio (DSCR)',
        body: 'Aim to keep monthly operating net cash at least 1.5×–2× your total monthly business EMIs so delayed customer invoices never cause loan defaults.',
      },
    ],
    example: {
      scenario: 'Financing ₹15 lakh shop expansion at 12.5% over 5 years.',
      math: 'Monthly EMI stands at ₹33,747 with ₹5,24,812 cumulative interest.',
      takeaway: 'Compare collateralized OD limits or Mudra schemes before taking flat-rate NBFC business credit.',
    },
    mistakes: [
      'Mixing personal household debt with business loans without separate cash-flow accounting.',
      'Using high-cost short-term loans to fund slow-paying long-term inventory cycles.',
    ],
  },
  'fire-calculator': {
    intro:
      'Use this FIRE Calculator to calculate Lean, Standard, and Fat Financial Independence targets adjusted for Indian inflation and safe withdrawal rates.',
    steps: [
      'Enter current monthly living costs, current age, and target retirement age.',
      'Adjust inflation (6% benchmark) and safe withdrawal rate (3.5%–4% range).',
      'Compare Lean vs Standard vs Fat FIRE targets in the live breakdown table below.',
    ],
    rulesAndBenchmarks: [
      {
        heading: 'Why 3.5%–4% Beats Aggressive Withdrawals in India',
        body: 'Long 40-year retirements face both market downturns and 6% inflation - a 3.5%–4% starting withdrawal rate paired with diversified equity/debt helps sustain lifestyle.',
      },
      {
        heading: 'Health Insurance & Sequence Risk Buffer',
        body: 'Build dedicated family health coverage and a 2-year cash bucket alongside your equity portfolio so bear markets never force panic selling.',
      },
    ],
    example: {
      scenario: 'Spending ₹40,000/month at age 30 aiming for FIRE by age 50 with 6% inflation.',
      math: 'Expenses triple to ~₹1.28 lakh/month by age 50, placing Standard 4% FIRE near ₹3.85 crore.',
      takeaway: 'Coast FIRE lets early aggressive savers stop adding aggressive capital once existing funds grow enough by 60.',
    },
    mistakes: [
      'Calculating FIRE using today’s expenses or ignoring child college and parent medical buffers.',
      'Retiring on 100% locked real-estate equity with very low rental yield and tight monthly cash liquidity.',
    ],
  },
  'flat-vs-reducing-rate-calculator': {
    intro:
      'Use our Flat vs Reducing Rate Calculator to uncover how misleadingly low flat interest quotes often cost far more than bank reducing-balance loans.',
    steps: [
      'Enter loan principal, quoted flat rate, competing reducing-balance rate, and tenure.',
      'Inspect true monthly EMI and lifetime interest side-by-side in the comparison table.',
    ],
    rulesAndBenchmarks: [
      {
        heading: 'The 1.8× Rule of Thumb',
        body: 'As a quick mental check, a 7% flat-rate loan costs roughly 12.8%–13.2% per year on a standard reducing-balance scale.',
      },
      {
        heading: 'Why Early Closure Costs More on Flat Loans',
        body: 'On flat-rate financing, preclosing mid-tenure often still leaves you with steep interest charges or rigid foreclosure slabs compared to RBI-regulated reducing loans.',
      },
    ],
    example: {
      scenario: 'Comparing a 7% flat quote vs 11% reducing quote on ₹5 lakh for 5 years.',
      math: '7% flat charges ₹1,75,000 interest (EMI ₹11,250), whereas 11% reducing charges only ₹1,52,272 (EMI ₹10,871) - saving ₹22,728.',
      takeaway: 'Never accept flat-rate financing from dealers or private financiers without converting to effective APR.',
    },
    mistakes: [
      'Assuming 8% flat is cheaper than 12% reducing simply because 8 is smaller than 12.',
      'Signing consumer-durable or showroom loans without asking for the reducing-balance APR inside the KFS.',
    ],
  },
  'amortization-calculator': {
    intro:
      'Use this Amortization Calculator to break monthly loan payments into principal reduction versus interest charges and measure how shorter terms cut borrowing costs.',
    steps: [
      'Enter loan principal, annual interest rate, and repayment term in years.',
      'Compare shorter vs longer amortization schedules below to spot interest savings.',
    ],
    rulesAndBenchmarks: [
      {
        heading: 'Front-Loaded Interest Mechanics',
        body: 'In early loan years, over 70%–80% of every fixed payment goes strictly toward interest, making early extra principal payments disproportionately valuable.',
      },
      {
        heading: 'Annual Prepayment Leverage',
        body: 'Adding just one extra payment every 12 months trims multiple years off a 20- to 30-year amortization schedule without straining monthly budgets.',
      },
    ],
    example: {
      scenario: 'Amortizing $200,000 at 6.5% over 30 years versus 15 years.',
      math: 'Monthly payment rises from $1,264 to $1,742, yet lifetime interest falls by over $142,000.',
      takeaway: 'Even rounding up monthly payments directly against principal shortens amortization silently.',
    },
    mistakes: [
      'Refinancing repeatedly back to 30-year schedules and resetting the interest-heavy amortization clock.',
      'Ignoring prepayment terms or assuming early extra payments reduce next month’s EMI instead of principal.',
    ],
  },
  'loan-calculator': {
    intro:
      'Use this Loan Calculator to estimate monthly EMI payments, lifetime bank interest, and total repayment across any personal, car, education, business, or housing loan in India.',
    steps: [
      'Enter the sanctioned loan amount you plan to borrow after deducting any upfront down payment.',
      'Set the lender annual interest rate and loan tenure in years using the slider or input box.',
      'Compare shorter and longer tenures in the live comparison table below before committing to a monthly EMI.',
    ],
    rulesAndBenchmarks: [
      {
        heading: 'RBI Key Fact Statement (KFS) Check Before Signing',
        body: 'Under Reserve Bank of India lending rules, banks and NBFCs must provide a standardized Key Fact Statement listing exact APR, processing fees, penal charges, and repayment schedule before loan disbursal.',
      },
      {
        heading: 'Prepayment Flexibility Cuts Lifetime Interest',
        body: 'Floating-rate individual loans in India allow penalty-free part-prepayments - paying just one extra EMI per year directly against principal slashes total interest on multi-year loans.',
      },
    ],
    example: {
      scenario: 'Borrowing ₹5,00,000 at 9.5% annual reducing interest over 5 years vs 3 years.',
      math: 'A 5-year tenure sets monthly EMI at ₹10,501 with ₹1,30,055 total interest, whereas finishing in 3 years raises EMI to ₹16,016 and cuts total interest down to ₹76,593.',
      takeaway: 'Choose the shortest loan tenure your net monthly household budget can absorb without interrupting emergency reserves or SIPs.',
    },
    mistakes: [
      'Judging affordability solely on the smallest monthly EMI without inspecting cumulative lifetime interest.',
      'Confusing flat dealer interest rates with bank reducing-balance rates when comparing loan offers.',
      'Forgetting to check CIBIL score and total FOIR debt ratio before submitting formal loan applications.',
    ],
  },
}

export function getCalculatorEditorialGuide(calculator: CalculatorDefinition): CalculatorEditorialGuide {
  if (GUIDE_ENTRIES[calculator.slug]) {
    return GUIDE_ENTRIES[calculator.slug]
  }
  return {
    intro: `Use our ${calculator.title} to model realistic inputs, test scenario trade-offs, and turn rough estimates into concrete personal finance numbers.`,
    steps: [
      'Adjust the sliders or type exact figures into each input box above.',
      'Review the primary result alongside the secondary breakdown and ratio bar.',
      'Check the scenario comparison table below to stress-test conservative and optimistic assumptions.',
    ],
    rulesAndBenchmarks: [
      {
        heading: 'Stress-Test Conservative Assumptions',
        body: 'Always test at least one downside case (lower returns, higher borrowing rates, or extra inflation) before committing long-term money.',
      },
    ],
    example: {
      scenario: `Modeling default inputs inside the ${calculator.title}.`,
      math: 'Changing either tenure or annual percentage by just 2% creates a major cumulative spread over multi-year timelines.',
      takeaway: 'Pair every calculation with liquid emergency savings before locking capital away.',
    },
    mistakes: [
      'Making big financial commitments on best-case assumptions without checking tax or fee drag.',
    ],
  }
}

export function buildCalculatorSecondaryTable(
  calculator: CalculatorDefinition,
  values: Record<string, number>,
): CalculatorProjectionTable {
  const c = calculator.currency ?? 'INR'
  const slug = calculator.slug
  const f = calculator.formula
  const category = (calculator.category ?? '').toLowerCase()

  if (slug === 'sip' || slug === 'step-up-sip' || slug === 'sip-emi') {
    const rate = Math.max(4, Math.min(20, num(values, 'rate', 12)))
    const amounts = [500, 3000, 5000, 15000]
    return {
      title: `Popular Monthly SIP Returns in India at ${fmtNum(rate, '% p.a.')}`,
      subtitle: 'Quick reference for ₹500, ₹3,000, ₹5,000, and ₹15,000 monthly SIP plans across 10 to 30 years',
      columns: ['Monthly SIP', '10 Years', '20 Years', '25 Years', '30 Years'],
      rows: amounts.map((m) => [
        `${fmtMoney(m, c)} / mo`,
        fmtMoney(monthlyFutureValue(m, rate, 10), c),
        fmtMoney(monthlyFutureValue(m, rate, 20), c),
        fmtMoney(monthlyFutureValue(m, rate, 25), c),
        fmtMoney(monthlyFutureValue(m, rate, 30), c),
      ]),
      caption: 'Values compound monthly at your active expected return rate - ideal for benchmarking large-cap or index fund SIP goals.',
    }
  }

  if (slug === 'target-amount' || slug === 'child-education' || slug === 'retirement') {
    const rate = Math.max(4, Math.min(20, num(values, 'rate', 12)))
    const goals = [2500000, 5000000, 10000000, 50000000]
    const labels = ['₹25 Lakh Goal', '₹50 Lakh Goal', '₹1 Crore Goal', '₹5 Crore Goal']
    return {
      title: `Monthly SIP Required for Major Indian Targets at ${fmtNum(rate, '% p.a.')}`,
      subtitle: 'Instant monthly SIP comparison from ₹25 lakh to ₹5 crore over 15 to 30-year horizons',
      columns: ['Target Corpus', '15 Years SIP', '20 Years SIP', '25 Years SIP', '30 Years SIP'],
      rows: goals.map((g, idx) => [
        labels[idx],
        fmtMoney(g / (monthlyFutureValue(1, rate, 15) || 1), c),
        fmtMoney(g / (monthlyFutureValue(1, rate, 20) || 1), c),
        fmtMoney(g / (monthlyFutureValue(1, rate, 25) || 1), c),
        fmtMoney(g / (monthlyFutureValue(1, rate, 30) || 1), c),
      ]),
      caption: 'Remember to factor Indian inflation when choosing between a ₹50 lakh and ₹5 crore future corpus.',
    }
  }

  if (slug === 'auto-loan-emi') {
    const loanPrincipal = Math.max(100000, num(values, 'carPrice', 1200000) - num(values, 'downPayment', 250000))
    const years = Math.max(1, Math.min(7, Math.round(num(values, 'years', 4))))
    const presets = [
      { label: 'New Car Bank Loan (9.0% p.a.)', rate: 9.0 },
      { label: 'Standard Auto Finance (10.25% p.a.)', rate: 10.25 },
      { label: 'Used Car Loan EMI (13.0% p.a.)', rate: 13.0 },
      { label: 'Electric / EV Green Auto Loan (8.75% p.a.)', rate: 8.75 },
    ]
    return {
      title: `New Car vs Used Car & Vehicle Loan EMI Comparison (${years}-Year Tenure)`,
      subtitle: `Side-by-side car loan EMI calculation on ${fmtMoney(loanPrincipal, c)} financed amount`,
      columns: ['Vehicle Loan Type', 'Annual Rate', 'Monthly Car EMI', 'Total Interest Cost'],
      rows: presets.map((p) => {
        const emi = calculateEmi(loanPrincipal, p.rate, years)
        const total = emi * years * 12
        return [p.label, `${p.rate.toFixed(2)}%`, fmtMoney(emi, c), fmtMoney(Math.max(0, total - loanPrincipal), c)]
      }),
      caption: 'Used car loans carry 3%–4.5% higher annual interest than new cars - shorten tenure or raise down payment to limit interest waste.',
    }
  }

  if (slug === 'home-loan-emi' || slug === 'loan-calculator' || f === 'loan' || slug === 'pmay-calculator') {
    const principal = Math.max(100000, num(values, 'principal', 3500000))
    const rate = Math.max(4, num(values, 'rate', 8.75))
    const years = Math.max(2, Math.round(num(values, 'years', slug === 'personal-loan-calculator' ? 4 : 20)))
    const baseEmi = calculateEmi(principal, rate, years)
    const baseTotal = baseEmi * years * 12
    const lowerRateEmi = calculateEmi(principal, Math.max(1, rate - 0.5), years)
    const shorterYears = Math.max(1, years - 3)
    const shorterEmi = calculateEmi(principal, rate, shorterYears)
    const prepaidPrincipal = Math.round(principal * 0.9)
    const prepaidEmi = calculateEmi(prepaidPrincipal, rate, years)
    return {
      title: `How Rate Cuts & Prepayments Reduce ${calculator.title} Cost`,
      subtitle: `Practical savings strategies tested on your ${fmtMoney(principal, c)} loan`,
      columns: ['Strategy', 'Monthly EMI', 'Total Interest', 'Interest Saved'],
      rows: [
        ['Current Baseline Plan', fmtMoney(baseEmi, c), fmtMoney(Math.max(0, baseTotal - principal), c), fmtMoney(0, c)],
        ['0.50% Rate Spread Reduction', fmtMoney(lowerRateEmi, c), fmtMoney(Math.max(0, lowerRateEmi * years * 12 - principal), c), fmtMoney(Math.max(0, baseTotal - lowerRateEmi * years * 12), c)],
        [`Cut Tenure by ${years - shorterYears} Years`, fmtMoney(shorterEmi, c), fmtMoney(Math.max(0, shorterEmi * shorterYears * 12 - principal), c), fmtMoney(Math.max(0, baseTotal - shorterEmi * shorterYears * 12), c)],
        ['10% Upfront Extra Principal', fmtMoney(prepaidEmi, c), fmtMoney(Math.max(0, prepaidEmi * years * 12 - prepaidPrincipal), c), fmtMoney(Math.max(0, (baseTotal - principal) - (prepaidEmi * years * 12 - prepaidPrincipal)), c)],
      ],
      caption: 'Making periodic lump-sum prepayments during the first 7 loan years produces the steepest interest savings.',
    }
  }

  if (slug === 'fixed-deposit' || slug === 'rd-calculator' || slug === 'ppf' || slug === 'ssy-calculator' || slug === 'scss-calculator' || slug === 'post-office-mis-calculator') {
    const grossRate = Math.max(5, Math.min(12, num(values, 'rate', 7.4)))
    const isExempt = slug === 'ppf' || slug === 'ssy-calculator'
    const rows = [
      ['0% Slab (Up to ₹12L New Regime w/ Rebate)', `${grossRate.toFixed(2)}%`, '₹0 annual tax', `${grossRate.toFixed(2)}%`, 'Highest post-tax keeper'],
      ['15% Slab (Mid-Income Salaried)', `${grossRate.toFixed(2)}%`, isExempt ? 'EEE Tax-Free' : `${(grossRate * 0.156).toFixed(2)}% drag`, isExempt ? `${grossRate.toFixed(2)}%` : `${(grossRate * 0.844).toFixed(2)}%`, isExempt ? 'Exempt from TDS' : 'Compare against Debt MFs'],
      ['20% Slab (High-Mid Bracket)', `${grossRate.toFixed(2)}%`, isExempt ? 'EEE Tax-Free' : `${(grossRate * 0.208).toFixed(2)}% drag`, isExempt ? `${grossRate.toFixed(2)}%` : `${(grossRate * 0.792).toFixed(2)}%`, isExempt ? 'Max ₹1.5L/yr cap' : 'Consider Arbitrage/Debt allocation'],
      ['30% Slab (Top Tax Bracket)', `${grossRate.toFixed(2)}%`, isExempt ? 'EEE Tax-Free' : `${(grossRate * 0.312).toFixed(2)}% drag`, isExempt ? `${grossRate.toFixed(2)}%` : `${(grossRate * 0.688).toFixed(2)}%`, 'Watch 6% inflation real yield'],
    ]
    return {
      title: `Post-Tax Real Return Impact on ${calculator.title} by Indian Income Slab`,
      subtitle: 'How FY 2026-27 tax brackets change effective annual yield before inflation',
      columns: ['Taxpayer Bracket', 'Headline Yield', 'Tax Impact (Incl. Cess)', 'Net Post-Tax Yield', 'Practical Takeaway'],
      rows,
      caption: 'Only PPF and Sukanya Samriddhi retain complete EEE tax exemption; bank FDs, RDs, POMIS, and SCSS tax accrued interest yearly.',
    }
  }

  return {
    title: `${calculator.title} Planning Benchmarks by Goal Horizon`,
    subtitle: `How time horizon and return stability shape real outcomes in Indian ${category || 'personal finance'} planning`,
    columns: ['Goal Window', 'Suggested Primary Asset Class', 'Liquidity Need', 'Key Risk Check'],
    rows: [
      ['0 – 2 Years (Near-Term)', 'Savings Account, Sweep-in FD, Liquid Fund', 'Instant to T+1 day', 'Zero equity volatility; verify ₹5L DICGC bank limit'],
      ['2 – 5 Years (Medium-Term)', 'Bank FD/RD Ladder, Short-Duration Debt, Conservative Hybrid', 'Scheduled maturity', 'Compare post-tax yield vs inflation drag'],
      ['5 – 10 Years (Wealth Building)', 'Flexi-Cap / Large-Cap Equity Mutual Funds, Balanced Advantage', 'Medium flexibility', 'Avoid panic redemptions during 10%–20% corrections'],
      ['10+ Years (Long-Term Freedom)', 'Index & Diversified Equity SIPs + EPF / PPF / NPS Core', 'Long compounding run', 'Step up contributions yearly and review asset mix annually'],
    ],
    caption: 'Matching asset choice cleanly to your goal timeline reduces both market panic and silent inflation loss.',
  }
}

export function getCalculatorExtendedGuide(calculator: CalculatorDefinition): CalculatorExtendedGuide {
  const category = (calculator.category ?? 'Personal finance').toLowerCase()
  const name = calculator.title

  if (category.includes('loan') || calculator.slug === 'home-loan-emi' || calculator.slug === 'auto-loan-emi' || calculator.slug === 'loan-calculator') {
    return {
      checklistTitle: `5-Point Loan Readiness Checklist Before Acting on ${name} Numbers`,
      checklistItems: [
        { label: 'CIBIL Score Above 750', detail: 'Check free annual reports across CIBIL and Experian - scores above 750 qualify for lower bank spread tiers.' },
        { label: 'Keep Total EMIs Under 35%–40%', detail: 'Maintain safe Fixed Obligations to Income Ratio (FOIR) including home, car, personal, and BNPL commitments.' },
        { label: 'Demand RBI Key Fact Statement (KFS)', detail: 'Inspect total Annual Percentage Rate (APR), processing GST, stamp charges, and penal interest clauses upfront.' },
        { label: 'Verify Zero Prepayment Penalty', detail: 'Confirm floating-rate foreclosure terms allow penalty-free extra payments whenever annual bonuses arrive.' },
        { label: 'Protect Emergency Buffer First', detail: 'Never drain all liquid savings for a vehicle or property down payment - keep 6 months of EMIs and bills separate.' },
      ],
      comparisonTitle: `Practical Options Compared When Planning With ${name}`,
      comparisonItems: [
        { option: 'Shorter Tenure vs Larger Loan', summary: 'Cutting tenure by 3–5 years slashes cumulative bank interest far more effectively than chasing a 0.15% dealer discount.', bestFor: 'Borrowers with stable salary cushion' },
        { option: 'Direct Bank Quote vs Dealer / App Loan', summary: 'PSU and major private banks quote transparent reducing rates, whereas dealer or instant app financing often hides flat-rate markups.', bestFor: 'Everyone avoiding hidden APR charges' },
        { option: 'Annual 1-EMI Prepayment vs Refinancing', summary: 'Paying 1 extra EMI yearly cuts years off your schedule without paying fresh balance-transfer legal or processing fees.', bestFor: 'Existing borrowers under 8.5%–9.5% loans' },
        { option: 'Higher Down Payment vs Zero-Down EMI', summary: 'Putting 20%+ upfront prevents negative equity on depreciating cars and cuts home-loan interest steeply.', bestFor: 'Savers with accumulated liquid corpus' },
      ],
    }
  }

  if (category.includes('tax') || category.includes('salary')) {
    return {
      checklistTitle: `5-Point Tax & Compliance Checklist for ${name}`,
      checklistItems: [
        { label: 'Compare New vs Old Tax Regime', detail: 'Budget FY 2026-27 keeps ₹12 lakh rebate protection in the New Regime; compute total tax under both regimes before locking tax-savers.' },
        { label: 'Reconcile Form 26AS & AIS Before ITR', detail: 'Verify every rupee of salary TDS, bank FD TDS, GST invoice, or capital-gain statement matches AIS records.' },
        { label: 'Check Eligible Advance Tax Dates', detail: 'When non-TDS tax liability crosses ₹10,000 in a year (e.g., capital gains or high FD interest), clear quarterly advance tax.' },
        { label: 'Keep PAN–Aadhaar Linked & Active', detail: 'Inoperative PAN automatically doubles standard TDS from 10% to 20% and blocks tax refunds.' },
        { label: 'Store Invoices & Contract Notes 8 Years', detail: 'Preserve purchase bills, rent receipts, and broker demat buy statements to verify cost basis cleanly.' },
      ],
      comparisonTitle: `Tax & Planning Alternatives Around ${name}`,
      comparisonItems: [
        { option: 'New Tax Regime (Default)', summary: 'Zero tax up to ₹12 lakh via Section 87A rebate (plus ₹75,000 salary standard deduction) with clean slabs and minimal paperwork.', bestFor: 'Taxpayers without big HRA + home-loan deductions' },
        { option: 'Old Tax Regime', summary: 'Allows HRA under 10(13A), ₹1.5L Section 80C, 80D health insurance, and ₹2L self-occupied home-loan interest deductions.', bestFor: 'High-deduction salaried homeowners or renters' },
        { option: 'Form 121 Nil-TDS Declaration', summary: 'Consolidates legacy 15G/15H forms to prevent unnecessary bank TDS if total annual tax liability is genuinely nil.', bestFor: 'Retirees and low-income depositors' },
        { option: 'Direct Filing vs CA Review', summary: 'Straight salary ITR-1 is quick online; multi-asset capital gains, F&O, or business GST warrant qualified CA review.', bestFor: 'Complex multi-source income years' },
      ],
    }
  }

  return {
    checklistTitle: `5-Point Smart Investor Checklist Before Using ${name}`,
    checklistItems: [
      { label: 'Emergency Cushion Funded First', detail: 'Verify 6 months of essential household expenses sit safely accessible before locking capital into market-linked plans.' },
      { label: 'Verify Term Life & Health Cover', detail: 'Protect dependants with pure term insurance (10×–15× annual income) and family health insurance separate from employer cover.' },
      { label: 'Match Horizon to Asset Risk', detail: 'Avoid volatile equity for goals inside 3 years; commit 7+ year wealth goals consistently to low-cost index or flexi-cap funds.' },
      { label: 'Check Direct Plan & Fee Ratios', detail: 'Inspect expense ratios, exit loads, lock-in windows (PPF 15y, SSY 21y, NPS 60 age), and DICGC ₹5 lakh bank insurance ceilings.' },
      { label: 'Keep Nominees & KYC Updated', detail: 'Verify PAN, bank mandate, and registered family nominees across every bank account, demat folio, EPF UAN, and NPS PRAN.' },
    ],
    comparisonTitle: `How Indian Investors Compare Options Alongside ${name}`,
    comparisonItems: [
      { option: 'Direct Equity / Index Mutual Funds', summary: 'Targets 10%–12%+ long-term growth with 12.5% LTCG tax above ₹1.25 lakh/year; ideal for 7–30 year goals.', bestFor: 'Inflation-beating retirement and child goals' },
      { option: 'PPF / EPF / SSY (EEE Debt)', summary: 'Government-backed 7.1%–8.25% tax-free compounding with sovereign safety and long lock-in discipline.', bestFor: 'Tax-free debt foundation inside balanced portfolios' },
      { option: 'Bank Fixed Deposits / RDs', summary: 'Predictable quarterly-compounded returns insured up to ₹5L per bank by DICGC, though interest taxes yearly at slab rate.', bestFor: 'Emergency reserves and 1–3 year targets' },
      { option: 'Step-Up Automated Investing', summary: 'Increasing monthly contributions 8%–10% every appraisal year adds substantial extra compounding without squeezing Year 1 salary.', bestFor: 'Salaried earners growing income annually' },
    ],
  }
}
