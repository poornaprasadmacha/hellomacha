import type { CalculatorDefinition } from './calculatorData'

export interface CalculatorFaq {
  question: string
  answer: string
}

export interface CalculatorSource {
  name: string
  url: string
}

export interface CalculatorRelatedGuide {
  title: string
  href: string
}

const CUSTOM_SEO_TITLES: Record<string, string> = {
  sip: 'SIP Calculator (2027): Mutual Fund Returns | HelloMacha',
  'step-up-sip': 'Step-Up SIP Calculator (2027) India Free | HelloMacha',
  'delay-cost': 'Cost of Delaying SIP Calculator India | HelloMacha',
  'target-amount': 'Target Amount SIP Calculator (2027) India | HelloMacha',
  'child-education': 'Child Education Planner (2027) – SIP Cost | HelloMacha',
  retirement: 'Retirement Planner (2027): Corpus & SIP | HelloMacha',
  swp: 'SWP with Estate Planner (2027) – Monthly | HelloMacha',
  'fixed-monthly-withdrawal': 'Fixed Monthly Withdrawal Calculator India | HelloMacha',
  'sip-emi': 'SIP with EMI Planner (2027): Compare Cost | HelloMacha',
  lumpsum: 'Lumpsum Calculator (2027): Fund Growth | HelloMacha',
  inflation: 'Impact of Inflation Calculator India (2027) | HelloMacha',
  cagr: 'CAGR Calculator (2027): Annual Growth Rate | HelloMacha',
  'fixed-deposit': 'Fixed Deposit Calculator (2027) – FD Interest | HelloMacha',
  ppf: 'PPF Calculator (2027): Maturity & Interest | HelloMacha',
  nps: 'NPS Calculator (2027): Pension & Corpus | HelloMacha',
  epf: 'EPF Calculator (2027): PF Balance & Corpus | HelloMacha',
  'home-loan-emi': 'Home Loan EMI Calculator (2027) – Interest | HelloMacha',
  'house-affordability': 'House Affordability Calculator India (2027) | HelloMacha',
  'debt-to-income': 'Debt-to-Income Ratio Calculator India | HelloMacha',
  'down-payment': 'Down Payment Calculator (2027): Home Goal | HelloMacha',
  'rent-vs-buy': 'Rent vs Buy Calculator India (2027) Guide | HelloMacha',
  'auto-loan-emi': 'Auto Loan Calculator (2027): Car Loan EMI | HelloMacha',
  'net-worth': 'Net Worth Calculator (2027): India Assets | HelloMacha',
  'bond-yield': 'Bond Yield Calculator (2027): YTM & Return | HelloMacha',
  'compound-interest': 'Compound Interest Calculator (2027) India | HelloMacha',
  'present-value': 'Present Value Calculator (2027): Discount | HelloMacha',
  'annuity-payout': 'Annuity Payout Calculator (2027) – Income | HelloMacha',
  'apr-calculator': 'APR Calculator (2027): True Loan Rate | HelloMacha',
  'ssy-calculator': 'Sukanya Samriddhi Yojana Calculator (2027) | HelloMacha',
  'scss-calculator': 'Senior Citizens Savings Scheme Calculator 2027 | HelloMacha',
  'rd-calculator': 'Recurring Deposit Calculator (2027) India | HelloMacha',
  'hra-calculator': 'HRA Exemption Calculator (2027) Tax Rules | HelloMacha',
  'gst-calculator': 'GST Calculator (2027): Tax & Invoice Total | HelloMacha',
  'apy-calculator': 'Atal Pension Yojana Planner (2027) India | HelloMacha',
  'tds-calculator': 'TDS Calculator (2027): Net Payment & Tax | HelloMacha',
  'pmay-calculator': 'PMAY Subsidy Estimator (2027): Home Loan | HelloMacha',
  'gratuity-calculator': 'Gratuity Calculator (2027): Payout Formula | HelloMacha',
  'post-office-mis-calculator': 'Post Office MIS Calculator (2027) Monthly | HelloMacha',
  'mudra-loan-emi-calculator': 'Mudra Loan EMI Calculator (2027) MSME Tool | HelloMacha',
  'stamp-duty-calculator': 'Stamp Duty Calculator (2027): Property Tax | HelloMacha',
  'capital-gains-calculator': 'Capital Gains Calculator (2027) Tax Tool | HelloMacha',
  'personal-loan-calculator': 'Personal Loan Calculator (2027): Check EMI | HelloMacha',
  'business-loan-calculator': 'Business Loan Calculator (2027): MSME EMI | HelloMacha',
  'loan-calculator': 'Loan Calculator (2027): Check EMI & Interest | HelloMacha',
  'fire-calculator': 'FIRE Calculator (2027): Early Retirement | HelloMacha',
  'flat-vs-reducing-rate-calculator': 'Flat vs Reducing Rate Calculator (2027) | HelloMacha',
  'amortization-calculator': 'Amortization Calculator (2027): Loan Plan | HelloMacha',
}

export function getCalculatorSeoTitle(calculator: CalculatorDefinition): string {
  const mapped = CUSTOM_SEO_TITLES[calculator.slug]
  if (mapped && mapped.length >= 45 && mapped.length <= 60) {
    return mapped
  }
  const direct = `${calculator.title} | HelloMacha`
  if (direct.length >= 50 && direct.length <= 60) return direct
  const withYear = `${calculator.title} (2027) | HelloMacha`
  if (withYear.length <= 60) return withYear
  return `${calculator.title} | HelloMacha`.slice(0, 60)
}

