'use client'

import { useMemo, useState } from 'react'
import Link from 'next/link'
import { FiArrowRight, FiExternalLink, FiInfo, FiTrendingUp, FiRefreshCw, FiClock, FiTarget, FiMinus, FiDollarSign, FiThermometer, FiActivity, FiShield, FiUsers, FiBriefcase, FiHome, FiPercent, FiCreditCard, FiZap, FiPieChart, FiRotateCcw } from 'react-icons/fi'
import { MdOutlineSchool, MdCompareArrows, MdStore, MdDirectionsCar } from 'react-icons/md'
import { calculators, type CalculatorDefinition, type CalculatorFormula } from './calculatorData'
import { getCalculatorFaqs, getCalculatorRelatedGuides, getCalculatorSources } from './calculatorSeo'
import {
  buildCalculatorProjectionTable,
  buildCalculatorSecondaryTable,
  getCalculatorEditorialGuide,
  getCalculatorExtendedGuide,
  getCalculatorFormula,
  getCalculatorResultShare,
} from './calculatorGuideData'
import {
  annualContributionFutureValue,
  calculateBondYieldToMaturity,
  calculateDebtSnowball,
  calculateEmi,
  calculateStockSplit,
  compareAmortizedLoanCosts,
  compareRentAndBuy,
  delayedMonthlyFutureValue,
  monthlyCompoundValue,
  monthlyFutureValue,
  projectSystematicWithdrawal,
  recurringDepositMaturity,
  stepUpSipFutureValue,
} from './calculatorMath'

const ICON_MAP: Record<string, React.ComponentType<{ size?: number; className?: string }>> = {
  TrendingUp: FiTrendingUp,
  RefreshCw: FiRefreshCw,
  Clock: FiClock,
  Target: FiTarget,
  Minus: FiMinus,
  DollarSign: FiDollarSign,
  Thermometer: FiThermometer,
  Activity: FiActivity,
  Shield: FiShield,
  Users: FiUsers,
  Briefcase: FiBriefcase,
  Home: FiHome,
  Percent: FiPercent,
  CreditCard: FiCreditCard,
  Zap: FiZap,
  PieChart: FiPieChart,
  OutlineSchool: MdOutlineSchool,
  CompareArrows: MdCompareArrows,
  Store: MdStore,
  DirectionsCar: MdDirectionsCar,
}

function formatCurrency(value: number, currency: 'INR' | 'USD' = 'INR') {
  if (!Number.isFinite(value)) return 'Calculation unavailable'
  return new Intl.NumberFormat(currency === 'USD' ? 'en-US' : 'en-IN', {
    style: 'currency',
    currency,
    maximumFractionDigits: 2,
  }).format(value)
}

function formatInputNumber(value: number, currency: 'INR' | 'USD' = 'INR') {
  return value.toLocaleString(currency === 'USD' ? 'en-US' : 'en-IN', {
    maximumFractionDigits: 2,
  })
}

function formatResult(
  value: number,
  currency: 'INR' | 'USD' = 'INR',
  resultFormat?: CalculatorDefinition['resultFormat'],
  resultUnit?: string,
) {
  if (!Number.isFinite(value)) return 'Calculation unavailable'
  if (resultFormat === 'percent') {
    return `${value.toFixed(2)}%`
  }

  if (resultFormat === 'number') {
    const formatted = value.toLocaleString(currency === 'USD' ? 'en-US' : 'en-IN', {
      maximumFractionDigits: 2,
    })
    return resultUnit ? `${formatted} ${resultUnit}` : formatted
  }
  return formatCurrency(value, currency)
}

function calculateAprFromPayments(netDisbursement: number, payment: number, months: number) {
  if (netDisbursement <= 0 || payment <= 0 || months <= 0) return 0
  const netPresentValue = (annualRate: number) => {
    const monthlyRate = annualRate / 12
    if (monthlyRate === 0) return payment * months - netDisbursement
    return payment * (1 - Math.pow(1 + monthlyRate, -months)) / monthlyRate - netDisbursement
  }

  let low = 0
  let high = 1
  while (netPresentValue(high) > 0 && high < 100000) high *= 2
  if (netPresentValue(low) * netPresentValue(high) > 0) return Number.NaN

  for (let iteration = 0; iteration < 100; iteration += 1) {
    const middle = (low + high) / 2
    if (netPresentValue(middle) > 0) low = middle
    else high = middle
  }

  return ((low + high) / 2) * 100
}

function getMinimum(field: CalculatorDefinition['fields'][number]) {
  return field.min
}

function formatFieldBoundary(value: number, suffix: string, currency: 'INR' | 'USD' = 'INR') {
  if (suffix === '₹' || suffix === '$') return formatCurrency(value, currency)

  const unit = value === 1 ? suffix.replace(/s$/, '') : suffix
  return `${value}${suffix === '%' ? '' : ' '}${unit}`
}

function clampValue(value: number, minimum: number, maximum: number) {
  return Math.min(maximum, Math.max(minimum, value))
}