export function getCalculatorSeoDescription(calculator: CalculatorDefinition): string {
  const baseDescriptions: Record<string, string> = {
    sip: 'Calculate mutual fund returns free with our SIP Calculator for India. Compare yearly corpus growth, formula, and wealth projections today.',
    'step-up-sip': 'Use our free Step-Up SIP Calculator to project wealth from annual salary increases. Compare flat vs stepped-up mutual fund SIP growth now.',
    'delay-cost': 'Calculate what waiting costs using our Cost of Delaying SIP Calculator. Compare starting today versus delaying by 1 to 10 years right now.',
    'target-amount': 'Find your exact monthly SIP with our Target Amount SIP Calculator. Plan ₹50 lakh or ₹1 crore milestones across realistic return rates today.',
    'child-education': 'Plan future tuition costs with our Child Education Planner. Factor education inflation and calculate your monthly mutual fund SIP right now.',
    retirement: 'Estimate your inflation-adjusted retirement corpus using our Retirement Planner. Calculate the monthly SIP required to retire comfortably today.',
    swp: 'Test how long your corpus lasts with our SWP with Estate Planner. Model monthly withdrawals, returns, and remaining wealth scenarios now.',
    'fixed-monthly-withdrawal': 'Calculate sustainable monthly income using our Fixed Monthly Withdrawal Calculator. Compare lump-sum withdrawal scenarios over 10 to 30 years.',
    'sip-emi': 'Compare investing versus debt using our SIP with EMI Planner. Measure potential wealth buildup alongside monthly loan commitments today.',
    lumpsum: 'Project one-time investment growth free with our Lumpsum Calculator. Compare compound returns across 1 to 30 years for Indian investors now.',
    inflation: 'Measure future purchasing power with our Impact of Inflation Calculator. Adjust goals for 6% to 12% Indian cost inflation accurately today.',
    cagr: 'Compute annualized growth fast with our CAGR Calculator. Compare multi-year returns across mutual funds, gold, or property cleanly today.',
    'fixed-deposit': 'Calculate bank maturity value free using our Fixed Deposit Calculator. Compare quarterly compounded FD interest and tax impact in India now.',
    ppf: 'Project 15-year tax-free growth using our PPF Calculator for India. Check Public Provident Fund maturity value, total deposits, and interest now.',
    nps: 'Estimate retirement savings with our NPS Calculator. Model National Pension System corpus growth, annuity rules, and tax planning today.',
    epf: 'Project provident fund wealth with our EPF Calculator. Calculate employee and employer PF contributions with annual interest in India today.',
    'home-loan-emi': 'Check monthly EMIs free with our Home Loan EMI Calculator. Compare interest costs across 10, 20, and 30-year tenures and plan prepayments now.',
    'house-affordability': 'Find your realistic budget with our House Affordability Calculator. Compare monthly income, down payment, and safe loan EMI limits today.',
    'debt-to-income': 'Check bank loan eligibility using our Debt-to-Income Ratio Calculator. Measure EMIs against gross income and lower your DTI ratio today.',
    'down-payment': 'Plan house savings using our Down Payment Calculator. Calculate your target 20% corpus and months needed to save steadily starting today.',
    'rent-vs-buy': 'Compare housing costs free with our Rent vs Buy Calculator for India. Weigh EMI, down payment, maintenance, and appreciation clearly today.',
    'auto-loan-emi': 'Calculate car finance EMIs with our Auto Loan Calculator. Compare 3-year versus 7-year loan interest and down payments before buying today.',
    'net-worth': 'Track true financial health using our Net Worth Calculator. Add investments and cash, subtract loans, and check net assets clearly today.',
    'bond-yield': 'Calculate current yield and YTM using our Bond Yield Calculator. Compare bond prices, coupon payouts, and maturity returns accurately now.',
    'compound-interest': 'Model compounding frequency free with our Compound Interest Calculator. Compare monthly, quarterly, and annual interest growth clearly today.',
    'present-value': 'Find what future money is worth now with our Present Value Calculator. Discount future cash flows at your target rate accurately today.',
    'annuity-payout': 'Estimate regular income free using our Annuity Payout Calculator. Compare monthly corpus payouts across rates and 10 to 30-year horizons now.',
    'apr-calculator': 'Uncover hidden fees with our APR Calculator. Measure true annual loan percentage rate including processing charges before borrowing today.',
    'ssy-calculator': 'Project 21-year tax-free growth using our Sukanya Samriddhi Yojana Calculator. Plan deposits, government rates, and daughter goals in India now.',
    'scss-calculator': 'Estimate quarterly pension income with our Senior Citizens Savings Scheme Calculator. Check ₹30 lakh deposit limits and SCSS returns clearly now.',
    'rd-calculator': 'Calculate bank maturity value free using our Recurring Deposit Calculator. Model monthly RD deposits with quarterly compounding in India today.',
    'hra-calculator': 'Estimate Section 10(13A) tax relief with our HRA Exemption Calculator. Compare salary, rent paid, and metro versus non-metro rules today.',
    'gst-calculator': 'Calculate tax amounts fast with our GST Calculator. Break down 5%, 12%, 18%, or 28% GST slabs and final invoice totals cleanly right now.',
    'apy-calculator': 'Estimate monthly pension savings with our Atal Pension Yojana Planner. Model age-based retirement contributions and monthly income targets now.',
    'tds-calculator': 'Check tax deductions fast with our TDS Calculator. Estimate gross payment, Tax Deducted at Source, and net payout before invoicing today.',
    'pmay-calculator': 'Model interest subsidy impact with our PMAY Subsidy Estimator. Check illustrative home loan savings alongside tenure scenarios carefully now.',
    'gratuity-calculator': 'Calculate statutory payout using our Gratuity Calculator. Check the 15/26 formula across basic pay, DA, and completed service years today.',
    'post-office-mis-calculator': 'Project monthly payouts with our Post Office MIS Calculator. Estimate POMIS interest income and ₹9L/₹15L deposit limits cleanly today.',
    'mudra-loan-emi-calculator': 'Plan small-business EMIs free with our Mudra Loan EMI Calculator. Compare Shishu, Kishore, and Tarun repayment schedules accurately today.',
    'stamp-duty-calculator': 'Budget registration charges with our Stamp Duty Calculator. Estimate state stamp duty percentage and fixed registration fees before buying now.',
    'capital-gains-calculator': 'Estimate profit tax fast using our Capital Gains Calculator. Model sale price, purchase cost, expenses, and applicable tax slabs clearly today.',
    'personal-loan-calculator': 'Compare monthly EMIs free with our Personal Loan Calculator. Check total interest burden across 1 to 5-year tenures before borrowing today.',
    'business-loan-calculator': 'Plan working-capital EMIs using our Business Loan Calculator. Compare interest rates, shorter tenures, and total loan repayment costs today.',
    'loan-calculator': 'Calculate monthly EMIs free with our Loan Calculator for India. Compare total interest, repayment, and tenure scenarios right now.',
    'fire-calculator': 'Calculate your financial independence target with our FIRE Calculator. Compare Lean, Standard, and Coast FIRE numbers adjusted for inflation.',
    'flat-vs-reducing-rate-calculator': 'Expose hidden loan costs with our Flat vs Reducing Rate Calculator. Compare flat quotes against true reducing-balance interest rates today.',
    'amortization-calculator': 'Inspect loan principal versus interest using our Amortization Calculator. Compare monthly payments across tenures before signing any loan now.',
  }

  const candidate = baseDescriptions[calculator.slug]
  if (candidate && candidate.length >= 120 && candidate.length <= 150) {
    return candidate
  }
  const regionLabel = calculator.region === 'United States' ? 'U.S.' : 'India'
  const built = `Calculate scenarios free with our ${calculator.title} for ${regionLabel}. Compare formulas, worked examples, and key trade-offs today.`
  if (built.length <= 150 && built.length >= 120) return built
  return candidate ? candidate.slice(0, 150) : built.slice(0, 150)
}

const OFFICIAL_SOURCES: Record<string, CalculatorSource[]> = {
  mutualFunds: [
    { name: 'AMFI India - Mutual Fund & SIP Basics', url: 'https://www.amfiindia.com/' },
    { name: 'SEBI Investor Education Portal', url: 'https://investor.sebi.gov.in/' },
    { name: 'Income Tax Department India - Capital Gains Rules', url: 'https://www.incometax.gov.in/' },
  ],
  bankingAndFds: [
    { name: 'Reserve Bank of India (RBI) - Deposit & Interest Guidelines', url: 'https://www.rbi.org.in/' },
    { name: 'DICGC - ₹5 Lakh Bank Deposit Insurance Cover', url: 'https://www.dicgc.org.in/' },
    { name: 'Income Tax Department India - Interest Tax Rules', url: 'https://www.incometax.gov.in/' },
  ],
  postOfficeSchemes: [
    { name: 'India Post - Small Savings & Post Office Schemes', url: 'https://www.indiapost.gov.in/' },
    { name: 'Reserve Bank of India (RBI) - Small Savings Notifications', url: 'https://www.rbi.org.in/' },
    { name: 'Income Tax Department India - Section 80C & Tax Rules', url: 'https://www.incometax.gov.in/' },
  ],
  retirementSchemes: [
    { name: 'EPFO - Employees’ Provident Fund Official Portal', url: 'https://www.epfindia.gov.in/' },
    { name: 'NPS Trust - National Pension System Resources', url: 'https://www.npstrust.org.in/' },
    { name: 'Income Tax Department India - Retirement Tax Rules', url: 'https://www.incometax.gov.in/' },
  ],
  loansAndHousing: [
    { name: 'Reserve Bank of India (RBI) - Retail Lending & EMI Rules', url: 'https://www.rbi.org.in/' },
    { name: 'SEBI Investor Education - Financial Planning Basics', url: 'https://investor.sebi.gov.in/' },
    { name: 'Income Tax Department India - Housing & Loan Deductions', url: 'https://www.incometax.gov.in/' },
  ],
  taxAndSalary: [
    { name: 'Income Tax Department, Government of India - e-Filing Portal', url: 'https://www.incometax.gov.in/' },
    { name: 'GST Portal - Official Goods & Services Tax Council', url: 'https://www.gst.gov.in/' },
    { name: 'Reserve Bank of India (RBI) - Official Portal', url: 'https://www.rbi.org.in/' },
  ],
}

export function getCalculatorSources(calculator: CalculatorDefinition): CalculatorSource[] {
  switch (calculator.slug) {
    case 'sip':
    case 'step-up-sip':
    case 'delay-cost':
    case 'target-amount':
    case 'child-education':
    case 'sip-emi':
    case 'lumpsum':
    case 'cagr':
    case 'swp':
    case 'fixed-monthly-withdrawal':
    case 'fire-calculator':
    case 'inflation':
      return OFFICIAL_SOURCES.mutualFunds
    case 'ppf':
    case 'ssy-calculator':
    case 'scss-calculator':
    case 'post-office-mis-calculator':
      return OFFICIAL_SOURCES.postOfficeSchemes
    case 'epf':
    case 'nps':
    case 'apy-calculator':
    case 'retirement':
    case 'annuity-payout':
      return OFFICIAL_SOURCES.retirementSchemes
    case 'fixed-deposit':
    case 'rd-calculator':
    case 'compound-interest':
    case 'present-value':
    case 'bond-yield':
      return OFFICIAL_SOURCES.bankingAndFds
    case 'hra-calculator':
    case 'gst-calculator':
    case 'tds-calculator':
    case 'gratuity-calculator':
    case 'capital-gains-calculator':
    case 'stamp-duty-calculator':
      return OFFICIAL_SOURCES.taxAndSalary
    default:
      return OFFICIAL_SOURCES.loansAndHousing
  }
}

export function getCalculatorRelatedGuides(slug: string): CalculatorRelatedGuide[] {
  const map: Record<string, CalculatorRelatedGuide[]> = {
    sip: [
      { title: 'Best Mutual Fund: 5-4-3-2-1 Rule for Indian Investors', href: '/best-mutual-fund-5-4-3-2-1-rule' },
      { title: 'Term Insurance vs ULIP: Why Mutual Funds Separately Win', href: '/term-insurance-vs-ulip-separate-mutual-funds' },
    ],
    'step-up-sip': [
      { title: 'Save Money on a Tight Budget: Start With Just ₹100', href: '/save-money-on-a-tight-budget-start-with-100' },
      { title: 'Best Mutual Fund: 5-4-3-2-1 Rule for Indian Investors', href: '/best-mutual-fund-5-4-3-2-1-rule' },
    ],
    'delay-cost': [
      { title: 'Build Wealth: 7 Proven Money Laws for Long-Term Success', href: '/build-wealth-7-proven-money-laws' },
      { title: 'How to Build a ₹1 Crore Plan From a Real Salary', href: '/earn-1-crore-real-story-plan' },
    ],
    'target-amount': [
      { title: 'How to Build a ₹1 Crore Plan From a Real Salary', href: '/earn-1-crore-real-story-plan' },
      { title: 'Best Mutual Fund: 5-4-3-2-1 Rule for Indian Investors', href: '/best-mutual-fund-5-4-3-2-1-rule' },
    ],
    'child-education': [
      { title: 'Best Mutual Fund: 5-4-3-2-1 Rule for Indian Investors', href: '/best-mutual-fund-5-4-3-2-1-rule' },
      { title: 'Term Insurance vs ULIP: Protect Goals & Invest Separately', href: '/term-insurance-vs-ulip-separate-mutual-funds' },
    ],
    retirement: [
      { title: 'How to Generate Passive Income in India Through Investments', href: '/passive-income-in-india-through-investments' },
      { title: 'New EPF Withdrawal & Compliance Rules (2027)', href: '/new-epf-rules-2026' },
    ],
    'fire-calculator': [
      { title: 'How to Generate Passive Income in India Through Investments', href: '/passive-income-in-india-through-investments' },
      { title: 'How to Achieve Financial Freedom on a Low Salary', href: '/financial-freedom-low-salary' },
    ],
    swp: [
      { title: 'How to Generate Passive Income in India Through Investments', href: '/passive-income-in-india-through-investments' },
      { title: 'Tax on FD Interest in India (FY 2026–27 Rules)', href: '/tax-on-fd-interest-india-rules-2026' },
    ],
    'fixed-monthly-withdrawal': [
      { title: 'How to Generate Passive Income in India Through Investments', href: '/passive-income-in-india-through-investments' },
      { title: 'Tax on FD Interest in India (FY 2026–27 Rules)', href: '/tax-on-fd-interest-india-rules-2026' },
    ],
    'fixed-deposit': [
      { title: 'Tax on FD Interest in India (FY 2026–27 Rules)', href: '/tax-on-fd-interest-india-rules-2026' },
      { title: 'Emergency Fund Planning: How Much Do You Really Need?', href: '/emergency-fund-how-much-do-you-need' },
    ],
    'rd-calculator': [
      { title: 'Save Money on a Tight Budget: Start With Just ₹100', href: '/save-money-on-a-tight-budget-start-with-100' },
      { title: 'Tax on FD Interest in India (FY 2026–27 Rules)', href: '/tax-on-fd-interest-india-rules-2026' },
    ],
    epf: [
      { title: 'New EPF Rules 2027: Withdrawal, Passbook & Wage Ceiling', href: '/new-epf-rules-2026' },
      { title: 'How to File ITR Online in India Step-by-Step', href: '/how-to-file-itr-online-india' },
    ],
    'home-loan-emi': [
      { title: 'Home Loan Interest: 7 Practical Ways to Reduce It and Save Lakhs', href: '/home-loan-interest-reduction' },
      { title: 'Before Buying Your Rented House, Check These Financial Numbers', href: '/buying-your-rented-house-financial-checklist' },
    ],
    'rent-vs-buy': [
      { title: 'Before Buying Your Rented House, Check These Financial Numbers', href: '/buying-your-rented-house-financial-checklist' },
      { title: 'Land vs Mutual Funds: A Real Story That Made Me Think', href: '/land-vs-mutual-funds' },
    ],
    'house-affordability': [
      { title: 'Before Buying Your Rented House, Check These Financial Numbers', href: '/buying-your-rented-house-financial-checklist' },
      { title: 'Home Loan Interest: 7 Practical Ways to Reduce It and Save Lakhs', href: '/home-loan-interest-reduction' },
    ],
    'down-payment': [
      { title: 'How to Buy Land With Low Salary in India: A Practical Plan', href: '/how-to-buy-land-with-low-salary' },
      { title: 'Emergency Fund Planning: How Much Do You Really Need?', href: '/emergency-fund-how-much-do-you-need' },
    ],
    'stamp-duty-calculator': [
      { title: 'Before Buying Your Rented House, Check These Financial Numbers', href: '/buying-your-rented-house-financial-checklist' },
      { title: 'How to Buy Land With Low Salary in India: A Practical Plan', href: '/how-to-buy-land-with-low-salary' },
    ],
    'hra-calculator': [
      { title: 'How to File ITR Online in India Step-by-Step', href: '/how-to-file-itr-online-india' },
      { title: 'Tax on FD Interest in India (FY 2026–27 Rules)', href: '/tax-on-fd-interest-india-rules-2026' },
    ],
    'tds-calculator': [
      { title: 'Tax on FD Interest in India (FY 2026–27 Rules)', href: '/tax-on-fd-interest-india-rules-2026' },
      { title: 'How to File ITR Online in India Step-by-Step', href: '/how-to-file-itr-online-india' },
    ],
    'gst-calculator': [
      { title: 'Best Billing Software for Small Business in India', href: '/best-billing-software-small-business-india' },
      { title: 'Pricing Strategy in Business: Complete Practical Guide', href: '/pricing-strategy-in-business' },
    ],
    'business-loan-calculator': [
      { title: '21 Powerful Business Strategies for Small Entrepreneurs', href: '/21-powerful-business-strategies' },
      { title: 'How Rich People Use Debt to Build Wealth (Without Becoming Poor)', href: '/how-rich-people-use-debt-to-build-wealth' },
    ],
    'mudra-loan-emi-calculator': [
      { title: 'Best Billing Software for Small Business in India', href: '/best-billing-software-small-business-india' },
      { title: 'Never Be a Surety for Someone Else’s Loan', href: '/never-be-a-surety-for-someone-elses-loan' },
    ],
    'personal-loan-calculator': [
      { title: 'Middle Class ₹20,000 Salary & ₹40 Lakh Debt Recovery Story', href: '/middle-class-20000-salary-40-lakh-debt-financial-freedom' },
      { title: 'Never Be a Surety for Someone Else’s Loan', href: '/never-be-a-surety-for-someone-elses-loan' },
    ],
    'loan-calculator': [
      { title: 'Home Loan Interest: 7 Practical Ways to Reduce It and Save Lakhs', href: '/home-loan-interest-reduction' },
      { title: 'Never Be a Surety for Someone Else’s Loan', href: '/never-be-a-surety-for-someone-elses-loan' },
    ],
  }

  return (
    map[slug] ?? [
      { title: 'Personal Finance Tips: 90-Day Plan for Financial Freedom', href: '/personal-finance-tips' },
      { title: 'Emergency Fund Planning: How Much Do You Really Need?', href: '/emergency-fund-how-much-do-you-need' },
    ]
  )
}