function calculateAdditionalResult(
  calculator: CalculatorDefinition & { formula: CalculatorFormula },
  values: Record<string, number>,
) {
  const formula = calculator.formula
  const value = (key: string) => values[key] ?? 0
  const currency = calculator.currency ?? 'INR'
  const money = (amount: number) => formatCurrency(amount, currency)
  const months = Math.max(1, value('years') * 12)
  const rateValue = (key = 'rate') => value(key) / 100
  let primary = 0
  let secondary = ''
  let label = 'Estimated value'

  switch (formula) {
    case 'fire': {
      const yearsToRetirement = Math.max(0, value('retirementAge') - value('currentAge'))
      const futureMonthlyExpense = value('monthlyExpense') * Math.pow(1 + rateValue('inflation'), yearsToRetirement)
      const annualExpense = futureMonthlyExpense * 12
      const withdrawalRate = Math.max(rateValue('withdrawalRate'), 0.001)
      const fireNumber = annualExpense / withdrawalRate
      const coastYears = Math.max(0, value('retirementAge') - value('coastAge'))
      const coastNumber = fireNumber / Math.pow(1 + rateValue('returnRate'), coastYears)
      primary = fireNumber
      label = 'Estimated FIRE number'
      secondary = `Lean FIRE (5%): ${money(annualExpense / 0.05)} · Fat FIRE (2%): ${money(annualExpense / 0.02)}${value('coastAge') > 0 && value('returnRate') > 0 ? ` · Coast FIRE target at age ${value('coastAge')}: ${money(coastNumber)}` : ''}`
      break
    }
    case 'loan': {
      const principal = Math.max(0, value('principal') - value('downPayment'))
      const payment = calculateEmi(principal, value('rate'), value('years')) + value('monthlyFees')
      const totalRepayment = payment * months
      primary = payment
      label = 'Estimated monthly payment'
      secondary = `Financed amount: ${money(principal)} · Estimated interest and fees over term: ${money(totalRepayment - principal)}`
      break
    }
    case 'loan-payoff': {
      const startingBalance = value('balance')
      let balance = startingBalance
      let totalInterest = 0
      let count = 0
      const monthlyRate = rateValue() / 12
      const payment = value('payment') + value('extra')
      while (balance > 0.01 && count < 1200) {
        const interest = balance * monthlyRate
        if (payment <= interest) break
        totalInterest += interest
        balance = Math.max(0, balance + interest - payment)
        count += 1
      }
      primary = balance <= 0.01 ? count / 12 : Number.NaN
      label = balance <= 0.01
        ? 'Estimated years to payoff'
        : payment <= startingBalance * monthlyRate
          ? 'Payment does not cover monthly interest'
          : 'Payoff exceeds 100-year projection'
      secondary = `Estimated interest: ${money(totalInterest)} · Monthly payment including extra: ${money(payment)}${balance > 0.01 ? ` · Remaining balance: ${money(balance)}` : ''}`
      break
    }
    case 'loan-refinance': {
      const comparison = compareAmortizedLoanCosts({
        balance: value('balance'),
        oldRate: value('oldRate'),
        newRate: value('newRate'),
        oldYears: value('oldYears'),
        newYears: value('years'),
        fees: value('fees'),
      })
      primary = comparison.netSavings
      label = 'Estimated net savings after fees'
      secondary = `Current payment: ${money(comparison.oldPayment)} · New payment: ${money(comparison.newPayment)} · Current remaining cost: ${money(comparison.oldTotalCost)} · Refinance cost including fees: ${money(comparison.newTotalCost)} · Break-even: ${comparison.breakEvenMonths === null ? 'not reached' : comparison.breakEvenMonths === 0 ? 'immediate' : `${comparison.breakEvenMonths} months`}`
      break
    }
    case 'loan-comparison': {
      if (value('cashBack') > 0) {
        const highRatePayment = calculateEmi(value('amount'), value('rateHigh'), value('years'))
        const lowRatePayment = calculateEmi(value('amount'), value('rateLow'), value('years'))
        const cashBackCost = highRatePayment * months - value('cashBack')
        const lowRateCost = lowRatePayment * months
        primary = Math.abs(cashBackCost - lowRateCost)
        label = cashBackCost > lowRateCost ? 'Estimated savings with lower-rate offer' : 'Estimated savings with cash back'
        secondary = `Cash-back offer net cost: ${money(cashBackCost)} · Lower-rate offer cost: ${money(lowRateCost)}`
      } else {
        const optionA = value('amount') * Math.pow(1 + rateValue('rateHigh'), value('years'))
        const optionB = value('amount') * Math.pow(1 + rateValue('rateLow'), value('years'))
        primary = Math.abs(optionA - optionB)
        label = 'Difference in projected values'
        secondary = `Option A: ${money(optionA)} · Option B: ${money(optionB)}`
      }
      break
    }
    case 'lease': {
      const price = value('vehiclePrice')
      const residual = price * value('residualPercent') / 100
      const depreciation = Math.max(0, price - residual - value('downPayment'))
      const financeCharge = (price + residual) * rateValue() * value('years') / 2
      primary = (depreciation + financeCharge) / months
      label = 'Estimated monthly lease payment'
      secondary = `Estimated residual value: ${money(residual)} · Upfront amount: ${money(value('downPayment'))}`
      break
    }
    case 'rent-cost': {
      let totalRent = 0
      for (let year = 0; year < value('years'); year += 1) {
        totalRent += (value('monthlyRent') + value('monthlyFees')) * 12 * Math.pow(1 + rateValue('increase'), year)
      }
      primary = totalRent
      label = 'Projected rent and fees'
      secondary = `Average first-year monthly cost: ${money(value('monthlyRent') + value('monthlyFees'))} · Annual increase: ${value('increase')}%`
      break
    }
    case 'rental-yield': {
      const collectedRent = value('monthlyRent') * 12 * (1 - rateValue('vacancy'))
      const netOperatingIncome = collectedRent - value('annualExpenses')
      primary = netOperatingIncome
      label = 'Estimated annual net operating income'
      secondary = `Gross rent after vacancy: ${money(collectedRent)} · Cap rate: ${value('purchasePrice') > 0 ? (netOperatingIncome / value('purchasePrice') * 100).toFixed(2) : '0.00'}%`
      break
    }
    case 'savings-growth': {
      const principalValue = value('principal')
      const principalGrowth = monthlyCompoundValue(principalValue, value('rate'), value('years'))
      const contributions = monthlyFutureValue(value('monthly'), value('rate'), value('years'))
      primary = principalGrowth + contributions
      label = 'Projected account balance'
      secondary = `Starting balance: ${money(principalValue)} · Total new contributions: ${money(value('monthly') * months)}`
      break
    }
    case 'compound-growth': {
      const frequency = Math.max(1, value('compounding') || 1)
      primary = value('principal') * Math.pow(1 + rateValue() / frequency, frequency * value('years'))
      label = 'Estimated maturity value'
      secondary = `Interest earned: ${money(primary - value('principal'))} · Compounding periods per year: ${frequency}`
      break
    }
    case 'simple-interest': {
      const interest = value('principal') * rateValue() * value('years')
      primary = value('principal') + interest
      label = 'Estimated maturity value'
      secondary = `Simple interest: ${money(interest)} · Principal: ${money(value('principal'))}`
      break
    }
    case 'interest-rate': {
      const starting = value('principal')
      primary = starting > 0 && value('years') > 0
        ? (Math.pow(value('futureValue') / starting, 1 / value('years')) - 1) * 100
        : 0
      label = 'Required annual compound rate'
      secondary = `Growth from ${money(starting)} to ${money(value('futureValue'))} over ${value('years')} years`
      break
    }
    case 'average-return': {
      const returns = [1, 2, 3, 4, 5].map((year) => value(`return${year}`))
      primary = returns.reduce((total, current) => total + current, 0) / returns.length
      label = 'Arithmetic average annual return'
      secondary = `Returns entered: ${returns.map((item) => `${item}%`).join(', ')} · This is not a compounded return`
      break
    }
    case 'irr': {
      const cashFlows = [1, 2, 3, 4, 5].map((year) => value(`cashFlow${year}`))
      const netPresentValue = (annualRate: number) => -value('initial') + cashFlows.reduce(
        (total, cashFlow, index) => total + cashFlow / Math.pow(1 + annualRate, index + 1),
        0,
      )
      let low = -0.99
      let high = 10
      let lowValue = netPresentValue(low)
      let highValue = netPresentValue(high)
      primary = Number.NaN
      if (value('initial') > 0 && lowValue * highValue <= 0) {
        for (let iteration = 0; iteration < 100; iteration += 1) {
          const middle = (low + high) / 2
          const middleValue = netPresentValue(middle)
          if (lowValue * middleValue <= 0) {
            high = middle
            highValue = middleValue
          } else {
            low = middle
            lowValue = middleValue
          }
        }
        primary = ((low + high) / 2) * 100
      }
      label = 'Estimated internal rate of return'
      secondary = Number.isFinite(primary)
        ? `Initial investment: ${money(value('initial'))} · Cash flows are assumed to occur annually`
        : 'No IRR was found for these cash flows in the supported range.'
      break
    }
    case 'roi': {
      const invested = value('investment') + value('costs')
      primary = invested > 0 ? ((value('finalValue') - invested) / invested) * 100 : 0
      label = 'Estimated return on investment'
      secondary = `Net gain: ${money(value('finalValue') - invested)} · Total invested including costs: ${money(invested)}`
      break
    }
    case 'payback': {
      primary = value('annualCashFlow') > 0 ? value('investment') / value('annualCashFlow') : Number.NaN
      label = value('annualCashFlow') > 0 ? 'Estimated payback period' : 'No payback with zero annual cash flow'
      secondary = `Initial investment: ${money(value('investment'))} · Annual cash flow: ${money(value('annualCashFlow'))}`
      break
    }
    case 'annuity': {
      const monthlyRate = rateValue() / 12
      primary = monthlyRate === 0
        ? value('corpus') / months
        : value('corpus') * monthlyRate / (1 - Math.pow(1 + monthlyRate, -months))
      label = 'Estimated monthly payout'
      secondary = `Total payments over the term: ${money(primary * months)} · Starting balance: ${money(value('corpus'))}`
      break
    }
    case 'tax-estimate': {
      const taxableAmount = Math.max(0, value('income') - value('deductions'))
      primary = taxableAmount * rateValue('taxRate')
      label = 'Estimated tax'
      secondary = `Taxable amount used: ${money(taxableAmount)} · Effective rate entered: ${value('taxRate')}%`
      break
    }
    case 'take-home': {
      const taxablePay = Math.max(0, value('income') - value('deductions'))
      const annualNet = taxablePay * (1 - rateValue('taxRate'))
      primary = annualNet / Math.max(1, value('payPeriods'))
      label = 'Estimated net pay per period'
      secondary = `Estimated annual take-home: ${money(annualNet)} · Assumes ${value('payPeriods')} pay periods`
      break
    }
    case 'currency-conversion': {
      const converted = value('amount') * value('exchangeRate') * (1 - rateValue('feePercent'))
      primary = converted
      label = 'Estimated amount after conversion'
      secondary = `Before fees: ${(value('amount') * value('exchangeRate')).toLocaleString(currency === 'USD' ? 'en-US' : 'en-IN', { maximumFractionDigits: 2 })} target units · Enter a current exchange rate`
      break
    }
    case 'sales-tax': {
      const tax = value('amount') * rateValue('taxRate')
      primary = value('amount') + tax
      label = 'Total including tax'
      secondary = `Tax amount: ${money(tax)} · Amount before tax: ${money(value('amount'))}`
      break
    }
    case 'credit-card-payoff': {
      const startingBalance = value('balance')
      let balance = startingBalance
      let totalInterest = 0
      let count = 0
      const monthlyRate = rateValue() / 12
      while (balance > 0.01 && count < 1200) {
        const interest = balance * monthlyRate
        if (value('payment') <= interest) break
        totalInterest += interest
        balance = Math.max(0, balance + interest - value('payment'))
        count += 1
      }
      primary = balance <= 0.01 ? count / 12 : Number.NaN
      label = balance <= 0.01
        ? 'Estimated years to pay off'
        : value('payment') <= startingBalance * monthlyRate
          ? 'Payment does not cover monthly interest'
          : 'Payoff exceeds 100-year projection'
      secondary = `Total interest: ${money(totalInterest)} · Monthly payment: ${money(value('payment'))}${balance > 0.01 ? ` · Remaining balance: ${money(balance)}` : ''}`
      break
    }
    case 'debt-consolidation': {
      const comparison = compareAmortizedLoanCosts({
        balance: value('balance'),
        oldRate: value('oldRate'),
        newRate: value('newRate'),
        oldYears: value('oldYears'),
        newYears: value('years'),
        fees: value('fees'),
      })
      primary = comparison.netSavings
      label = 'Estimated net savings after fees'
      secondary = `Current payment: ${money(comparison.oldPayment)} · Consolidation payment: ${money(comparison.newPayment)} · Current remaining cost: ${money(comparison.oldTotalCost)} · Consolidation cost including fees: ${money(comparison.newTotalCost)}`
      break
    }
    case 'college-cost': {
      const futureCost = value('currentCost') * Math.pow(1 + rateValue('inflation'), value('years'))
      const monthlyNeeded = value('rate') > 0
        ? futureCost / (monthlyFutureValue(1, value('rate'), value('years')) || 1)
        : futureCost / months
      primary = value('rate') > 0 ? monthlyNeeded : futureCost
      label = value('rate') > 0 ? 'Estimated monthly savings needed' : 'Estimated future education cost'
      secondary = `Projected cost: ${money(futureCost)} · Assumes education costs rise ${value('inflation')}% each year`
      break
    }
    case 'depreciation': {
      primary = Math.max(0, (value('cost') - value('salvage')) / Math.max(1, value('years')))
      label = 'Estimated annual straight-line depreciation'
      secondary = `Estimated end-of-life value: ${money(value('salvage'))} · Assumes equal depreciation each year`
      break
    }
    case 'margin': {
      const profit = value('revenue') - value('cost')
      primary = value('revenue') > 0 ? profit / value('revenue') * 100 : 0
      label = 'Estimated profit margin'
      secondary = `Gross profit: ${money(profit)} · Markup on cost: ${value('cost') > 0 ? (profit / value('cost') * 100).toFixed(2) : '0.00'}%`
      break
    }
    case 'discount': {
      const savings = value('price') * rateValue('discountPercent')
      primary = value('price') - savings
      label = 'Estimated sale price'
      secondary = `Discount saved: ${money(savings)} · Original price: ${money(value('price'))}`
      break
    }
    case 'budget': {
      primary = value('income') - value('needs') - value('wants') - value('debt') - value('savings')
      label = primary >= 0 ? 'Unallocated monthly balance' : 'Monthly budget shortfall'
      secondary = `Income: ${money(value('income'))} · Planned spending, debt, and savings: ${money(value('needs') + value('wants') + value('debt') + value('savings'))}`
      break
    }
    case 'commission': {
      primary = value('sales') * rateValue('commissionRate')
      label = 'Estimated commission'
      secondary = `Eligible sales: ${money(value('sales'))} · Commission rate: ${value('commissionRate')}%`
      break
    }
    case 'rd': {
      primary = recurringDepositMaturity(value('monthly'), value('rate'), value('years'))
      label = 'Estimated recurring-deposit maturity'
      secondary = `Total deposits: ${money(value('monthly') * months)} · Actual bank compounding and tax rules may differ`
      break
    }
    case 'hra': {
      const rentLessTenPercent = value('annualRent') - value('basic') * 0.1
      primary = Math.max(0, Math.min(value('hraReceived'), rentLessTenPercent, value('basic') * rateValue('cityPercent')))
      label = 'Estimated HRA exemption'
      secondary = `Annual rent: ${money(value('annualRent'))} · HRA received: ${money(value('hraReceived'))} · Verify current tax rules and regime`
      break
    }
    case 'ssy': {
      const annualRate = rateValue()
      let corpus = 0
      for (let year = 0; year < value('years'); year += 1) {
        if (year < value('contributionYears')) corpus += value('annual')
        corpus *= 1 + annualRate
      }
      primary = corpus
      label = 'Estimated maturity value'
      secondary = `Total contributions: ${money(value('annual') * Math.min(value('years'), value('contributionYears')))} · Rate is an assumption and may change`
      break
    }
    case 'apy': {
      const yearsToRetirement = Math.max(1, 60 - value('age'))
      const monthlyRate = rateValue() / 12
      const pensionMonths = 20 * 12
      const targetCorpus = monthlyRate === 0
        ? value('pension') * pensionMonths
        : value('pension') * (1 - Math.pow(1 + monthlyRate, -pensionMonths)) / monthlyRate
      primary = targetCorpus / (monthlyFutureValue(1, value('rate'), yearsToRetirement) || 1)
      label = 'Illustrative monthly contribution'
      secondary = `Target monthly pension: ${money(value('pension'))} · This is a general pension estimate, not the official APY contribution table`
      break
    }
    case 'tds': {
      primary = value('payment') * rateValue('taxRate')
      label = 'Estimated tax deducted at source'
      secondary = `Estimated amount after deduction: ${money(value('payment') - primary)} · Confirm the applicable section and threshold`
      break
    }
    case 'scss': {
      const quarterlyInterest = value('principal') * rateValue() / 4
      primary = quarterlyInterest
      label = 'Estimated quarterly interest'
      secondary = `Estimated annual interest: ${money(quarterlyInterest * 4)} · Deposit returned at maturity: ${money(value('principal'))}`
      break
    }
    case 'pmay': {
      primary = Math.min(value('principal'), value('principal') * rateValue('subsidyRate') * value('years'))
      label = 'Illustrative simple-interest subsidy'
      secondary = `Estimated subsidy: ${money(primary)} · Does not evaluate scheme eligibility, caps, or official subsidy rules`
      break
    }
    case 'gratuity': {
      primary = value('serviceYears') >= 5 ? value('salary') * 15 / 26 * value('serviceYears') : 0
      label = value('serviceYears') >= 5 ? 'Illustrative gratuity amount' : 'Service period below five years'
      secondary = `Based on monthly wages of ${money(value('salary'))} and ${value('serviceYears')} completed years · Exceptions and statutory ceilings are not modeled`
      break
    }
    case 'debt-snowball': {
      const projection = calculateDebtSnowball([1, 2, 3].map((index) => ({
        balance: value(`balance${index}`),
        minimumPayment: value(`payment${index}`),
        annualRate: value(`rate${index}`),
      })), value('extra'))
      primary = projection.paidOff ? projection.months / 12 : Number.NaN
      label = projection.paidOff ? 'Estimated years to repay all debts' : 'Debt plan did not reach payoff'
      secondary = projection.paidOff
        ? `Estimated interest: ${money(projection.totalInterest)} · Freed minimum payments roll into the smallest remaining balance`
        : `Remaining balance after 100 years: ${money(projection.remainingBalance)} · Increase payments or reduce the balances`
      break
    }
    case 'loan-against-securities': {
      const principal = value('portfolio') * rateValue('ltv')
      const payment = calculateEmi(principal, value('rate'), value('years'))
      primary = payment
      label = 'Estimated monthly payment'
      secondary = `Illustrative eligible loan amount: ${money(principal)} · Lender terms, eligible securities, and collateral values vary`
      break
    }
    case 'zakat': {
      const eligibleWealth = Math.max(0, value('cash') + value('gold') + value('investments') + value('tradeAssets') - value('liabilities'))
      primary = eligibleWealth * 0.025
      label = 'Illustrative Zakat amount at 2.5%'
      secondary = `Eligible wealth entered: ${money(eligibleWealth)} · Nisab and asset eligibility are not assessed`
      break
    }
    case 'stock-split': {
      const split = calculateStockSplit(value('shares'), value('price'), value('ratio'))
      primary = split?.shares ?? Number.NaN
      label = 'Estimated shares after split'
      secondary = split
        ? `Theoretical post-split price: ${money(split.price)} · Holding value is unchanged before market movement`
        : 'Enter a positive split ratio to calculate the result.'
      break
    }
    case 'post-office-mis': {
      primary = value('principal') * rateValue() / 12
      label = 'Estimated monthly interest income'
      secondary = `Estimated annual interest: ${money(primary * 12)} · Principal returned at maturity: ${money(value('principal'))}`
      break
    }
    case 'flat-vs-reducing': {
      const flatInterest = value('principal') * rateValue('flatRate') * value('years')
      const reducingPayment = calculateEmi(value('principal'), value('reducingRate'), value('years'))
      const reducingInterest = reducingPayment * months - value('principal')
      primary = flatInterest - reducingInterest
      label = 'Flat-rate interest minus reducing-balance interest'
      secondary = `Flat-rate interest: ${money(flatInterest)} · Reducing-balance interest: ${money(reducingInterest)}`
      break
    }
    case 'stock-average': {
      const shares = value('shares1') + value('shares2')
      primary = shares > 0
        ? (value('shares1') * value('price1') + value('shares2') * value('price2')) / shares
        : 0
      label = 'Weighted average purchase price'
      secondary = `Total shares: ${shares.toLocaleString('en-IN')} · Total invested: ${money(value('shares1') * value('price1') + value('shares2') * value('price2'))}`
      break
    }
    case 'property-tax': {
      primary = value('assessedValue') * rateValue('taxRate')
      label = 'Estimated annual property tax'
      secondary = `Assessed value: ${money(value('assessedValue'))} · Tax rate entered: ${value('taxRate')}%`
      break
    }
    case 'stamp-duty': {
      primary = value('propertyPrice') * rateValue('dutyRate') + value('registrationFee')
      label = 'Estimated stamp duty and fees'
      secondary = `Stamp duty: ${money(value('propertyPrice') * rateValue('dutyRate'))} · Registration and fixed fees: ${money(value('registrationFee'))}`
      break
    }
    case 'capital-gains': {
      const gain = value('salePrice') - value('purchasePrice') - value('expenses')
      primary = Math.max(0, gain) * rateValue('taxRate')
      label = 'Illustrative tax on the gain'
      secondary = `Estimated gain before tax: ${money(gain)} · Holding-period rules, indexation, and exemptions are not modeled`
      break
    }
    case 'insurance-premium': {
      primary = value('coverage') / 1000 * value('ratePerThousand') + value('riders')
      label = 'Estimated annual premium'
      secondary = `Coverage entered: ${money(value('coverage'))} · Actual premiums depend on insurer underwriting and policy terms`
      break
    }
    case 'retirement-account': {
      const balanceGrowth = monthlyCompoundValue(value('balance'), value('rate'), value('years'))
      const contributions = monthlyFutureValue(value('monthly') + value('employerMonthly'), value('rate'), value('years'))
      primary = balanceGrowth + contributions
      label = 'Projected retirement account balance'
      secondary = `Starting balance: ${money(value('balance'))} · Total contributions: ${money((value('monthly') + value('employerMonthly')) * months)}`
      break
    }
    case 'pension': {
      primary = value('salary') * value('serviceYears') * rateValue('accrualRate')
      label = 'Illustrative annual pension'
      secondary = `Estimated monthly equivalent: ${money(primary / 12)} · Formula uses the salary, service, and accrual rate entered`
      break
    }
    case 'social-security': {
      primary = value('monthlyBenefit') * Math.pow(1 + rateValue('cola'), value('years'))
      label = 'Projected monthly benefit'
      secondary = `Starting estimate: ${money(value('monthlyBenefit'))} · COLA assumption: ${value('cola')}% · Use your official benefit statement`
      break
    }
    case 'rmd': {
      primary = value('balance') / Math.max(1, value('divisor'))
      label = 'Illustrative required distribution'
      secondary = `Account balance: ${money(value('balance'))} · Confirm the applicable divisor with current official guidance`
      break
    }
    case 'future-value': {
      primary = value('principal') * Math.pow(1 + rateValue(), value('years'))
      label = 'Estimated future value'
      secondary = `Growth from ${money(value('principal'))} over ${value('years')} years at ${value('rate')}% annually`
      break
    }
  }

  return { primary, secondary, label }
}