const SLUG_FAQS: Record<string, CalculatorFaq[]> = {
  sip: [
    { question: 'How does the SIP Calculator compute mutual fund returns?', answer: 'Our monthly SIP calculator uses the annuity future value formula FV = P × [((1 + i)^n − 1) / i], where P is your monthly SIP installment, i is monthly expected return (annual rate ÷ 12), and n is total months invested.' },
    { question: 'How much will ₹500, ₹3,000, ₹5,000, or ₹15,000 per month SIP become over 10 to 30 years?', answer: 'At an illustrative 12% annualized return: a ₹500 monthly SIP reaches ~₹1.12 lakh in 10 years, ~₹4.60 lakh in 20 years, and ~₹15.40 lakh in 30 years; ₹3,000/month for 25 years reaches ~₹51.07 lakh; ₹5,000/month grows to ~₹85.11 lakh in 25 years and ~₹1.54 crore in 30 years; and ₹15,000/month for 30 years builds roughly ₹4.62 crore pre-tax.' },
    { question: 'What return assumption works best in a Large Cap SIP Calculator in India?', answer: 'Diversified large-cap and Nifty 50 index mutual funds in India have historically compounded near 10% to 12% over 10+ year horizons. Running scenarios between 10% and 12% inside this SIP calculator India tool gives a realistic planning cushion.' },
    { question: 'Can I pause or stop my monthly SIP without a bank penalty?', answer: 'Yes. Open-ended mutual fund SIPs in India let you pause, step up, or stop future monthly installments anytime through your AMC, MFCentral, or broker portal without exit lock-in penalties (only ELSS tax-saver units lock for 3 years).' },
    { question: 'Are SIP calculator gains tax-free at withdrawal in FY 2026-27?', answer: 'No. Equity mutual fund units held over 12 months attract 12.5% Long-Term Capital Gains (LTCG) tax above the ₹1.25 lakh annual exemption limit, while redemptions inside 12 months attract 20% Short-Term Capital Gains (STCG) tax.' },
    { question: 'Should I choose Direct or Regular mutual fund plans for my monthly SIP?', answer: 'Direct mutual fund plans exclude ongoing distributor commissions and carry lower annual expense ratios, allowing roughly 0.5% to 1.0% extra annual compounding to stay in your portfolio over 15 to 30 years.' },
  ],
  'step-up-sip': [
    { question: 'Why does a Step-Up SIP beat a flat monthly SIP?', answer: 'Because your income usually rises each year, increasing your SIP by 8%–10% annually captures salary increments automatically and can more than double your 20-year maturity value.' },
    { question: 'How often does this Step-Up SIP Calculator raise contributions?', answer: 'It increases your monthly contribution once every 12 months by your chosen step-up percentage, keeping deposits monthly at month-end.' },
    { question: 'What happens if I skip a step-up in a tight year?', answer: 'Mutual fund top-up mandates are flexible: you can pause or edit your step-up rule before the next anniversary date without cancelling the underlying SIP.' },
    { question: 'What is a safe annual step-up percentage to enter?', answer: 'Most salaried earners pick 5% to 10% so contributions grow steadily alongside annual appraisals without squeezing household cash flow.' },
  ],
  'delay-cost': [
    { question: 'How does this SIP Delay Calculator quantify waiting 1 to 5 years?', answer: 'This SIP delay calculator compares two identical end dates: starting your monthly SIP today versus delaying start by 1 to 10 years, showing the exact compound growth lost during the uninvested gap.' },
    { question: 'Why does delaying a SIP by 5 years hurt final wealth so much?', answer: 'Delaying removes your longest-compounding early installments whose returns compound for 15 to 25 years, so lost wealth often exceeds the skipped monthly deposits several times over.' },
    { question: 'Does investing more later completely erase a 5-year SIP delay?', answer: 'Not easily. Catching up typically requires doubling monthly contributions or extending retirement by 3 to 5 years, which strains household cash flow compared to starting small right away.' },
    { question: 'What return rate and horizon work best inside this SIP delay calculator?', answer: 'Test 15 to 25 years at conservative 10%–12% equity returns to see why consistent early SIPs outperform delaying in search of the perfect market bottom.' },
    { question: 'Is starting with ₹500 or ₹1,000 today better than waiting for a higher salary?', answer: 'Yes. Starting a ₹500 or ₹1,000 monthly SIP immediately starts the compounding clock and builds automatic investing discipline before expenses expand.' },
  ],
  'target-amount': [
    { question: 'How much monthly SIP is needed for ₹50 lakh in 20 years in India?', answer: 'At an expected 12% annual return, reaching ₹50 lakh in 20 years requires roughly ₹5,436 per month (₹13.05 lakh total invested). At 10%, you need around ₹6,951/month - always compare both scenarios in this target SIP calculator.' },
    { question: 'How much SIP is needed for ₹5 crore in 30 years?', answer: 'At 12% p.a. over 30 years, reaching ₹5 crore needs roughly ₹16,232 per month - or starting smaller at ₹8,000–₹10,000/month with an annual 10% Step-Up SIP as your salary grows.' },
    { question: 'How does the Target Amount SIP Calculator work backwards?', answer: 'It divides your future goal amount by the future value of a ₹1 monthly SIP across your tenure and return rate to solve for the exact monthly debit needed starting today.' },
    { question: 'Should my target corpus include future Indian inflation?', answer: 'Yes. Always convert today’s goal cost (such as ₹50 lakh or ₹1 crore) into future inflated rupees using 6%–8% inflation before calculating the required monthly SIP.' },
    { question: 'Does a target SIP guarantee hitting ₹50 lakh or ₹5 crore on the exact date?', answer: 'No. Equity returns fluctuate year to year, so review your folio yearly and shift accumulated profits gradually into safer liquid or short-term debt funds 2–3 years before the deadline.' },
  ],
  'child-education': [
    { question: 'How does a Child Education Fund Calculator online estimate future fees?', answer: 'This child education plan calculator India tool compounds today’s college fee at annual education inflation (often 8%–10% in India) and solves for the monthly SIP required before admission year.' },
    { question: 'Why should education inflation be higher than 6% in India?', answer: 'Private engineering, medical, MBA, and overseas tuition plus hostel fees historically rise 8% to 12% annually, outpacing standard CPI household inflation.' },
    { question: 'Should parents buy a child ULIP plan or invest via mutual fund SIP?', answer: 'Pure term life insurance for the earning parent plus separate mutual fund SIPs usually outperforms bundled child ULIP or traditional endowment plans by avoiding heavy policy charges and 5-year lock-ins.' },
    { question: 'When should I move my child education fund from equity to safe debt?', answer: 'Begin transferring corpus out of equity funds into liquid funds, arbitrage funds, or fixed deposits roughly 2 to 3 years before college admission so sudden market volatility never forces an expensive education loan.' },
    { question: 'How often should parents recalculate education funding needs?', answer: 'Re-run the numbers every 1–2 years as your child’s stream, domestic vs international plans, and fee estimates clarify.' },
  ],
  retirement: [
    { question: 'How does this Retirement Planner estimate your target corpus?', answer: 'It inflates your current monthly expenses to your retirement age and multiplies annual future spending by 25 (representing a 4% initial withdrawal baseline).' },
    { question: 'Why does retirement corpus jump sharply when inflation changes by 1%?', answer: 'Over 20 to 30 years, compounding 6% versus 7% inflation widens future living costs significantly, requiring a larger starting corpus.' },
    { question: 'Should I depend solely on EPF or PPF for retirement?', answer: 'EPF and PPF provide steady, government-backed debt stability, though adding equity mutual funds or NPS equity allocation helps long-term growth beat lifestyle inflation.' },
    { question: 'What happens to taxes after retirement begins?', answer: 'Payouts from annuities, FDs, and post-retirement mutual fund SWPs face different tax treatments; plan withdrawal buckets carefully.' },
  ],
  swp: [
    { question: 'What does an SWP with Estate Planner calculate?', answer: 'It tracks your corpus month by month while applying expected returns and deducting fixed monthly withdrawals, showing remaining estate value or the month of depletion.' },
    { question: 'What is sequence-of-returns risk in an SWP?', answer: 'A sharp equity market drop during the first 2–3 years of retirement forces you to sell more mutual fund units for the same cash, exhausting corpus faster.' },
    { question: 'How can retirees protect an SWP from market crashes?', answer: 'Keep 24–36 months of living expenses in liquid funds or short-term FDs as a buffer while letting the growth bucket compound undisturbed.' },
    { question: 'Is SWP from equity mutual funds more tax-efficient than FD interest?', answer: 'For investors in 20%–30% tax brackets, each SWP withdrawal taxes only the capital-gain portion rather than the entire payout, unlike fully taxable FD interest.' },
  ],
  'fixed-monthly-withdrawal': [
    { question: 'How does Fixed Monthly Withdrawal differ from an SWP calculator?', answer: 'Instead of guessing whether a desired withdrawal survives, it solves mathematically for the exact level monthly payout that depletes your corpus cleanly to zero over N years.' },
    { question: 'Does this fixed withdrawal adjust automatically for inflation?', answer: 'No. The payout remains fixed in nominal rupees, meaning purchasing power slowly declines unless you keep an extra inflation buffer.' },
    { question: 'What happens if actual returns are 2% lower than entered?', answer: 'The portfolio runs out earlier than planned, so testing conservative 6%–8% returns gives a safer planning margin.' },
    { question: 'Is this better than buying an immediate annuity from an insurer?', answer: 'SWPs retain liquidity and principal control for heirs, whereas life annuities guarantee lifelong income at lower rates and typically lock up capital.' },
  ],
  'sip-emi': [
    { question: 'When does investing via SIP beat prepaying a loan EMI?', answer: 'Financially, if post-tax expected equity returns exceed your home loan interest rate over a 10+ year horizon, investing can outperform - though debt-free peace of mind still matters.' },
    { question: 'Should I invest in equity SIPs before clearing high-interest debt?', answer: 'Never. Personal loans and credit cards charge 12%–42% interest, so clear expensive unsecured debt before investing.' },
    { question: 'Why is paying extra principal on a home loan risk-free?', answer: 'Every rupee prepaid earns a guaranteed tax-free return equal to your home loan interest rate (e.g., ~8.5%).' },
    { question: 'Can I split surplus cash between EMI prepayment and SIPs?', answer: 'Yes - many Indian borrowers send 50% of annual bonuses toward principal prepayment while keeping monthly equity SIPs running smoothly.' },
  ],
  lumpsum: [
    { question: 'When is lumpsum investing riskier than a monthly SIP?', answer: 'Deploying a large sum just before a major market correction exposes 100% of your money to a sharp drawdown on day one.' },
    { question: 'What is a Systematic Transfer Plan (STP) for lumpsums?', answer: 'You park the lump sum inside a low-volatility liquid fund and transfer a fixed amount weekly or monthly into your target equity fund over 6–12 months.' },
    { question: 'Does lumpsum earn higher total rupees than spreading over 10 years?', answer: 'In rising markets, money invested earlier stays compounded longer - provided your time horizon is 7+ years to ride out interim dips.' },
    { question: 'Are lumpsum mutual fund gains taxed differently than SIPs?', answer: 'Same LTCG/STCG rates apply, though all lumpsum units share one purchase date for holding-period tax eligibility.' },
  ],
  inflation: [
    { question: 'What inflation rate should Indians use for long-term planning?', answer: 'Use ~6%–7% for general household spending and 8%–12% for private education and hospital healthcare costs.' },
    { question: 'How quickly does 6% inflation halve purchasing power?', answer: 'Under the Rule of 72 (72 ÷ 6 = 12), ₹1 lakh buys roughly half as much after just 12 years.' },
    { question: 'Why do traditional 6%–7% FDs lose real wealth for 30% taxpayers?', answer: 'A 7% bank FD drops to ~4.8% after 30% tax + cess, trailing 6% inflation and eroding real buying power.' },
    { question: 'Should emergency funds still sit in low-return liquid cash?', answer: 'Yes - emergency cash prioritizes instant safety and zero volatility over beating inflation.' },
  ],
  cagr: [
    { question: 'Why is CAGR better than simple absolute return percentages?', answer: 'Doubling your money (100% absolute gain) in 3 years equals ~26% CAGR, whereas doubling in 10 years equals only ~7.18% CAGR.' },
    { question: 'Can I use this CAGR Calculator for monthly SIPs?', answer: 'No. Because SIPs involve multiple monthly cash flows, use XIRR for recurring investments and reserve CAGR for single entry-to-exit comparisons.' },
    { question: 'Does a 15% historical CAGR guarantee 15% going forward?', answer: 'No. Asset returns revert toward long-term averages, and valuation entry points change future returns.' },
    { question: 'Should I adjust CAGR for inflation or taxes?', answer: 'Compare net post-tax CAGR against inflation to know your real wealth growth rate.' },
  ],
  'fixed-deposit': [
    { question: 'How is FD interest compounded in Indian banks?', answer: 'Most cumulative Indian bank FDs compound quarterly (4 times/year) and pay principal plus accrued interest at maturity.' },
    { question: 'Is FD interest taxed yearly even if I do not withdraw it?', answer: 'Yes. Under Indian tax rules, accrued FD interest is taxed every financial year at your slab rate, and banks deduct 10% TDS once bank interest exceeds ₹50,000 (₹1,00,000 for seniors).' },
    { question: 'Does DICGC cover protect all my Fixed Deposits?', answer: 'DICGC insures up to ₹5 lakh per depositor per insured bank (principal + interest combined). NBFC/company FDs are not covered by DICGC.' },
    { question: 'Why use FD laddering instead of locking everything into one FD?', answer: 'Splitting across staggered 1-, 2-, and 3-year FDs preserves liquidity and helps avoid premature withdrawal penalties.' },
  ],
  ppf: [
    { question: 'When should I deposit money into PPF to earn full monthly interest?', answer: 'Deposit before the 5th of each month - especially before 5 April for lump-sum annual deposits - since interest accrues on the lowest balance between the 5th and month-end.' },
    { question: 'What are the minimum, maximum, and lock-in rules for PPF?', answer: 'Minimum ₹500 and maximum ₹1,50,000 per financial year, with a 15-year maturity extendable indefinitely in 5-year blocks.' },
    { question: 'Does PPF still offer EEE tax-free returns?', answer: 'Yes. Under current rules, PPF interest and maturity proceeds remain exempt from tax under Exempt-Exempt-Exempt treatment (note Section 80C applies only under the Old Tax Regime).' },
    { question: 'Can I withdraw or take a loan from PPF before 15 years?', answer: 'Limited loans (years 3–6) and restricted partial withdrawals (from year 7 onward) are permitted under official India Post / bank rules.' },
  ],
  nps: [
    { question: 'What makes NPS unique for Indian retirement planning?', answer: 'NPS blends equity, corporate debt, and government bonds at very low fund management fees, with dedicated tax rules under Section 80CCD.' },
    { question: 'How much of my NPS corpus must go into an annuity at age 60?', answer: 'Under standard Tier I exit rules, at least 40% of the corpus must purchase a pension annuity, while up to 60% can be withdrawn lump sum tax-free (confirm latest PFRDA rules).' },
    { question: 'Is NPS interest guaranteed like PPF or EPF?', answer: 'No. Returns vary with market performance based on your chosen Equity (E), Corporate Debt (C), and Government Securities (G) asset mix.' },
    { question: 'Can salaried taxpayers claim extra tax benefits under the New Regime?', answer: 'Employer contributions under Section 80CCD(2) qualify even under the New Tax Regime within statutory limits, whereas 80CCD(1B) applies to the Old Regime.' },
  ],
  epf: [
    { question: 'How is employer EPF split with EPS pension?', answer: 'While 12% of Basic + DA from your pay enters EPF, out of the employer’s 12%, up to ₹1,250/month (8.33% capped at statutory ₹15,000 wage ceiling where applicable) goes to EPS and the rest enters interest-earning EPF.' },
    { question: 'When does EPF interest become taxable?', answer: 'Interest earned on annual employee EPF + VPF contributions exceeding ₹2,50,000 in a financial year is taxable under current income tax provisions.' },
    { question: 'Why should I transfer EPF via UAN instead of withdrawing when changing jobs?', answer: 'Transferring preserves continuous 5-year service status (keeping withdrawals tax-free) and protects uninterrupted annual compounding.' },
    { question: 'What is Voluntary Provident Fund (VPF)?', answer: 'VPF lets salaried EPF members contribute voluntarily above the mandatory 12% at the same EPFO-declared annual interest rate.' },
  ],
  'home-loan-emi': [
    { question: 'Can I reduce my home loan EMI or reduce home loan tenure later?', answer: 'Yes. When RBI repo rates drop or you make partial lump-sum prepayments against principal, banks let you either lower your monthly EMI or keep EMI constant to cut years off your remaining home loan tenure - saving lakhs in interest.' },
    { question: 'How much does 1 extra EMI per year reduce home loan interest?', answer: 'Paying just one extra EMI every 12 months knocks straight off principal and trims roughly 3 to 4 years off a standard 20-year 8.75% loan, cutting total interest outflow dramatically.' },
    { question: 'How do I reduce my home loan interest rate with an existing bank?', answer: 'If new borrowers at your bank receive lower spreads above repo rate, submit a rate-conversion request (paying a modest conversion fee) or evaluate a balance transfer if the rate gap exceeds 0.50%.' },
    { question: 'Are there prepayment penalties on floating-rate Indian home loans?', answer: 'No. RBI guidelines strictly prohibit banks and housing finance companies from charging foreclosure or part-prepayment fees on floating-rate individual retail home loans.' },
    { question: 'Should I pick a 20-year or 30-year tenure when eligibility allows both?', answer: 'Keep contractual EMI comfortably inside 35% of net pay, then prepay aggressively during the first 7 years so you never pay nearly double the loan principal in interest.' },
    { question: 'Does this Home Loan EMI Calculator include stamp duty or home insurance?', answer: 'No. Budget 5%–8% of property value separately from own savings for state stamp duty, registration, legal charges, and basic interiors.' },
  ],
  'house-affordability': [
    { question: 'How do banks decide maximum affordable home loan eligibility?', answer: 'Lenders usually cap total EMIs (Fixed Obligations to Income Ratio / FOIR) around 40%–50% of net monthly income, factoring existing loans and credit score.' },
    { question: 'Why should I borrow less than my maximum bank eligibility?', answer: 'Maxing out eligibility leaves zero cushion for interest rate hikes, society maintenance, school fees, or emergencies.' },
    { question: 'Does this calculator include stamp duty and interior setup costs?', answer: 'No. Always keep your emergency fund plus ~6%–10% closing/furnishing cash separate from your down payment.' },
    { question: 'How does raising my down payment improve house affordability?', answer: 'A bigger down payment directly lowers loan principal, cuts monthly EMI, and improves loan-to-value approval odds.' },
  ],
  'debt-to-income': [
    { question: 'What is a healthy Debt-to-Income (DTI) ratio in India?', answer: 'Keep total monthly EMIs under 30%–35% of monthly income for comfortable cash flow; crossing 45%–50% frequently triggers loan rejections or tighter limits.' },
    { question: 'Should I use gross salary or net take-home pay?', answer: 'Banks often inspect gross pay for policy ratios, while household budgeting is safer using net take-home salary after taxes and PF.' },
    { question: 'Do credit card minimum dues and BNPL EMIs count toward DTI?', answer: 'Yes - every active EMI, credit card revolving balance, and buy-now-pay-later installment lowers eligible loan capacity.' },
    { question: 'What is the fastest way to lower a high DTI before applying for a home loan?', answer: 'Clear small high-interest personal loans or credit card dues completely so their full monthly EMIs drop off your debt count.' },
  ],
  'down-payment': [
    { question: 'How much down payment is usually required for a home loan in India?', answer: 'RBI Loan-to-Value rules generally require 10% to 25% down payment from pocket depending on ticket size, plus separate cash for stamp duty and registration.' },
    { question: 'Where should I park monthly savings for a 1–3 year down payment goal?', answer: 'Keep short-horizon house savings in safe, liquid instruments like RDs, FDs, or liquid funds - never volatile equity small-caps.' },
    { question: 'Does paying 20%+ down reduce total home loan interest?', answer: 'Significantly. Every ₹1 lakh extra paid upfront avoids decades of compounding 8.5%+ loan interest.' },
    { question: 'Should I empty my emergency fund to reach a 20% down payment?', answer: 'No. Always preserve at least 6 months of living expenses before committing savings to property equity.' },
  ],
  'rent-vs-buy': [
    { question: 'When does buying a home beat renting financially in India?', answer: 'Buying usually makes stronger financial sense when you plan to live in the property 7–10+ years, price-to-rent ratio is reasonable, and EMI fits inside 35% of income.' },
    { question: 'Why should Rent vs Buy include opportunity cost of the down payment?', answer: 'A ₹10–20 lakh down payment could otherwise compound in mutual funds or FDs; excluding that lost return makes buying look artificially cheaper.' },
    { question: 'What costs do people miss when comparing EMI against rent?', answer: 'Stamp duty, registration (5%–8%), society maintenance, property taxes, and major repairs rarely appear in simple EMI-vs-rent comparisons.' },
    { question: 'Is renting always wasted money?', answer: 'No. Renting buys flexibility, preserves capital liquidity, and often costs far less per month than high-EMI home ownership in low-rental-yield metros.' },
  ],
  'auto-loan-emi': [
    { question: 'How does this Car Loan EMI Calculator compute new and used vehicle EMIs?', answer: 'Whether used as a new car loan calculator, used car loan EMI calculator, or general vehicle loan EMI calculator, it subtracts your down payment from on-road vehicle price and calculates monthly reducing-balance EMI plus total bank interest.' },
    { question: 'What is the typical car loan interest rate in India for new vs used cars?', answer: 'Public and private banks in India usually offer new car loans around 8.75% to 10.50% depending on CIBIL score, while used car loan interest rates sit higher around 11.5% to 15.5% p.a. Always check the bank Key Fact Statement.' },
    { question: 'Why should car and vehicle loan tenures stay between 3 and 5 years?', answer: 'Vehicles depreciate fast while 7-year auto loans pile on heavy interest, frequently leaving owners owing more loan principal than the car’s resale value in years 3–5.' },
    { question: 'What is the safest 20/4/10 car buying formula for Indian salaried earners?', answer: 'Pay at least 20% down payment upfront, cap vehicle loan tenure at 4 years or less, and keep monthly car loan EMI within 10% of net monthly income so savings stay intact.' },
    { question: 'Does car loan interest offer tax deductions for Indian salaried individuals?', answer: 'No - personal car and two-wheeler loans carry zero income-tax deduction for salaried taxpayers, though self-employed business owners using a vehicle strictly for business may claim depreciation and interest under Income Tax rules.' },
    { question: 'Should I choose dealer showroom financing or compare bank auto loan rates directly?', answer: 'Always compare total APR across 2–3 banks and check foreclosure penalties before accepting dealer quotes - showrooms sometimes advertise misleading flat rates instead of true reducing-balance interest.' },
  ],
  'net-worth': [
    { question: 'What is net worth and how often should I calculate it?', answer: 'Net worth equals total assets (cash, mutual funds, PF, property, gold) minus total liabilities (home/auto/personal loans and credit cards). Tracking it every 6–12 months measures true financial progress.' },
    { question: 'Should my primary home be counted inside net worth?', answer: 'Include realistic current resale market value while deducting remaining mortgage balance - just remember home equity is illiquid compared to mutual funds or FDs.' },
    { question: 'Why can high earners still have low or negative net worth?', answer: 'Heavy lifestyle EMIs, car loans, and credit card debt consume salary without accumulating appreciating or liquid assets.' },
    { question: 'Should gold and vehicles count at purchase price?', answer: 'Value gold near current market rates and vehicles at realistic depreciated resale value rather than original invoice price.' },
  ],
  'bond-yield': [
    { question: 'What is the difference between Current Yield and Yield to Maturity (YTM)?', answer: 'Current yield divides annual coupon by current market price, whereas YTM accounts for coupon payouts plus capital gain or loss until redemption at face value.' },
    { question: 'Why do bond prices drop when market interest rates rise?', answer: 'Existing fixed-coupon bonds become less attractive than new higher-rate bonds, so their market price adjusts downward until yields align.' },
    { question: 'What risks matter most beyond high YTM percentages?', answer: 'Check issuer credit rating (AAA/AA vs lower-rated credit risk), liquidity on exchanges, call options, and interest-rate sensitivity before investing.' },
    { question: 'How are corporate bond coupons taxed in India?', answer: 'Bond coupon interest is generally taxed at your normal income slab rate in the year received or accrued.' },
  ],
  'compound-interest': [
    { question: 'How does compounding frequency change maturity value?', answer: 'More frequent compounding (monthly or quarterly vs annual) earns slightly higher effective annual yield (APY) at the same nominal rate.' },
    { question: 'What formula powers the Compound Interest Calculator?', answer: 'It uses A = P × (1 + r/n)^(n × t), where P is principal, r is annual decimal rate, n is compounds per year, and t is years.' },
    { question: 'How is compounding different between bank FDs and equity funds?', answer: 'FDs compound predictably at a declared interest rate (subject to yearly slab tax), whereas equity grows irregularly via NAV price appreciation over market cycles.' },
    { question: 'Why does starting early beat adding money later?', answer: 'Exponent t (time) drives the steep curve in later years, multiplying initial capital far faster than late-stage contributions.' },
  ],
  'present-value': [
    { question: 'What does Present Value tell you in everyday decisions?', answer: 'It shows how much a future payment (such as an insurance maturity payout 15 years later) is actually worth in today’s rupees after discounting for opportunity cost.' },
    { question: 'What discount rate should I use in the Present Value Calculator?', answer: 'Use your realistic alternative post-tax return (e.g., 6%–8% safe rate or 10%–12% long-term portfolio opportunity rate) or expected inflation rate.' },
    { question: 'Why do maturity quotes in traditional insurance look huge on paper?', answer: 'A ₹20 lakh payout after 25 years equals barely ₹4.6 lakh in today’s purchasing power at 6% annual discounting.' },
    { question: 'Does a higher discount rate make Present Value higher or lower?', answer: 'Lower - the higher your alternative earning rate, the less a distant future rupee is worth today.' },
  ],
  'annuity-payout': [
    { question: 'How does an Annuity Payout Calculator estimate monthly income?', answer: 'It applies standard amortizing payout math PMT = PV × r ÷ (1 − (1 + r)^−n) over your chosen period so principal plus interest sustain fixed monthly payments.' },
    { question: 'How are annuity payouts taxed in India?', answer: 'Unlike tax-exempt PPF withdrawals, regular pension annuity payouts from life insurers are fully taxable as income at your slab rate.' },
    { question: 'Should I put 100% of retirement corpus into a fixed annuity?', answer: 'Locking all wealth into a non-increasing pension ignores 6%+ inflation, so pairing safe income with an inflation-fighting growth bucket is often more resilient.' },
    { question: 'Does this estimate factor insurer mortality tables or joint-life options?', answer: 'No. Insurer return-of-purchase-price and joint-life annuities reduce payout rates compared to a fixed-term corpus drawdown.' },
  ],
  'apr-calculator': [
    { question: 'Why is APR higher than a lender’s advertised interest rate?', answer: 'Processing fees, documentation costs, and upfront deductions reduce net loan cash received while you repay interest on the full sanctioned principal.' },
    { question: 'Why does APR spike dramatically on short 1–2 year loans?', answer: 'Spreading a ₹10,000 upfront fee over just 12 months raises effective borrowing cost far more sharply than spreading it over 20 years.' },
    { question: 'Should I compare two loan offers by EMI or APR?', answer: 'Compare BOTH APR (true annualized percentage cost including fees) and total net cash outgo for the exact same tenure.' },
    { question: 'Does this APR calculator include optional insurance add-ons?', answer: 'Include mandatory lender-bundled fees and insurance inside the processing fees input to see the true effective borrowing rate.' },
  ],
  'ssy-calculator': [
    { question: 'How do contribution and maturity years work in Sukanya Samriddhi Yojana?', answer: 'You deposit for up to 15 years from account opening, and the balance continues earning government-notified compound interest until maturity at 21 years.' },
    { question: 'What are current annual deposit limits for SSY in India?', answer: 'Minimum ₹250 and maximum ₹1,50,000 per financial year per eligible girl child account (up to two daughters, subject to scheme rules).' },
    { question: 'Are SSY interest and maturity payouts tax-free?', answer: 'Yes. SSY carries Exempt-Exempt-Exempt (EEE) status in India, so maturity proceeds and annual interest are exempt from tax under prevailing rules.' },
    { question: 'Can partial withdrawal be done before 21 years?', answer: 'Yes - partial withdrawal up to 50% of the previous year-end balance is permitted after the daughter turns 18 or clears Class 10 for higher education expenses.' },
  ],
  'scss-calculator': [
    { question: 'What is the maximum deposit allowed in Senior Citizens Savings Scheme?', answer: 'Under current government rules, eligible senior citizens (60+, or 55+ retired under specified conditions) can deposit up to ₹30 lakh individually.' },
    { question: 'How often does SCSS pay interest?', answer: 'SCSS credits quarterly interest directly to your linked savings account on the last working day of March, June, September, and December.' },
    { question: 'Is SCSS interest tax-free for senior citizens?', answer: 'No. SCSS interest is taxable at slab rate, and TDS applies above statutory thresholds unless Form 121 (formerly Form 15H) applies; seniors under the Old Regime also look at 80TTB rules.' },
    { question: 'What is the SCSS tenure and extension option?', answer: 'The base tenure is 5 years, extendable once in a 3-year block upon maturity.' },
  ],
  'rd-calculator': [
    { question: 'How is Recurring Deposit interest compounded in Indian banks?', answer: 'Scheduled banks compound RD interest quarterly, which is why the calculator converts monthly deposits using quarterly compounding.' },
    { question: 'Is RD maturity interest taxable or tax-free?', answer: 'RD interest is taxed at your slab rate every financial year as it accrues, with 10% TDS if combined bank FD + RD interest crosses ₹50,000 (₹1,00,000 for seniors).' },
    { question: 'What happens if I miss a monthly RD installment?', answer: 'Banks and India Post may charge small default penalties or shorten payout slightly depending on product terms.' },
    { question: 'Is RD better than SIP for a 1–3 year goal?', answer: 'For short 1–3 year goals like a laptop, bike, or emergency buffer, fixed RDs protect principal better than volatile equity SIPs.' },
  ],
  'hra-calculator': [
    { question: 'How is HRA exemption calculated under Section 10(13A)?', answer: 'Exemption is the lowest of three figures: (1) actual HRA received, (2) actual rent paid minus 10% of basic salary + DA, or (3) 50% of basic pay in metros (40% in non-metros).' },
    { question: 'Can I claim HRA exemption under the New Tax Regime?', answer: 'No. Section 10(13A) HRA exemption is available only if you opt for the Old Tax Regime when filing your Income Tax Return.' },
    { question: 'When is landlord PAN mandatory for HRA claims?', answer: 'If total annual rent exceeds ₹1,00,000 (above ₹8,333/month), employees must furnish the landlord’s PAN to claim payroll HRA exemption.' },
    { question: 'Can I claim both HRA and a home loan deduction together?', answer: 'Yes, if you genuinely live on rent in another city or distant locality due to employment while owning a separate home, subject to proper documentation.' },
  ],
  'gst-calculator': [
    { question: 'How does the GST Calculator compute tax and invoice total?', answer: 'It multiplies your pre-tax taxable amount by your selected GST rate (such as 5%, 12%, 18%, or 28%) and adds that tax to display final invoice value.' },
    { question: 'How do CGST, SGST, and IGST split on Indian invoices?', answer: 'Intra-state supplies split the rate equally into CGST + SGST (e.g., 9% + 9% for 18%), whereas inter-state transactions charge the full 18% as IGST.' },
    { question: 'How do I remove GST from a GST-inclusive price?', answer: 'Divide the gross GST-inclusive amount by (1 + GST Rate ÷ 100) - for 18% GST, divide by 1.18 to isolate base price.' },
    { question: 'Does this calculator verify HSN codes or Reverse Charge eligibility?', answer: 'No. Verify exact HSN/SAC rate schedules and Input Tax Credit rules on the official GST portal before filing returns.' },
  ],
  'apy-calculator': [
    { question: 'How does this Atal Pension Yojana Planner differ from official APY charts?', answer: 'This planner models custom age, target monthly pension, and assumed returns for flexible comparison - note official APY slabs cap statutory pensions at ₹1,000 to ₹5,000/month with fixed age-based premiums.' },
    { question: 'Who is eligible to enroll in official APY?', answer: 'Indian citizens aged 18–40 with a savings bank or post office account who are not income tax payers under current eligibility amendments.' },
    { question: 'What happens to the APY corpus if the subscriber passes away?', answer: 'Pension continues to the surviving spouse, and after both pass away, the accumulated corpus is returned to the nominee.' },
    { question: 'Why compare APY alongside NPS or equity SIPs?', answer: 'A fixed ₹5,000/month pension loses purchasing power over 30 years of inflation, so building additional personal savings keeps retirement comfortable.' },
  ],
  'tds-calculator': [
    { question: 'What does this TDS Calculator show?', answer: 'It multiplies your gross invoice or payment amount by the applicable TDS percentage to show tax withheld and exact net cash payout.' },
    { question: 'Does TDS deduction mean my final tax liability is settled?', answer: 'No. TDS is advance withholding credit in your Form 26AS/AIS; you must still report total income in your ITR to pay balance tax or claim a refund.' },
    { question: 'What happens if a recipient does not furnish PAN?', answer: 'Higher penal TDS rates (typically 20% under relevant sections) apply if valid PAN is missing or inoperative.' },
    { question: 'Can Form 121 stop unnecessary bank FD TDS?', answer: 'Yes, eligible taxpayers with zero final income tax liability can submit Form 121 (replacing older 15G/15H) before interest credit.' },
  ],
  'pmay-calculator': [
    { question: 'What does the PMAY Subsidy Estimator calculate?', answer: 'It illustrates simple-interest savings from the entered loan amount, subsidy rate, and period - helping you compare potential EMI relief alongside standard home loan rates.' },
    { question: 'Does this tool confirm PMAY scheme eligibility or income caps?', answer: 'No. PMAY Urban/Gramin eligibility depends strictly on official government income groups, first-home ownership status, carpet-area caps, and active scheme windows.' },
    { question: 'How is an actual PMAY CLSS interest subsidy applied?', answer: 'When active and approved, the Net Present Value (NPV) of interest subsidy is credited upfront to the borrower’s loan principal account, reducing future EMIs.' },
    { question: 'Should I check Home Loan EMI before relying on subsidy savings?', answer: 'Yes - always verify you can afford the full unsubsidized EMI first in case scheme disbursal takes time.' },
  ],
  'gratuity-calculator': [
    { question: 'What is the Payment of Gratuity Act formula used here?', answer: 'For covered establishments, statutory gratuity uses (Last Drawn Basic + DA) × (15 ÷ 26) × Completed Years of Service, treating 26 working days per month.' },
    { question: 'Why is 5 years of continuous service mandatory for gratuity?', answer: 'Under standard Payment of Gratuity Act rules, employees qualify upon completing 5 continuous years (4 years and 240+ days often counts per court rulings, except death or disablement).' },
    { question: 'Is gratuity income tax-exempt in India?', answer: 'Yes, up to statutory limits (currently ₹20 lakh aggregate lifetime exemption for covered private-sector employees; government employees receive full exemption under tax rules).' },
    { question: 'Do bonus, HRA, and variable incentives count inside gratuity wages?', answer: 'No - only Basic Salary plus Dearness Allowance (DA) count inside the formula unless employer terms are more generous.' },
  ],
  'post-office-mis-calculator': [
    { question: 'What are the investment caps for Post Office Monthly Income Scheme (POMIS)?', answer: 'Currently ₹9 lakh maximum for a single account and ₹15 lakh for a joint account, with a 5-year lock-in period.' },
    { question: 'Does POMIS pay monthly interest automatically?', answer: 'Yes, monthly simple interest is credited directly to your linked Post Office Savings Account without compounding.' },
    { question: 'Is Post Office MIS interest tax-free?', answer: 'No. Monthly POMIS interest is taxable at your income slab rate, though Post Office generally does not deduct TDS upfront.' },
    { question: 'Is there a penalty for premature POMIS withdrawal?', answer: 'No withdrawal is allowed before 1 year; closing between years 1–3 deducts 2% principal, and between years 3–5 deducts 1% principal.' },
  ],
  'mudra-loan-emi-calculator': [
    { question: 'What are the PMMY Mudra loan categories in India?', answer: 'MUDRA supports micro/small non-farm businesses across Shishu (up to ₹50,000), Kishore (₹50,001 to ₹5 lakh), Tarun (₹5 lakh to ₹10 lakh), and Tarun Plus (up to ₹20 lakh for qualifying past borrowers).' },
    { question: 'How does this Mudra Loan EMI Calculator compute installments?', answer: 'It uses standard reducing-balance EMI math based on loan principal, lender annual rate, and repayment years.' },
    { question: 'Are Mudra loans collateral-free?', answer: 'Collateral requirements are waived up to covered micro-enterprise scheme limits under CGFMU guarantee backing, though lenders assess business cash flow.' },
    { question: 'What costs sit outside this EMI calculation?', answer: 'Verify processing fees, GST on charges, CGTMSE/CGFMU guarantee fees, and working-capital moratorium rules with your bank.' },
  ],
  'stamp-duty-calculator': [
    { question: 'What determines Stamp Duty rates across India?', answer: 'Stamp duty is a state subject ranging roughly from 4% to 8%+, varying by state, municipal vs gram panchayat limits, buyer gender (women often get 1%–2% rebate), and circle/ready-reckoner rate.' },
    { question: 'Is Stamp Duty calculated on agreement value or circle rate?', answer: 'It is calculated on whichever is higher between your registered sale price and the government Ready Reckoner / Circle Rate.' },
    { question: 'Does a home loan bank finance stamp duty and registration?', answer: 'Most banks exclude stamp duty and registration from maximum LTV loan limits for mid/high-value homes, requiring upfront cash.' },
    { question: 'Can stamp duty and registration fees be claimed in taxes?', answer: 'Under the Old Tax Regime, stamp duty and registration paid for a residential house may qualify within the overall ₹1.5 lakh Section 80C cap in the year of payment.' },
  ],
  'capital-gains-calculator': [
    { question: 'How does this Capital Gains Calculator estimate profit tax?', answer: 'It subtracts purchase cost and eligible transfer expenses (brokerage, stamp duty) from sale price, then applies your chosen STCG or LTCG tax rate.' },
    { question: 'What defines Short-Term vs Long-Term capital gains in India?', answer: 'Listed Indian equities and equity MFs require >12 months for LTCG (12.5% above ₹1.25 lakh annual exemption), while real estate generally requires >24 months under revised rules.' },
    { question: 'Can capital losses offset capital gains in the same year?', answer: 'Yes - Short-Term Capital Losses offset both STCG and LTCG, while Long-Term Capital Losses offset LTCG, with up to 8 years carry-forward if filed on time.' },
    { question: 'Does this calculator automatically model indexation or Section 54 exemptions?', answer: 'No. Always verify asset-specific grandfathering, Section 54/54EC reinvestment exemptions, and surcharge rules before filing.' },
  ],
  'personal-loan-calculator': [
    { question: 'Why are Personal Loan interest rates higher than Home or Gold loans?', answer: 'Personal loans are unsecured (no collateral), so banks price credit risk into 10.5% to 24%+ annual interest rates.' },
    { question: 'Why check processing fees and foreclosure rules before signing?', answer: 'A 1%–2% processing fee plus GST and 2%–4% prepayment penalty can turn an emergency personal loan into a costly trap.' },
    { question: 'How long should a Personal Loan tenure be?', answer: 'Keep personal loans as short as affordable - typically 1 to 3 years - to minimize total non-asset interest outflow.' },
    { question: 'Do personal loans give any tax benefit for salaried employees?', answer: 'No tax benefit exists unless used strictly for business or verified home purchase/renovation under documented conditions.' },
  ],
  'business-loan-calculator': [
    { question: 'How should MSME owners stress-test a Business Loan EMI?', answer: 'Ensure projected conservative monthly net operating profit exceeds the loan EMI by at least 1.5× to 2× before committing.' },
    { question: 'Flat rate vs reducing balance - which matters for business loans?', answer: 'Always convert flat-rate quotes from lenders into reducing-balance APR so you do not accidentally pay nearly double the stated interest.' },
    { question: 'Are business loan interest payments tax-deductible?', answer: 'Interest paid on legitimate borrowed capital used wholly for business operations is generally treated as a deductible business expense in P&L accounts.' },
    { question: 'What hidden charges appear on commercial loans?', answer: 'Review processing fees, CGTMSE guarantee fees, stamp charges, and prepayment lock-in periods carefully.' },
  ],
  'fire-calculator': [
    { question: 'What is the difference between Lean, Standard, and Fat FIRE?', answer: 'Standard FIRE targets 25× annual expenses (4% withdrawal rate), Lean FIRE trims lifestyle toward ~20×, and Fat FIRE budgets 35×–50× for generous discretionary cushion and medical buffer.' },
    { question: 'What does Coast FIRE mean in this calculator?', answer: 'Coast FIRE is the corpus needed at a younger age so that even without fresh monthly savings, compound growth carries your portfolio to full retirement by target age.' },
    { question: 'Is the 4% Western withdrawal rule safe for a 40-year Indian retirement?', answer: 'Higher Indian inflation (6%–7%) leads many Indian planners to model safer 3% to 3.5% initial withdrawal rates (28×–33× expenses) for early retirees.' },
    { question: 'Does FIRE include medical emergencies separately?', answer: 'Always maintain standalone family health insurance and an emergency buffer outside your FIRE withdrawal portfolio.' },
  ],
  'flat-vs-reducing-rate-calculator': [
    { question: 'Why does a 10% Flat Rate cost nearly as much as an 18% Reducing Balance loan?', answer: 'Because flat-rate lenders charge interest on the entire original principal every single month, even after you have repaid half the loan.' },
    { question: 'Which loan types commonly quote flat interest rates in India?', answer: 'Two-wheeler loans, consumer durable EMIs, gold loans, and unregulated small-ticket lenders often advertise flat rates rather than RBI-mandated APR/reducing rates.' },
    { question: 'How can I compare a bank quote against a dealer finance quote?', answer: 'Enter both rates on the exact same loan principal and tenure here to see total rupee interest saved.' },
    { question: 'Does RBI require reducing-balance transparency from regulated lenders?', answer: 'RBI Key Fact Statement (KFS) norms require regulated lenders to disclose Annual Percentage Rate (APR) and full repayment schedules upfront.' },
  ],
  'amortization-calculator': [
    { question: 'Why is early loan EMI mostly interest and very little principal?', answer: 'In reducing-balance amortization, monthly interest is computed on the full remaining principal - which is largest in Year 1 and shrinks faster only in the second half.' },
    { question: 'When do extra principal prepayments save the maximum interest?', answer: 'Prepaying during the first 5 to 7 years of a 20-year loan eliminates future compounding years and saves far more interest than prepaying late.' },
    { question: 'How can I shorten my loan without raising mandatory monthly EMI?', answer: 'Add 1 extra EMI once a year or use annual salary bonuses to pay principal while reducing tenure.' },
    { question: 'Does this Amortization Calculator handle floating rate resets?', answer: 'It models a constant annual interest rate; re-run the tool with your remaining balance whenever RBI repo shifts move your bank rate.' },
  ],
  'loan-calculator': [
    { question: 'How does the Loan Calculator compute monthly EMI?', answer: 'It uses the standard reducing-balance EMI formula EMI = [P × r × (1 + r)^n] ÷ [(1 + r)^n − 1], where P is loan principal, r is monthly rate, and n is total loan months.' },
    { question: 'What loans can I plan with this general Loan Calculator?', answer: 'You can model any fixed or reducing-balance term loan up to ₹10 crore - including personal loans, car loans, gold loans, education loans, and home loans.' },
    { question: 'Should I choose a lower monthly EMI or a shorter tenure?', answer: 'A longer tenure lowers monthly EMI but increases cumulative bank interest sharply; picking the shortest tenure your monthly budget handles comfortably saves lakhs.' },
    { question: 'Are processing fees or GST included inside the calculated EMI?', answer: 'No. Standard EMI calculations cover principal and interest only - check the bank’s RBI Key Fact Statement (KFS) or our APR Calculator to include upfront charges.' },
  ],
}

function getCategorySupplementalFaqs(calculator: CalculatorDefinition): CalculatorFaq[] {
  const name = calculator.title
  const category = (calculator.category ?? 'Personal finance').toLowerCase()
  const extras: CalculatorFaq[] = [
    {
      question: `How accurate are the estimates from this ${name} for real Indian planning?`,
      answer: `This ${name} uses standard mathematical compounding, discounting, or reducing-balance EMI equations updated for ${calculator.region === 'United States' ? 'U.S.' : 'Indian'} financial planning. Real bank statements, NAV fluctuations, tax slab changes, and provider charges vary slightly, so confirm official terms before locking money.`,
    },
    {
      question: `Does the ${name} automatically subtract income tax, TDS, or inflation?`,
      answer: `Unless an explicit tax rate or inflation slider appears above, the ${name} displays gross pre-tax and nominal figures. Always compare gross returns against your marginal Indian income-tax slab (or capital gains rules under FY 2026-27 norms) and ~6% household inflation before spending.`,
    },
    {
      question: `What CIBIL score, KYC, or documents matter before acting on ${name} numbers?`,
      answer: category.includes('loan')
        ? `For most Indian bank loans, maintaining a 750+ CIBIL score, low credit utilization under 30%, clean 6-month salary/bank statements, PAN, Aadhaar KYC, and Form 16 helps qualify for lower interest spreads and avoids hidden flat-rate markups.`
        : `Keep PAN, Aadhaar e-KYC, updated bank account IFSC, and family nominee details verified on every account or mutual fund folio - updated nomination prevents avoidable legal delays for dependants later.`,
    },
    {
      question: `How often should households recalculate using the ${name}?`,
      answer: `Review your ${name} inputs every 6 to 12 months, and immediately after salary appraisals, RBI repo rate resets, new loan commitments, marriage, child education milestones, or changes in Indian tax rules.`,
    },
    {
      question: `What backup reserve should exist before committing to long-term ${name} targets?`,
      answer: `Maintain at least 6 months of essential household rent, groceries, utilities, and existing EMIs in liquid savings or DICGC-insured bank FDs - plus separate term life and family health insurance - so temporary cash crunches never force panic withdrawals or costly loans.`,
    },
    {
      question: `How does FY 2026-27 New vs Old Tax Regime affect decisions from ${name}?`,
      answer: `Under Budget FY 2026-27, the New Tax Regime gives a Section 87A rebate keeping resident total income up to ₹12 lakh essentially tax-free (plus ₹75,000 salary standard deduction), while Old Regime retains Section 80C, HRA 10(13A), and 80D deductions. Compare net post-tax returns under whichever regime lowers your total outflow.`,
    },
    {
      question: `Should auto-debits and e-mandates align with salary credit dates when using ${name}?`,
      answer: `Yes. Scheduling monthly SIPs, RDs, or loan EMIs 2 to 5 business days after your normal salary credit date protects you against weekend bank holidays, ECS bounce penalties, and negative CIBIL reporting if payroll arrives a day late.`,
    },
    {
      question: `Can I use ${name} scenarios jointly with a spouse or non-earning parent?`,
      answer: `Yes, though keep Indian Income Tax Act clubbing rules (Section 99) in mind: income from assets transferred to a spouse is usually clubbed with your income, whereas genuine irrevocable gifts to adult children or non-earning parents are taxed in their own hands.`,
    },
  ]
  return extras
}