function hasCalculatorFormula(
  calculator: CalculatorDefinition,
): calculator is CalculatorDefinition & { formula: CalculatorFormula } {
  return calculator.formula !== undefined
}

export default function CalculatorClient({ calculator }: { calculator: CalculatorDefinition }) {
  const [values, setValues] = useState<Record<string, number>>(
    Object.fromEntries(calculator.fields.map((field) => [field.key, field.defaultValue])),
  )
  const [draftValues, setDraftValues] = useState<Record<string, string>>({})
  const hasInvalidDraft = calculator.fields.some((field) => {
    const draft = draftValues[field.key]
    if (draft === undefined) return false
    const parsed = Number(draft)
    return draft.trim() === '' || !Number.isFinite(parsed) || parsed < field.min || parsed > field.max
  })

  const result = useMemo(() => {
    if (hasCalculatorFormula(calculator)) return calculateAdditionalResult(calculator, values)

    const value = (key: string) => values[key] ?? 0
    const monthly = value('monthly')
    const rate = value('rate')
    const years = value('years')
    let primary = 0
    let secondary = ''
    let label = 'Estimated value'

    switch (calculator.slug) {
      case 'sip':
      case 'sip-emi':
        primary = monthlyFutureValue(monthly, rate, years)
        secondary = `Total invested: ${formatCurrency(monthly * years * 12)}`
        break
      case 'step-up-sip': {
        const projection = stepUpSipFutureValue(monthly, rate, years, value('stepUp'))
        primary = projection.balance
        secondary = `Total invested: ${formatCurrency(projection.invested)} · Deposits are made monthly at month-end and step up once a year`
        break
      }
      case 'delay-cost': {
        const full = monthlyFutureValue(monthly, rate, years)
        const delayed = delayedMonthlyFutureValue(monthly, rate, years, value('delay'))
        primary = full - delayed
        label = 'Potential cost of delay'
        secondary = `Value if started today: ${formatCurrency(full)} · Value if started after ${value('delay')} years: ${formatCurrency(delayed)}`
        break
      }
      case 'target-amount':
        primary = value('target') / (monthlyFutureValue(1, rate, years) || 1)
        label = 'Required monthly SIP'
        secondary = `Target amount: ${formatCurrency(value('target'))}`
        break
      case 'child-education':
        primary = monthlyFutureValue(1, rate, years)
        primary = value('currentCost') * Math.pow(1 + value('inflation') / 100, years) / (primary || 1)
        label = 'Required monthly SIP'
        secondary = `Future education cost: ${formatCurrency(value('currentCost') * Math.pow(1 + value('inflation') / 100, years))}`
        break
      case 'retirement': {
        const futureExpense = value('monthlyExpense') * Math.pow(1 + value('inflation') / 100, years)
        const corpus = futureExpense * 12 * 25
        primary = corpus / (monthlyFutureValue(1, rate, years) || 1)
        label = 'Required monthly SIP'
        secondary = `Estimated retirement corpus: ${formatCurrency(corpus)}`
        break
      }
      case 'swp': {
          const projection = projectSystematicWithdrawal(value('corpus'), monthly, rate, years)
          primary = projection.remaining
          label = projection.depletedAtMonth
            ? 'Corpus exhausted before the end of the period'
            : 'Estimated remaining corpus'
          secondary = projection.depletedAtMonth
            ? `Withdrawn ${formatCurrency(projection.totalWithdrawn)} before depletion in month ${projection.depletedAtMonth} of ${years * 12} · Returns are assumed steady`
            : `Total withdrawals: ${formatCurrency(projection.totalWithdrawn)} · Returns are assumed steady and withdrawals occur monthly`
        break
      }
      case 'fixed-monthly-withdrawal': {
        const monthlyRate = rate / 12 / 100
        const months = years * 12
        primary = monthlyRate === 0
          ? value('corpus') / months
          : value('corpus') / ((1 - Math.pow(1 + monthlyRate, -months)) / monthlyRate)
        label = 'Estimated monthly withdrawal'
        secondary = `Starting corpus: ${formatCurrency(value('corpus'))}`
        break
      }
      case 'lumpsum':
        primary = value('principal') * Math.pow(1 + rate / 100, years)
        secondary = `Estimated gain: ${formatCurrency(primary - value('principal'))}`
        break
      case 'inflation':
        primary = value('amount') * Math.pow(1 + value('inflation') / 100, years)
        label = 'Future cost equivalent'
        secondary = `Purchasing power today: ${formatCurrency(value('amount'))}`
        break
      case 'cagr':
        primary = (Math.pow(value('final') / Math.max(value('initial'), 1), 1 / years) - 1) * 100
        label = 'Estimated CAGR'
        secondary = `Growth from ${formatCurrency(value('initial'))} to ${formatCurrency(value('final'))}`
        break
      case 'fixed-deposit': {
        const maturity = value('principal') * Math.pow(1 + value('rate') / 100 / 4, 4 * years)
        primary = maturity
        secondary = `Estimated interest: ${formatCurrency(maturity - value('principal'))}`
        break
      }
      case 'ppf': {
        primary = annualContributionFutureValue(value('annual'), value('rate'), years)
        secondary = `Total contributions: ${formatCurrency(value('annual') * years)}`
        break
      }
      case 'nps':
        primary = monthlyFutureValue(value('monthly'), value('rate'), years)
        secondary = `Total contributions: ${formatCurrency(value('monthly') * years * 12)}`
        break
      case 'epf': {
        const monthlyContribution = value('employeeMonthly') + value('employerMonthly')
        primary = monthlyFutureValue(monthlyContribution, value('rate'), years)
        secondary = `Total contributions: ${formatCurrency(monthlyContribution * years * 12)}`
        break
      }
      case 'home-loan-emi': {
        const emi = calculateEmi(value('principal'), value('rate'), years)
        const totalRepayment = emi * years * 12
        primary = emi
        label = 'Estimated monthly EMI'
        secondary = `Total interest: ${formatCurrency(totalRepayment - value('principal'))}`
        break
      }
      case 'mortgage-calculator': {
        const loanPrincipal = Math.max(0, value('principal') - value('downPayment'))
        const emi = calculateEmi(loanPrincipal, value('rate'), years)
        const totalRepayment = emi * years * 12
        primary = emi
        label = 'Estimated monthly mortgage payment'
        secondary = `Loan amount: ${formatCurrency(loanPrincipal)} · Total interest: ${formatCurrency(totalRepayment - loanPrincipal)}`
        break
      }
      case 'house-affordability': {
        const monthlyRate = value('rate') / 12 / 100
        const months = years * 12
        const availableForEmi = Math.max(0, value('monthlyIncome') - value('monthlyExpenses'))
        const maxLoan = monthlyRate === 0
          ? availableForEmi * months
          : availableForEmi / ((1 - Math.pow(1 + monthlyRate, -months)) / monthlyRate)
        const maxHomePrice = Math.max(0, maxLoan) + value('downPayment')
        primary = maxHomePrice
        label = 'Maximum affordable home price'
        secondary = `Max loan: ${formatCurrency(maxLoan)} · Down payment: ${formatCurrency(value('downPayment'))}`
        break
      }
      case 'debt-to-income': {
        const dti = value('monthlyIncome') > 0
          ? (value('monthlyDebt') / value('monthlyIncome')) * 100
          : 0
        primary = dti
        label = 'Debt-to-income ratio'
        secondary = `Monthly debt: ${formatCurrency(value('monthlyDebt'))} · Monthly income: ${formatCurrency(value('monthlyIncome'))}`
        break
      }
      case 'down-payment': {
        const downPaymentAmount = value('housePrice') * value('downPaymentPercent') / 100
        const monthsToSave = value('monthlySavings') > 0
          ? Math.ceil(downPaymentAmount / value('monthlySavings'))
          : 0
        primary = downPaymentAmount
        label = 'Down payment required'
        secondary = `Months to save at ${formatCurrency(value('monthlySavings'))}/month: ${monthsToSave}`
        break
      }
      case 'rent-vs-buy': {
        const comparison = compareRentAndBuy({
          monthlyRent: value('monthlyRent'),
          homePrice: value('homePrice'),
          downPayment: value('downPayment'),
          annualRate: value('rate'),
          years,
          annualAppreciation: value('appreciation'),
          annualMaintenance: value('maintenance'),
        })
        primary = comparison.difference
        label = 'Buy vs rent net difference'
        secondary = `Total rent: ${formatCurrency(comparison.totalRent)} · Net buying cost after estimated resale value: ${formatCurrency(comparison.buyNetCost)} · EMI: ${formatCurrency(comparison.monthlyPayment)}`
        break
      }
      case 'auto-loan-emi': {
        const loanPrincipal = Math.max(0, value('carPrice') - value('downPayment'))
        const emi = calculateEmi(loanPrincipal, value('rate'), years)
        const totalRepayment = emi * years * 12
        primary = emi
        label = 'Estimated monthly EMI'
        secondary = `Loan amount: ${formatCurrency(loanPrincipal)} · Total interest: ${formatCurrency(totalRepayment - loanPrincipal)}`
        break
      }
      case 'net-worth': {
        const totalAssets = value('cash') + value('investments') + value('property') + value('otherAssets')
        const totalLiabilities = value('homeLoan') + value('otherLoans') + value('creditCards')
        primary = totalAssets - totalLiabilities
        label = 'Net worth'
        secondary = `Total assets: ${formatCurrency(totalAssets)} · Total liabilities: ${formatCurrency(totalLiabilities)}`
        break
      }
      case 'bond-yield': {
        const annualCoupon = value('faceValue') * value('couponRate') / 100
        const currentYield = value('marketPrice') > 0 ? (annualCoupon / value('marketPrice')) * 100 : 0
        const yieldToMaturity = calculateBondYieldToMaturity(
          value('faceValue'),
          value('couponRate'),
          value('marketPrice'),
          years,
        )
        primary = yieldToMaturity ?? Number.NaN
        label = 'Estimated yield to maturity'
        secondary = `Current yield: ${currentYield.toFixed(2)}% · Annual coupon: ${formatCurrency(annualCoupon)} · Assumes one coupon payment per year and holding to maturity`
        break
      }
      case 'compound-interest': {
        const compounding = value('compounding') || 1
        const maturity = value('principal') * Math.pow(1 + value('rate') / 100 / compounding, compounding * years)
        primary = maturity
        label = 'Maturity value'
        secondary = `Interest earned: ${formatCurrency(maturity - value('principal'))}`
        break
      }
      case 'present-value': {
        const pv = value('futureValue') / Math.pow(1 + value('rate') / 100, years)
        primary = pv
        label = 'Present value'
        secondary = `Future value: ${formatCurrency(value('futureValue'))} · Discount rate: ${value('rate')}%`
        break
      }
      case 'annuity-payout': {
        const monthlyRate = value('rate') / 12 / 100
        const months = years * 12
        const payout = monthlyRate === 0
          ? value('corpus') / months
          : value('corpus') * monthlyRate / (1 - Math.pow(1 + monthlyRate, -months))
        primary = payout
        label = 'Estimated monthly payout'
        secondary = `Total payouts over ${years} years: ${formatCurrency(payout * months)}`
        break
      }
      case 'apr-calculator': {
        const monthlyRate = value('interestRate') / 12 / 100
        const months = years * 12
        const emi = monthlyRate === 0
          ? value('loanAmount') / months
          : value('loanAmount') * monthlyRate * Math.pow(1 + monthlyRate, months) / (Math.pow(1 + monthlyRate, months) - 1)
        const totalRepayment = emi * months
        const netDisbursement = value('loanAmount') - value('fees')
        const apr = netDisbursement > 0
          ? calculateAprFromPayments(netDisbursement, emi, months)
          : Number.NaN
        primary = apr
        label = 'Estimated APR including fees'
        secondary = netDisbursement > 0
          ? `Monthly EMI: ${formatCurrency(emi)} · Total repayment: ${formatCurrency(totalRepayment)} · Upfront fees: ${formatCurrency(value('fees'))}`
          : 'Fees must be less than the loan amount to calculate an APR.'
        break
      }
      default:
        primary = 0
    }

    return { primary, secondary, label }
  }, [calculator, values])

  const IconComponent = ICON_MAP[calculator.icon] || FiTrendingUp
  const resetValues = () => {
    setValues(Object.fromEntries(calculator.fields.map((field) => [field.key, field.defaultValue])))
    setDraftValues({})
  }
  const editorialGuide = getCalculatorEditorialGuide(calculator)
  const extendedGuide = getCalculatorExtendedGuide(calculator)
  const formulaGuide = getCalculatorFormula(calculator)
  const projectionTable = useMemo(() => buildCalculatorProjectionTable(calculator, values), [calculator, values])
  const secondaryTable = useMemo(() => buildCalculatorSecondaryTable(calculator, values), [calculator, values])
  const resultShare = useMemo(() => getCalculatorResultShare(calculator, values), [calculator, values])
  const faqs = getCalculatorFaqs(calculator)
  const sources = getCalculatorSources(calculator)
  const relatedGuides = getCalculatorRelatedGuides(calculator.slug)
  const categoryMatches = calculators.filter((item) => item.category === calculator.category && item.slug !== calculator.slug)
  const popularFallback = calculators.filter(
    ({ slug }) => ['sip', 'loan-calculator', 'retirement', 'home-loan-emi', 'fixed-deposit', 'ppf', 'hra-calculator'].includes(slug) && slug !== calculator.slug,
  )
  const popularCalculators = [...categoryMatches, ...popularFallback]
    .filter((item, index, list) => list.findIndex((x) => x.slug === item.slug) === index)
    .slice(0, 6)

  return (
    <div className="mx-auto max-w-6xl px-4 py-5 sm:px-6 sm:py-9">
      <nav className="mb-5 text-xs text-[var(--muted)]" aria-label="Breadcrumb">
        <Link href="/" className="hover:text-[var(--brand-red)]">Home</Link>
        <span className="px-2">/</span>
        <Link href="/financial-calculators" className="hover:text-[var(--brand-red)]">Financial Calculators</Link>
        <span className="px-2">/</span>
        <span>{calculator.title}</span>
      </nav>
      <section className="mb-6 border-b border-[var(--line)] pb-6 sm:pb-8">
        <div className="flex flex-col gap-5 sm:flex-row sm:items-start sm:justify-between">
          <div className="max-w-3xl">
            <h1 className="font-heading text-3xl font-bold leading-tight text-[var(--ink)] sm:text-5xl">{calculator.title}</h1>
            <p className="mt-3 max-w-2xl text-base leading-relaxed text-[var(--muted)]">{editorialGuide.intro}</p>
            <p className="mt-2.5 text-sm font-medium text-[var(--muted)] sm:text-xs">
              Category: <span className="text-[var(--brand-red)]">{calculator.category}</span> · {calculator.region === 'United States' ? 'U.S. scenario model' : 'India rupee calculation'}
            </p>
          </div>
          <div className="hidden h-14 w-14 shrink-0 items-center justify-center rounded-xl border border-[var(--line)] bg-[var(--surface)] text-[var(--brand-red)] sm:flex">
            <IconComponent size={26} aria-hidden="true" />
          </div>
        </div>
      </section>

      <aside aria-hidden="true" className="sticky top-12 md:top-16 z-20 mb-4 flex items-center justify-between gap-3 rounded-xl border border-[var(--brand-red)]/25 bg-[var(--surface)] px-4 py-3 shadow-sm lg:hidden">
        <div className="min-w-0">
          <p className="truncate text-xs font-semibold text-[var(--muted)]">{hasInvalidDraft ? 'Check your inputs' : result.label}</p>
          <p className="text-xs font-semibold text-[var(--brand-red)]">Your estimate</p>
        </div>
        <p className="max-w-[55%] shrink-0 overflow-hidden text-ellipsis whitespace-nowrap text-right text-base font-extrabold tabular-nums text-[var(--ink)] sm:text-lg">
          {hasInvalidDraft ? '-' : formatResult(result.primary, calculator.currency, calculator.resultFormat, calculator.resultUnit)}
        </p>
      </aside>

      <section className="grid grid-cols-1 items-start gap-6 lg:grid-cols-[minmax(0,1.15fr)_minmax(320px,0.85fr)]">
        <div className="rounded-2xl border border-[var(--line)] bg-[var(--surface)] p-5 sm:p-7">
          <div className="mb-6 flex items-start justify-between gap-4 border-b border-[var(--line)] pb-5">
            <div>
              <h2 className="font-heading text-xl font-bold text-[var(--ink)] sm:text-2xl">Your inputs</h2>
              <p className="mt-1 text-sm leading-relaxed text-[var(--muted)]">Edit a value or move a slider. Results use valid values within the displayed limits.</p>
            </div>
            <button
              type="button"
              onClick={resetValues}
              className="inline-flex min-h-11 shrink-0 items-center gap-2 rounded-lg border border-[var(--line)] px-4 py-2.5 text-xs font-semibold text-[var(--muted)] transition hover:border-[var(--brand-red)] hover:text-[var(--brand-red)]"
            >
              <FiRotateCcw size={14} aria-hidden="true" /> Reset
            </button>
          </div>

          <div className="grid gap-x-6 gap-y-6 sm:grid-cols-2">
            {calculator.fields.map((field) => {
              const minimum = getMinimum(field)
              const draft = draftValues[field.key]
              const parsedDraft = draft === undefined ? values[field.key] : Number(draft)
              const invalidDraft = draft !== undefined
                && (draft.trim() === '' || !Number.isFinite(parsedDraft) || parsedDraft < minimum || parsedDraft > field.max)

              return (
                <div key={field.key} className="pb-1">
                  <label htmlFor={`${field.key}-value`} className="block">
                    <span className="block text-sm font-semibold text-[var(--ink)]">{field.label}</span>
                    <span className="mt-2 flex items-center gap-2">
                    {(field.suffix === '₹' || field.suffix === '$') && <span className="shrink-0 text-sm font-semibold text-[var(--muted)]">{field.suffix}</span>}
                      <input
                        id={`${field.key}-value`}
                        type="text"
                        inputMode="decimal"
                        value={draftValues[field.key] ?? ((field.suffix === '₹' || field.suffix === '$') ? formatInputNumber(values[field.key], calculator.currency) : String(values[field.key]))}
                        aria-invalid={invalidDraft}
                        onFocus={() => setDraftValues((current) => ({ ...current, [field.key]: String(values[field.key]) }))}
                        onBlur={() => {
                          const rawValue = draftValues[field.key] ?? String(values[field.key])
                          const parsedValue = Number(rawValue.replace(/,/g, ''))
                          const fallbackValue = clampValue(field.defaultValue, minimum, field.max)
                          const clampedValue = rawValue === '' || rawValue === '.' || rawValue === '-' || rawValue === '-.' || !Number.isFinite(parsedValue)
                            ? fallbackValue
                            : clampValue(parsedValue, minimum, field.max)
                          const nextValue = field.suffix === '₹' || field.suffix === '$'
                            ? Math.round(clampedValue * 100) / 100
                            : clampedValue

                          setValues((current) => ({ ...current, [field.key]: nextValue }))
                          setDraftValues((current) => {
                            const next = { ...current }
                            delete next[field.key]
                            return next
                          })
                        }}
                        onChange={(event) => {
                          const nextDraft = event.target.value.replace(/,/g, '')
                          if (!/^-?\d*\.?\d*$/.test(nextDraft)) return

                          setDraftValues((current) => ({ ...current, [field.key]: nextDraft }))
                          if (nextDraft !== '' && nextDraft !== '.') {
                            const parsedValue = Number(nextDraft)
                            if (Number.isFinite(parsedValue) && parsedValue >= minimum && parsedValue <= field.max) {
                              setValues((current) => ({
                                ...current,
                                [field.key]: parsedValue,
                              }))
                            }
                          }
                        }}
                        className="w-full min-w-0 rounded-lg border border-[var(--line)] bg-[var(--page)] px-3.5 py-2.5 text-right text-sm font-bold tabular-nums text-[var(--ink)] outline-none transition focus:border-[var(--brand-red)] focus:ring-2 focus:ring-[var(--brand-red)]/10"
                      />
                    {field.suffix !== '₹' && field.suffix !== '$' && <span className="shrink-0 text-xs font-medium text-[var(--muted)]">{field.suffix}</span>}
                    </span>
                  </label>
                  <input
                    id={field.key}
                    type="range"
                    aria-label={`Adjust ${field.label}`}
                    min={minimum}
                    max={field.max}
                    step={field.step}
                    value={clampValue(values[field.key], minimum, field.max)}
                    onChange={(event) => {
                      const nextValue = Number(event.target.value)
                      setValues((current) => ({ ...current, [field.key]: nextValue }))
                      setDraftValues((current) => {
                        const next = { ...current }
                        delete next[field.key]
                        return next
                      })
                    }}
                    className="mt-4 w-full accent-[var(--brand-red)]"
                  />
                  <div className="mt-1.5 flex justify-between gap-2 text-xs tabular-nums text-[var(--muted)]">
                    <span>{formatFieldBoundary(minimum, field.suffix, calculator.currency)}</span>
                    <span>{formatFieldBoundary(field.max, field.suffix, calculator.currency)}</span>
                  </div>
                  {invalidDraft && (
                    <p className="mt-2 text-xs font-medium text-red-700" role="alert">
                      Enter a value from {formatFieldBoundary(minimum, field.suffix, calculator.currency)} to {formatFieldBoundary(field.max, field.suffix, calculator.currency)}.
                    </p>
                  )}
                </div>
              )
            })}
          </div>
        </div>

        <aside className="h-fit overflow-hidden rounded-2xl border border-[var(--brand-red)]/25 bg-[var(--surface)] lg:sticky lg:top-24">
          <div className="bg-[var(--brand-red)] p-6 text-white sm:p-7">
            <p className="text-xs font-semibold text-white/85">Your estimate</p>
            <p className="mt-3 text-sm font-semibold text-white/90">{hasInvalidDraft ? 'Check your inputs' : result.label}</p>
            <p aria-live="polite" aria-atomic="true" className="mt-1 min-h-[2.2em] break-words text-3xl font-extrabold leading-tight tracking-tight tabular-nums line-clamp-2 sm:text-4xl">
              {hasInvalidDraft ? '-' : formatResult(result.primary, calculator.currency, calculator.resultFormat, calculator.resultUnit)}
            </p>
          </div>
          <div className="p-6 sm:p-7">
            <p className="text-xs font-semibold text-[var(--muted)]">Breakdown</p>
            <p className="mt-2 text-sm leading-relaxed tabular-nums text-[var(--ink)] lg:min-h-[4.5rem]">
              {hasInvalidDraft ? 'Correct the highlighted values to update this estimate.' : result.secondary}
            </p>
            {!hasInvalidDraft && resultShare && (
              <div className="mt-5 border-t border-[var(--line)] pt-4">
                <div className="flex justify-between gap-2 text-xs font-semibold text-[var(--ink)]">
                  <span>{resultShare.primaryLabel} ({resultShare.primarySharePct}%)</span>
                  <span className="text-[var(--brand-red)]">{resultShare.secondaryLabel} ({resultShare.secondarySharePct}%)</span>
                </div>
                <div className="mt-2 flex h-2.5 w-full overflow-hidden rounded-full bg-[var(--line)]">
                  <div
                    className="h-full bg-[var(--ink)]/80 transition-all"
                    style={{ width: `${resultShare.primarySharePct}%` }}
                  />
                  <div
                    className="h-full bg-[var(--brand-red)] transition-all"
                    style={{ width: `${resultShare.secondarySharePct}%` }}
                  />
                </div>
              </div>
            )}
            <div className="mt-5 flex items-start gap-2 border-t border-[var(--line)] pt-4 text-xs leading-relaxed text-[var(--muted)]">
              <FiInfo className="mt-0.5 shrink-0 text-[var(--brand-red)]" size={16} aria-hidden="true" />
              <span>Educational estimate only. Check applicable taxes, charges, and product terms before committing funds.</span>
            </div>
          </div>
        </aside>
      </section>

      <article className="mt-10 divide-y divide-[var(--line)] border-t border-[var(--line)]">
        <section className="py-8">
          <h2 className="font-heading text-2xl font-bold text-[var(--ink)]">{projectionTable.title}</h2>
          <p className="mt-2 text-sm leading-relaxed text-[var(--muted)]">{projectionTable.subtitle}</p>
          <div className="mt-5 overflow-x-auto rounded-xl border border-[var(--line)] bg-[var(--surface)]">
            <table className="w-full min-w-[540px] border-collapse text-left text-sm">
              <thead>
                <tr className="border-b border-[var(--line)] bg-[var(--page)] text-xs font-semibold text-[var(--ink)]">
                  {projectionTable.columns.map((col, idx) => (
                    <th key={col} className={`px-4 py-3 ${idx > 0 ? 'text-right' : ''}`}>{col}</th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--line)] text-[var(--muted)]">
                {projectionTable.rows.map((row) => (
                  <tr key={row[0]} className="hover:bg-[var(--page)]/60">
                    {row.map((cell, idx) => (
                      <td
                        key={`${row[0]}-${idx}`}
                        className={`px-4 py-3 tabular-nums ${idx === 0 ? 'font-semibold text-[var(--ink)]' : 'text-right'} ${idx === row.length - 1 ? 'font-semibold text-[var(--ink)]' : ''}`}
                      >
                        {cell}
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
            <p className="mt-2.5 text-xs text-[var(--muted)]">{projectionTable.caption}</p>
        </section>

        <section className="py-8">
          <h2 className="font-heading text-2xl font-bold text-[var(--ink)]">{secondaryTable.title}</h2>
          <p className="mt-2 text-sm leading-relaxed text-[var(--muted)]">{secondaryTable.subtitle}</p>
          <div className="mt-5 overflow-x-auto rounded-xl border border-[var(--line)] bg-[var(--surface)]">
            <table className="w-full min-w-[540px] border-collapse text-left text-sm">
              <thead>
                <tr className="border-b border-[var(--line)] bg-[var(--page)] text-xs font-semibold text-[var(--ink)]">
                  {secondaryTable.columns.map((col, idx) => (
                    <th key={col} className={`px-4 py-3 ${idx > 0 ? 'text-right' : ''}`}>{col}</th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--line)] text-[var(--muted)]">
                {secondaryTable.rows.map((row) => (
                  <tr key={row[0]} className="hover:bg-[var(--page)]/60">
                    {row.map((cell, idx) => (
                      <td
                        key={`${row[0]}-sec-${idx}`}
                        className={`px-4 py-3 tabular-nums ${idx === 0 ? 'font-semibold text-[var(--ink)]' : 'text-right'} ${idx === row.length - 1 ? 'font-semibold text-[var(--ink)]' : ''}`}
                      >
                        {cell}
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <p className="mt-2.5 text-xs text-[var(--muted)]">{secondaryTable.caption}</p>
        </section>

        <section className="py-8">
          <h2 className="font-heading text-2xl font-bold text-[var(--ink)]">How the {calculator.title} formula works</h2>
          <div className="mt-4 rounded-xl border border-[var(--line)] bg-[var(--surface)] p-5">
            <p className="font-mono text-sm font-semibold text-[var(--ink)] sm:text-base">{formulaGuide.expression}</p>
            <dl className="mt-4 grid gap-3 border-t border-[var(--line)] pt-4 sm:grid-cols-2">
              {formulaGuide.variables.map((item) => (
                <div key={item.symbol} className="text-sm">
                  <dt className="font-mono font-bold text-[var(--brand-red)]">{item.symbol}</dt>
                  <dd className="mt-0.5 text-[var(--muted)]">{item.meaning}</dd>
                </div>
              ))}
            </dl>
          </div>
          <p className="mt-4 text-sm leading-relaxed text-[var(--muted)]">{formulaGuide.explanation}</p>
        </section>

        <section className="py-8 grid gap-8 lg:grid-cols-2">
          <div>
            <h2 className="font-heading text-2xl font-bold text-[var(--ink)]">How to use this {calculator.title}</h2>
            <ol className="mt-4 space-y-3 text-sm leading-relaxed text-[var(--muted)]">
              {editorialGuide.steps.map((step, index) => (
                <li key={step} className="flex gap-3">
                  <span className="font-mono font-bold text-[var(--brand-red)]">{index + 1}.</span>
                  <span>{step}</span>
                </li>
              ))}
            </ol>
          </div>
          <div className="rounded-xl border border-[var(--line)] bg-[var(--surface)] p-5 sm:p-6">
            <h3 className="font-heading text-lg font-bold text-[var(--ink)]">Worked {calculator.title} example</h3>
            <p className="mt-2 text-sm font-medium text-[var(--ink)]">{editorialGuide.example.scenario}</p>
            <p className="mt-2 text-sm leading-relaxed text-[var(--muted)]">{editorialGuide.example.math}</p>
            <p className="mt-3 border-t border-[var(--line)] pt-3 text-xs leading-relaxed text-[var(--muted)]">
              <strong className="text-[var(--ink)]">Takeaway:</strong> {editorialGuide.example.takeaway}
            </p>
          </div>
        </section>

        <section className="py-8">
          <h2 className="font-heading text-2xl font-bold text-[var(--ink)]">Key rules, benchmarks, and common mistakes</h2>
          <div className="mt-5 grid gap-6 md:grid-cols-2">
            {editorialGuide.rulesAndBenchmarks.map((rule) => (
              <div key={rule.heading}>
                <h3 className="text-base font-bold text-[var(--ink)]">{rule.heading}</h3>
                <p className="mt-2 text-sm leading-relaxed text-[var(--muted)]">{rule.body}</p>
              </div>
            ))}
          </div>
          <div className="mt-6 border-t border-[var(--line)] pt-5">
            <h3 className="text-base font-bold text-[var(--ink)]">Mistakes to avoid when using a {calculator.title.toLowerCase()}</h3>
            <ul className="mt-3 list-disc space-y-2 pl-5 text-sm leading-relaxed text-[var(--muted)]">
              {editorialGuide.mistakes.map((mistake) => (
                <li key={mistake}>{mistake}</li>
              ))}
            </ul>
          </div>
        </section>

        <section className="py-8">
          <h2 className="font-heading text-2xl font-bold text-[var(--ink)]">How to interpret your {calculator.title} results</h2>
          <div className="mt-5 grid gap-5 md:grid-cols-3 text-sm leading-relaxed text-[var(--muted)]">
            <div className="border-t-2 border-[var(--line)] pt-3.5">
              <p className="font-semibold text-[var(--ink)]">1. Run a downside stress test</p>
              <p className="mt-1.5">Lower assumed returns by 2% or raise borrowing interest by 1% above to confirm your monthly household budget still works comfortably.</p>
            </div>
            <div className="border-t-2 border-[var(--line)] pt-3.5">
              <p className="font-semibold text-[var(--ink)]">2. Adjust for tax and inflation</p>
              <p className="mt-1.5">Headline numbers in any {calculator.title.toLowerCase()} are pre-tax unless specified - apply your slab rate or capital gains rules and 6% Indian inflation.</p>
            </div>
            <div className="border-t-2 border-[var(--line)] pt-3.5">
              <p className="font-semibold text-[var(--ink)]">3. Protect short-term liquidity first</p>
              <p className="mt-1.5">Before locking money into long tenures or big EMIs, verify 6 months of essential household expenses sit accessible in bank FDs or liquid funds.</p>
            </div>
          </div>
          <div className="mt-6 border-t border-[var(--line)] pt-5 text-sm leading-relaxed text-[var(--muted)]">
            <h3 className="text-base font-bold text-[var(--ink)]">Review cadence and practical governance for Indian households</h3>
            <p className="mt-2">
              Good personal finance is built on calm periodic reviews rather than daily tinkering. After running your numbers inside this {calculator.title}, lock a quarterly reminder to reconcile actual bank statements, mutual fund folios, or loan balances against your original plan. Whenever RBI repo rate announcements shift deposit or loan spreads, re-test your inputs in seconds so surplus cash works efficiently without adding unnecessary risk. Keep digital copies of KYC records, policy schedules, Form 26AS/AIS statements, and nominee confirmations organized in one shared family folder.
            </p>
          </div>
        </section>

        <section className="py-8 grid gap-8 lg:grid-cols-2">
          <div>
            <h2 className="font-heading text-2xl font-bold text-[var(--ink)]">{extendedGuide.checklistTitle}</h2>
            <ul className="mt-4 divide-y divide-[var(--line)] text-sm leading-relaxed text-[var(--muted)]">
              {extendedGuide.checklistItems.map((item) => (
                <li key={item.label} className="py-3 first:pt-0">
                  <span className="font-semibold text-[var(--ink)]">{item.label}:</span> {item.detail}
                </li>
              ))}
            </ul>
          </div>
          <div>
            <h2 className="font-heading text-2xl font-bold text-[var(--ink)]">{extendedGuide.comparisonTitle}</h2>
            <dl className="mt-4 divide-y divide-[var(--line)] text-sm">
              {extendedGuide.comparisonItems.map((item) => (
                <div key={item.option} className="py-3.5 first:pt-0">
                  <dt className="font-semibold text-[var(--ink)]">{item.option}</dt>
                  <dd className="mt-1 leading-relaxed text-[var(--muted)]">{item.summary}</dd>
                  <dd className="mt-1 text-xs font-medium text-[var(--brand-red)]">Best for: {item.bestFor}</dd>
                </div>
              ))}
            </dl>
          </div>
        </section>

        <section className="py-8 grid gap-8 lg:grid-cols-2">
          <div>
            <h2 className="font-heading text-xl font-bold text-[var(--ink)]">Official sources and references</h2>
            <p className="mt-2 text-sm text-[var(--muted)]">Cross-check current regulatory rules, rates, and circulars directly on official portals.</p>
            <ul className="mt-4 space-y-2.5 text-sm">
              {sources.map((src) => (
                <li key={src.url + src.name}>
                  <a
                    href={src.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 font-medium text-[var(--brand-red)] hover:underline"
                  >
                    <span>{src.name}</span>
                    <FiExternalLink size={13} aria-hidden="true" />
                  </a>
                </li>
              ))}
            </ul>
          </div>
          <div>
            <h2 className="font-heading text-xl font-bold text-[var(--ink)]">Related HelloMacha guides</h2>
            <p className="mt-2 text-sm text-[var(--muted)]">Practical deep-dives written in plain language for Indian households.</p>
            <div className="mt-4 space-y-2.5">
              {relatedGuides.map((guide) => (
                <Link
                  key={guide.href}
                  href={guide.href}
                  className="group flex items-center justify-between rounded-lg border border-[var(--line)] bg-[var(--surface)] px-4 py-3 text-sm font-semibold text-[var(--ink)] transition hover:border-[var(--brand-red)]/60 hover:text-[var(--brand-red)]"
                >
                  <span>{guide.title}</span>
                  <FiArrowRight size={14} className="shrink-0 text-[var(--brand-red)]" aria-hidden="true" />
                </Link>
              ))}
            </div>
          </div>
        </section>

        <section className="py-8">
          <h2 className="font-heading text-2xl font-bold text-[var(--ink)]">Frequently asked questions about {calculator.title}</h2>
          <div className="mt-5 space-y-5 text-sm leading-relaxed text-[var(--muted)]">
            {faqs.map((faq) => (
              <div key={faq.question}>
                <h3 className="text-base font-semibold text-[var(--ink)]">{faq.question}</h3>
                <p className="mt-1.5">{faq.answer}</p>
              </div>
            ))}
          </div>
        </section>

        <section className="py-8">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
            <div>
              <h2 className="font-heading text-xl font-bold text-[var(--ink)]">More {(calculator.category ?? 'financial').toLowerCase()} &amp; related calculators</h2>
              <p className="mt-1 text-sm text-[var(--muted)]">Run your next scenario with another free HelloMacha calculator.</p>
            </div>
            <Link href="/financial-calculators" className="inline-flex min-h-11 items-center gap-2 text-sm font-semibold text-[var(--brand-red)] hover:underline sm:min-h-0">
              View all calculators <FiArrowRight size={14} />
            </Link>
          </div>
          <div className="mt-5 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {popularCalculators.map((item) => (
              <Link
                key={item.slug}
                href={`/financial-calculators/${item.slug}`}
                className="group rounded-xl border border-[var(--line)] bg-[var(--surface)] p-4 transition hover:border-[var(--brand-red)]/50 hover:bg-[var(--surface-hover)]"
              >
                <span className="font-semibold text-[var(--ink)] group-hover:text-[var(--brand-red)]">{item.title}</span>
                <span className="mt-1 block text-xs leading-relaxed text-[var(--muted)]">{item.description}</span>
              </Link>
            ))}
          </div>
        </section>
      </article>
    </div>
  )
}