export function getCalculatorFaqs(calculator: CalculatorDefinition): CalculatorFaq[] {
  const base = SLUG_FAQS[calculator.slug] ?? [
    {
      question: `How does this ${calculator.title} compute results?`,
      answer: `The ${calculator.title} runs standard ${calculator.region === 'United States' ? 'financial' : 'Indian rupee'} formulas directly against your live slider and numeric inputs to estimate outcomes immediately.`,
    },
    {
      question: `Are taxes, inflation, and provider fees included automatically in ${calculator.title}?`,
      answer: 'Unless explicitly entered in a dedicated tax or fee input field, results show pre-tax estimates so you can stress-test scenarios cleanly before checking bank or statutory deductions.',
    },
    {
      question: `How should I compare multiple scenarios safely in the ${calculator.title}?`,
      answer: 'Change one input at a time - such as testing a 2% lower return or a shorter loan tenure - and use the comparison tables below to verify cash flow comfort.',
    },
    {
      question: `Does this ${calculator.title} work cleanly on mobile and desktop without login?`,
      answer: 'Yes. Every calculation runs directly in your browser without collecting personal data, phone numbers, or sign-up credentials.',
    },
  ]

  const merged = [...base]
  for (const extra of getCategorySupplementalFaqs(calculator)) {
    if (merged.length >= 12) break
    if (!merged.some((item) => item.question === extra.question)) {
      merged.push(extra)
    }
  }
  return merged
}
