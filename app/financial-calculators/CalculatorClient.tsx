'use client'

import { useMemo, useState } from 'react'
import Link from 'next/link'
import { FiArrowRight, FiInfo, FiAlertTriangle, FiHelpCircle, FiTrendingUp, FiRefreshCw, FiClock, FiTarget, FiMinus, FiDollarSign, FiThermometer, FiActivity, FiShield, FiUsers, FiBriefcase, FiHome, FiPercent, FiCreditCard, FiZap, FiPieChart, FiRotateCcw } from 'react-icons/fi'
import { MdOutlineSchool, MdCompareArrows, MdStore, MdDirectionsCar } from 'react-icons/md'
import { calculators, type CalculatorDefinition, type CalculatorFormula } from './calculatorData'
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

function getMethodology(slug: string, formula?: CalculatorFormula) {
  if (formula) {
    switch (formula) {
      case 'loan-refinance':
        return 'Compares the remaining scheduled payments on the current balance and current remaining term with payments on a new loan using its selected term. Upfront refinancing costs are added to the new-loan cost; lender charges and payment timing may differ.'
      case 'loan':
      case 'loan-comparison':
      case 'loan-against-securities':
      case 'flat-vs-reducing':
        return 'Uses the standard amortizing-loan payment formula with monthly payments and a fixed annual rate. The estimate excludes variable rates and any fees not entered.'
      case 'loan-payoff':
      case 'debt-snowball':
        return 'Accrues interest monthly and applies minimum payments before extra payments. In the snowball model, minimum payments freed by paid debts are rolled into the smallest remaining balance. Payment timing and lender rules may differ.'
      case 'credit-card-payoff':
        return 'Accrues interest monthly and applies the entered fixed payment each month. If the payment does not exceed monthly interest, the balance will not decline. Actual issuer terms and payment timing may differ.'
      case 'lease':
        return 'Estimates depreciation and a simplified financing charge across the lease term. Taxes, mileage limits, lender-specific money factors, and contract fees are not modeled unless entered.'
      case 'rent-cost':
        return 'Adds each year of rent after applying the annual increase, along with recurring monthly fees. It does not discount future payments for inflation or investment returns.'
      case 'rental-yield':
        return 'Subtracts the vacancy allowance and entered operating costs from scheduled rent, then compares net operating income with the purchase price.'
      case 'savings-growth':
      case 'retirement-account':
        return 'Projects both the starting balance and recurring contributions with monthly compounding. Contributions are assumed at the end of each month; actual returns and product rules vary.'
      case 'rd':
        return 'Estimates monthly deposits with quarterly compounding, assuming deposits are made at month-end. Banks may use different installment dates, day counts, and rounding rules.'
      case 'compound-growth':
      case 'future-value':
        return 'Compounds the starting amount at the entered annual rate and frequency. The calculation does not include taxes, fees, or changes in the rate.'
      case 'simple-interest':
        return 'Calculates interest as principal multiplied by the annual rate and time. Interest is not added to principal during the term.'
      case 'interest-rate':
        return 'Solves for the annual compound rate that links the entered starting and future values over the selected number of years.'
      case 'average-return':
        return 'Adds the entered annual percentage returns and divides by the number of periods. This arithmetic average is not a compounded annual growth rate.'
      case 'irr':
        return 'Finds the annual discount rate that makes the present value of the entered annual cash flows equal to the initial investment. Cash flows are assumed to occur at year-end.'
      case 'roi':
        return 'Divides the net gain after entered costs by total invested capital, including those costs, and expresses the result as a percentage.'
      case 'payback':
        return 'Divides the initial investment by a constant annual net cash flow. It does not account for the time value of money or changing cash flows.'
      case 'annuity':
        return 'Calculates a level monthly payment that amortizes the entered balance over the selected term at a fixed monthly rate.'
      case 'tax-estimate':
      case 'take-home':
      case 'tds':
      case 'hra':
      case 'capital-gains':
        return 'Applies the rate and deductions entered by the user. Tax brackets, eligibility conditions, current-year limits, and other statutory rules are not automatically applied.'
      case 'currency-conversion':
        return 'Multiplies the source amount by the exchange rate entered, then subtracts the stated conversion fee. Rates are not fetched live.'
      case 'sales-tax':
        return 'Applies the entered tax rate to the pre-tax amount and adds it to the total. Exemptions, thresholds, and jurisdiction-specific rules are not modeled.'
      case 'debt-consolidation':
        return 'Compares remaining amortized payments using the current debt term with a new consolidation loan using its selected term. Upfront fees are added to the new-loan cost; actual balances and lender terms may differ.'
      case 'college-cost':
        return 'Inflates today’s education cost by the annual rate for the selected period. When a savings return is entered, it also estimates the monthly contribution needed to fund that future cost.'
      case 'depreciation':
        return 'Uses straight-line depreciation: (cost minus salvage value) divided evenly over the useful life.'
      case 'margin':
        return 'Calculates profit as revenue minus cost, then divides profit by revenue. Markup is shown separately as profit divided by cost.'
      case 'discount':
        return 'Multiplies the original price by the discount percentage and subtracts the savings from the original price.'
      case 'budget':
        return 'Subtracts the listed spending, debt payments, and savings from monthly take-home income to estimate the unallocated amount or shortfall.'
      case 'commission':
        return 'Multiplies eligible sales by the commission rate entered. Tiered plans, returns, and bonuses are not included.'
      case 'fire':
        return 'Inflates current monthly expenses to the target retirement age, annualizes them, and divides by the selected initial withdrawal rate. Lean and Fat FIRE use illustrative 5% and 2% withdrawal rates; Coast FIRE discounts the target using the pre-retirement return assumption.'
      case 'ssy':
        return 'Adds each annual contribution at the start of its contribution year and compounds the balance annually. Government rates, eligibility, contribution dates, and account-specific rules can change.'
      case 'apy':
        return 'Estimates the corpus for a 20-year level pension payout, then solves for monthly savings to age 60. This is a general scenario model and not the official APY contribution schedule.'
      case 'scss':
        return 'Estimates quarterly interest as principal times the annual rate divided by four. It assumes interest is paid out rather than reinvested.'
      case 'pmay':
        return 'Uses the entered loan amount, subsidy rate, and term for a simple-interest illustration only. It does not apply PMAY eligibility rules, caps, or the official subsidy calculation.'
      case 'gratuity':
        return 'Uses the common estimate of 15/26 of monthly wages for each completed year of service, when the entered service is at least five years. Statutory ceilings and exceptions are excluded.'
      case 'zakat':
        return 'Applies 2.5% to the eligible assets entered after subtracting short-term liabilities. Nisab, lunar-year timing, and asset-specific religious guidance are not assessed.'
      case 'stock-split':
        return 'Multiplies the share count by the split ratio and divides the theoretical per-share price by the same ratio, before market movement.'
      case 'post-office-mis':
        return 'Estimates monthly interest as principal multiplied by the annual rate divided by twelve. Interest is treated as paid out; taxes and account limits are not included.'
      case 'stock-average':
        return 'Divides the total cost of the entered purchases by the combined share count to calculate a weighted average price.'
      case 'property-tax':
        return 'Multiplies the assessed property value by the annual tax rate entered. Local valuation methods, rebates, and charges are not modeled.'
      case 'stamp-duty':
        return 'Applies the entered duty rate to the property value and adds the registration and fixed fees supplied.'
      case 'insurance-premium':
        return 'Multiplies coverage in thousands by the entered premium per thousand, then adds annual rider costs. It is not an insurer quote.'
      case 'pension':
        return 'Multiplies final average salary by credited service years and the entered annual accrual rate. Plan-specific vesting and benefit limits are not modeled.'
      case 'social-security':
        return 'Compounds the monthly benefit estimate from the user’s statement by the assumed annual cost-of-living adjustment.'
      case 'rmd':
        return 'Divides the account balance by the distribution-period divisor entered. The applicable divisor depends on current rules and individual circumstances.'
    }
  }

  switch (slug) {
    case 'sip':
    case 'step-up-sip':
    case 'target-amount':
    case 'child-education':
    case 'retirement':
    case 'sip-emi':
      return 'Uses monthly compounding based on the expected annual return and investment period. Monthly contributions are assumed to be made at month-end; actual dates and investment returns vary.'
    case 'delay-cost':
      return 'Compares two plans at the same end date: monthly contributions start today in one plan and after the selected delay in the other. The later contributions keep compounding through the remaining period; contributions are assumed at month-end.'
    case 'swp':
    case 'fixed-monthly-withdrawal':
      return 'Uses a monthly return assumption and fixed withdrawals at month-end. The SWP projection stops when the balance is exhausted. It does not include taxes, fees, inflation in withdrawals, or market volatility.'
    case 'lumpsum':
      return 'Uses annual compounding on the initial investment at the selected expected return. Actual market returns are not constant.'
    case 'inflation':
      return 'Projects the selected amount using the chosen annual inflation rate. Inflation varies across products, services, and time.'
    case 'cagr':
      return 'Calculates the annualized growth rate between the initial and final values. It assumes one beginning value and one ending value, without interim deposits or withdrawals.'
    case 'fixed-deposit':
      return 'Uses quarterly compounding to estimate fixed-deposit maturity. Actual bank rates, taxes, payout frequency, and premature-withdrawal rules may differ.'
    case 'ppf':
    return 'Projects annual contributions at the start of each year using the selected rate. PPF rates are notified by the government and may change; actual account rules and contribution timing matter.'
    case 'nps':
      return 'Uses monthly compounding on regular contributions. NPS returns are market-linked and the final withdrawal, annuity, tax, and allocation rules are not modeled here.'
    case 'epf':
      return 'Uses the employee and employer contributions entered by the user with monthly compounding. This is a simplified estimate: actual EPF balances depend on eligible wages, EPS allocation, contribution rules, interest declarations, and employment history.'
    case 'home-loan-emi':
      return 'Uses the standard reducing-balance EMI formula. It excludes processing fees, insurance, floating-rate changes, taxes, prepayments, and other lender charges.'
    case 'mortgage-calculator':
      return 'Subtracts the down payment from the property price to get the loan principal, then applies the standard reducing-balance EMI formula. It excludes stamp duty, registration, insurance, processing fees, and other charges.'
    case 'house-affordability':
      return 'Calculates the maximum loan amount from monthly income minus expenses using the EMI formula in reverse, then adds your down payment to get the maximum affordable home price. It assumes all income minus expenses is available for EMI.'
    case 'debt-to-income':
      return 'Divides total monthly debt payments by monthly gross income and multiplies by 100. Lenders typically prefer DTI below 40%; higher ratios reduce loan eligibility.'
    case 'down-payment':
      return 'Multiplies the house price by the down payment percentage to get the required down payment, then divides by monthly savings to estimate months needed to save.'
    case 'rent-vs-buy':
      return 'Compares total rent with the down payment plus loan payments and maintenance, minus the estimated resale value. It excludes transaction costs, taxes, rent increases, opportunity cost, and other costs not entered; positive means buying costs more in this simplified scenario.'
    case 'auto-loan-emi':
      return 'Subtracts the down payment from the on-road car price to get the loan principal, then applies the standard reducing-balance EMI formula. It excludes insurance, registration, processing fees, and other charges.'
    case 'net-worth':
      return 'Sums all assets (cash, investments, property, other) and subtracts all liabilities (home loan, other loans, credit card dues) to calculate net worth.'
    case 'bond-yield':
      return 'Solves for the annual yield that discounts each annual coupon and the maturity principal to the entered market price. It assumes coupons are paid yearly, are not reinvested, and the bond is held to maturity; current yield is shown separately.'
    case 'compound-interest':
      return 'Uses the compound interest formula A = P(1 + r/n)^(nt), where P is principal, r is annual rate, n is compounding frequency per year, and t is years.'
    case 'present-value':
      return 'Discounts a future sum back to today using PV = FV / (1 + r)^t, where FV is future value, r is the discount rate, and t is years.'
    case 'annuity-payout':
      return 'Uses the annuity payment formula PMT = PV × r / (1 - (1 + r)^-n), where PV is the corpus, r is the monthly rate, and n is total months.'
    case 'apr-calculator':
      return 'Solves for the annualized rate that discounts the scheduled loan payments to the amount disbursed after upfront fees.'
    default:
      return 'This estimate uses the inputs shown above and does not account for taxes, fees, or changes in market conditions.'
  }
}

function getWhyThisMatters(slug: string, formula?: CalculatorFormula) {
  if (formula) {
    switch (formula) {
      case 'loan':
      case 'loan-payoff':
      case 'loan-refinance':
      case 'loan-comparison':
      case 'loan-against-securities':
      case 'flat-vs-reducing':
        return 'Comparing payment size alone can hide a large difference in total borrowing cost. Review the payment, total interest, fees, and term together, and test a shorter or longer term before relying on one estimate.'
      case 'lease':
        return 'A low lease payment can come with upfront costs, mileage limits, and end-of-term charges. Compare the full contract and ownership alternatives rather than treating this estimate as a quote.'
      case 'rent-cost':
      case 'rental-yield':
        return 'Housing decisions involve recurring costs, vacancies, upkeep, and changing rents. A scenario estimate can help identify which assumptions matter most before making a long-term commitment.'
      case 'savings-growth':
      case 'compound-growth':
      case 'simple-interest':
      case 'interest-rate':
      case 'average-return':
      case 'irr':
      case 'roi':
      case 'payback':
      case 'future-value':
        return 'Small changes in time, contributions, and return assumptions can substantially change long-term estimates. Treat projected returns as scenarios, not promises, and compare them with fees, inflation, and risk.'
      case 'annuity':
      case 'retirement-account':
      case 'pension':
      case 'social-security':
      case 'rmd':
      case 'fire':
      case 'apy':
        return 'Retirement income depends on how long it must last, inflation, taxes, and market conditions. Use multiple assumptions and verify account, benefit, and withdrawal rules with current official information.'
      case 'tax-estimate':
      case 'take-home':
      case 'tds':
      case 'hra':
      case 'capital-gains':
        return 'Tax outcomes depend on jurisdiction, tax year, income type, deductions, and eligibility. This simplified estimate helps with planning questions but cannot replace current tax guidance.'
      case 'currency-conversion':
        return 'Exchange rates and provider fees can change the amount received. Enter a current rate and compare the final amount after fees before transferring money.'
      case 'sales-tax':
      case 'property-tax':
      case 'stamp-duty':
        return 'Taxes and transaction charges vary by place and can change. Enter the rate that applies to your transaction and confirm it with the relevant authority before budgeting.'
      case 'credit-card-payoff':
      case 'debt-consolidation':
      case 'debt-snowball':
        return 'A repayment plan makes interest costs and payoff time visible. Keep minimum payments current and compare fees and rates before changing or consolidating debt.'
      case 'college-cost':
        return 'Education costs can rise faster than general inflation. Planning with a future-cost estimate can reveal whether the savings timeline and monthly contribution fit your budget.'
      case 'depreciation':
      case 'margin':
      case 'discount':
      case 'budget':
      case 'commission':
        return 'A clear estimate helps you test pricing, cash flow, and operating assumptions. Check which costs are excluded and update the inputs when your real figures change.'
      case 'rd':
      case 'ssy':
      case 'scss':
      case 'post-office-mis':
        return 'Small-savings products have specific rates, limits, and account terms. Use the estimate for comparison, then confirm current rates and rules with the provider or official source.'
      case 'gratuity':
        return 'Employment benefits depend on plan terms, eligible pay, service history, and current rules. Confirm the estimate with your employer or plan administrator.'
      case 'zakat':
        return 'The amount depends on which assets are eligible, liabilities, nisab, and timing. Treat this as arithmetic support and confirm religious requirements with a trusted authority.'
      case 'stock-split':
      case 'stock-average':
        return 'Share counts and cost basis help you understand a position, but neither an average purchase price nor a split adjustment predicts future market value.'
    }
  }

  switch (slug) {
    case 'sip':
      return 'SIPs automate investing and remove timing risk. By investing a fixed amount regularly, you buy more units when prices are low and fewer when prices are high -this rupee-cost averaging smooths your entry price over market cycles. The real power appears over 10+ years when compounding accelerates: the later years contribute disproportionately to the final corpus. Starting a ₹5,000 SIP at 25 vs 35 can mean a difference of ₹1.5–2 crore at 60, assuming 12% returns.'
    case 'step-up-sip':
      return 'Most salaries grow 8–12% annually. A step-up SIP mirrors this by increasing your investment each year. A ₹5,000 SIP with 10% annual step-up for 20 years at 12% return builds ~₹1.1 crore vs ~₹50 lakh without step-up -more than double. This is the single highest-impact lever for salaried investors: it aligns investing with income growth without requiring lump-sum decisions.'
    case 'delay-cost':
      return 'Time is a major driver of long-term investing. This comparison holds the final date constant and lets both plans compound to that date, so the gap reflects both the skipped contributions and the growth they could have earned. Change the delay and return assumptions to see how sensitive the estimate is.'
    case 'target-amount':
      return 'Goal-based investing starts with the destination. Whether it is a house down payment (₹50L in 5 years), child education (₹1Cr in 15 years), or retirement (₹5Cr in 25 years), knowing the required monthly SIP turns a wish into a plan. If the required SIP exceeds your capacity, you can adjust the goal (extend timeline, reduce target), increase income, or accept higher risk -all informed choices rather than guesses.'
    case 'child-education':
      return 'Education inflation in India runs 10–12% annually -double the general inflation rate. A ₹10 lakh course today costs ₹31 lakh in 12 years at 10% inflation. Most parents underestimate this and start too late with too little. This calculator forces you to confront the future cost today, so you can start a right-sized SIP early when the monthly amount is manageable.'
    case 'retirement':
      return 'Retirement planning depends on expenses at retirement, the length of retirement, inflation, taxes, and how the portfolio is invested. This tool uses a simplified 25-times-annual-expenses corpus target and a constant return assumption; treat the result as a starting scenario, not a safe-withdrawal guarantee.'
    case 'swp':
      return 'Whether withdrawals are sustainable depends on the starting corpus, withdrawal amount, return, and timing. This calculator uses a constant monthly return, so it cannot model volatile returns or sequence-of-returns risk; taxes, fees, and inflation-adjusted withdrawals are also excluded.'
    case 'fixed-monthly-withdrawal':
      return 'This answers: "If I have ₹X today, how much can I safely withdraw monthly for Y years?" It is the reverse of the SIP calculator. Use it for retirement income planning, legacy planning, or evaluating annuity offers. The key insight: sustainable withdrawal rates are lower than most people assume -3–4% of corpus annually is a common safe range for 25–30 year horizons.'
    case 'lumpsum':
      return 'Lumpsum investing suits windfalls (bonus, inheritance, property sale) or market corrections. The risk: investing a large sum just before a downturn. The mitigation: stagger deployment over 6–12 months (STP -Systematic Transfer Plan) from a liquid fund to an equity fund. This calculator shows the best-case growth if you stay invested; the STP decision manages the entry-risk.'
    case 'inflation':
      return 'Inflation is the silent wealth destroyer. At 6% inflation, ₹1 crore today has the purchasing power of ₹55 lakh in 10 years and ₹31 lakh in 20 years. This is why "safe" fixed deposits at 7% post-tax (~4.9%) lose purchasing power. This calculator makes inflation tangible -use it to stress-test your goals: if education costs inflate at 10%, your ₹50 lakh target in 15 years is actually ₹2.1 crore.'
    case 'cagr':
      return 'CAGR (Compound Annual Growth Rate) is the only honest way to compare investments across different time periods. A fund that doubled in 3 years (26% CAGR) outperformed one that tripled in 10 years (11.6% CAGR). Use this to evaluate mutual fund performance, property returns, or business growth -but remember: past CAGR does not predict future CAGR.'
    case 'fixed-deposit':
      return 'FDs offer capital protection and predictable returns -essential for short-term goals (<3 years) and the debt portion of a portfolio. But post-tax returns (7% → ~4.9% at 30% slab) often trail inflation. Use FDs for: emergency fund, near-term goals, portfolio stability. Do not use for long-term wealth creation. This calculator helps you compare FD maturity against inflation-adjusted targets.'
    case 'ppf':
      return 'PPF is the gold standard for risk-free, tax-free long-term savings in India: EEE (exempt-exempt-exempt), sovereign guarantee, 15-year horizon extendable in 5-year blocks. At 7.1%, ₹1.5 lakh/year for 15 years builds ~₹41 lakh -all tax-free. It is the best 80C instrument for conservative investors. The lock-in enforces discipline; the tax-free compounding rewards it.'
    case 'nps':
      return 'NPS is the only investment offering an additional ₹50,000 deduction over the ₹1.5 lakh 80C limit (u/s 80CCD(1B)). At 30% tax bracket, that is ₹15,000 annual tax saved -effectively a 15% instant return on the first ₹50K. Combined with equity exposure (up to 75% till age 50), it is a powerful retirement vehicle. The catch: 40% annuity purchase at 60, and annuity income is taxable.'
    case 'epf':
      return 'EPF is the foundation of most salaried Indians\' retirement corpus: 12% of basic (matched by employer) earning ~8.25% tax-free. VPF (Voluntary PF) lets you contribute up to 100% of basic at the same rate -the highest guaranteed, tax-free return available. For a ₹50,000 basic, maxing VPF adds ₹60,000/year at 8.25% tax-free. Over 25 years, that alone builds ~₹4.7 crore. This calculator shows the power of maximizing VPF.'
    case 'home-loan-emi':
      return 'A home loan is likely your largest financial commitment. A ₹50 lakh loan at 8.5% for 20 years costs ~₹1.04 crore total -₹54 lakh in interest alone. Reducing tenure to 15 years raises EMI by ~₹8,000 but saves ~₹22 lakh in interest.'
    case 'mortgage-calculator':
      return 'A mortgage combines the property price, down payment, and loan terms into one monthly payment. The down payment directly reduces the loan principal and therefore the EMI and total interest -every ₹1 lakh extra down payment saves meaningful interest over 20 years.'
    case 'house-affordability':
      return 'Lenders cap your EMI at a fraction of your income. This calculator shows the maximum home price your income can support before you fall in love with a house you cannot afford. It prevents house-poor situations where the EMI leaves no room for savings or emergencies.'
    case 'debt-to-income':
      return 'Your DTI ratio is one of the first things lenders check. A DTI above 40–50% often means loan rejection or higher interest rates. Knowing your DTI before applying tells you whether to pay down debt first or expect a smaller loan.'
    case 'down-payment':
      return 'A larger down payment reduces the loan, lowers the EMI, cuts total interest, and may get you a better interest rate. This calculator shows exactly how much you need and how long to save, turning a vague goal into a monthly savings target.'
    case 'rent-vs-buy':
      return 'Renting offers flexibility; buying builds equity but adds EMI, maintenance, and transaction costs. The answer depends on how long you stay, price appreciation, and rent growth. This calculator quantifies the trade-off over your actual time horizon.'
    case 'auto-loan-emi':
      return 'Cars depreciate while loans accrue interest. A ₹10 lakh car loan at 9% for 5 years costs ~₹12.4 lakh total -₹2.4 lakh in interest on a falling asset. A bigger down payment or shorter tenure dramatically cuts the interest cost.'
    case 'net-worth':
      return 'Net worth is the single most important measure of financial health -it tells you where you stand regardless of income. Tracking it annually reveals whether your assets are growing faster than your debts.'
    case 'bond-yield':
      return 'Bond yields move inversely with prices. When market prices fall, yields rise. The current yield tells you the income return today; yield to maturity estimates total return if held to maturity, including price convergence to face value.'
    case 'compound-interest':
      return 'Compound interest is interest on interest. The compounding frequency matters -monthly compounding beats annual at the same nominal rate. Over long periods, compounding dominates the result, which is why starting early beats starting big.'
    case 'present-value':
      return 'A rupee tomorrow is worth less than a rupee today because of inflation and opportunity cost. Present value tells you what a future sum is worth now -essential for comparing lump-sum vs installment offers, insurance payouts, or future goals.'
    case 'annuity-payout':
      return 'An annuity converts a lump-sum corpus into a predictable income stream for a fixed period or life. The payout rate depends on the corpus, expected return, and payout period -this calculator helps you see if an annuity offer is fair.'
    case 'apr-calculator':
      return 'The nominal interest rate hides the true cost of borrowing. Processing fees and other charges effectively raise your rate. APR spreads those fees across the loan tenure to show the effective annual cost -use it to compare loan offers, not just interest rates.'
    default:
      return 'This calculator helps you quantify a specific financial decision. Understanding the numbers behind your choices -whether investing, borrowing, or planning -turns anxiety into action. Use the result as a starting point for deeper research or a conversation with a qualified advisor.'
  }
}

function getCommonMistakes(slug: string, formula?: CalculatorFormula) {
  if (formula) {
    switch (formula) {
      case 'loan':
      case 'loan-payoff':
      case 'loan-refinance':
      case 'loan-comparison':
      case 'loan-against-securities':
      case 'flat-vs-reducing':
        return 'Comparing only the monthly payment; overlooking fees, insurance, or rate changes; assuming a lender will approve the entered amount; and choosing a term without checking the total repayment.'
      case 'lease':
        return 'Ignoring upfront charges, mileage limits, maintenance, taxes, and end-of-lease conditions; treating a simplified payment as a binding quote.'
      case 'rent-cost':
      case 'rental-yield':
        return 'Assuming full occupancy; overlooking repairs, taxes, insurance, management, and vacancy; and treating a historical rent increase as guaranteed.'
      case 'savings-growth':
      case 'compound-growth':
      case 'simple-interest':
      case 'interest-rate':
      case 'average-return':
      case 'irr':
      case 'roi':
      case 'payback':
      case 'future-value':
        return 'Using an optimistic return as a certainty; forgetting taxes, fees, and inflation; mixing simple and compounded rates; or comparing periods and risks that are not alike.'
      case 'annuity':
      case 'retirement-account':
      case 'pension':
      case 'social-security':
      case 'rmd':
      case 'fire':
      case 'apy':
        return 'Treating estimates as guaranteed income; ignoring inflation, taxes, fees, longevity, or eligibility; and relying on a single return or withdrawal-rate assumption.'
      case 'tax-estimate':
      case 'take-home':
      case 'tds':
      case 'hra':
      case 'capital-gains':
        return 'Using a generic rate as if it were the applicable tax bracket; overlooking exemptions, thresholds, tax year, residency, and documentation requirements.'
      case 'currency-conversion':
        return 'Using a stale exchange rate or forgetting provider spreads and fixed fees. Rates shown here are user-entered and are not live quotes.'
      case 'sales-tax':
      case 'property-tax':
      case 'stamp-duty':
        return 'Applying a rate from the wrong jurisdiction or year; overlooking exemptions, local charges, or a different taxable valuation base.'
      case 'credit-card-payoff':
      case 'debt-consolidation':
      case 'debt-snowball':
        return 'Choosing a payment that does not cover interest; missing minimum payments; overlooking transfer or origination fees; and taking on new debt while repaying.'
      case 'college-cost':
        return 'Using general inflation instead of education-cost inflation; starting too late; or assuming investment returns will arrive smoothly each year.'
      case 'depreciation':
      case 'margin':
      case 'discount':
      case 'budget':
      case 'commission':
        return 'Leaving out variable or one-time costs; confusing margin with markup; and using a budget or rate that does not reflect actual transactions.'
      case 'rd':
      case 'ssy':
      case 'scss':
      case 'post-office-mis':
        return 'Assuming a rate is fixed for the full term; ignoring account limits, contribution dates, taxes, lock-ins, and early-closure rules.'
      case 'gratuity':
        return 'Assuming every component of salary is eligible; overlooking service requirements, statutory ceilings, and special-case rules.'
      case 'zakat':
        return 'Including or excluding assets without checking the applicable rules; overlooking liabilities or the relevant valuation date; and treating this estimate as a religious ruling.'
      case 'stock-split':
      case 'stock-average':
        return 'Confusing a split with a change in total value; omitting transaction costs; and using an average cost as a forecast or investment recommendation.'
    }
  }

  switch (slug) {
    case 'sip':
      return 'Stopping SIPs during market falls -this defeats rupee-cost averaging. Picking funds based on 1-year returns -chasing performance leads to buying high. Ignoring expense ratios -a 1% difference costs 15–20% of corpus over 20 years. Investing in too many funds -8–10 funds usually means duplication, not diversification. Not reviewing annually -fund strategy drift or life changes may require rebalancing.'
    case 'step-up-sip':
      return 'Setting an unrealistic step-up % (e.g., 20%) that you cannot sustain -a missed step-up breaks the plan. Not linking step-up to actual salary hikes -commit to a percentage of increment (e.g., 50% of hike). Forgetting to increase SIP when you get a bonus -treat bonuses as step-up accelerators. Stopping the step-up after a few years -consistency compounds.'
    case 'delay-cost':
      return 'Waiting for the "right time" to start -the calculator shows there is no right time, only lost time. Investing a lump sum later instead of SIP now -lump sums carry timing risk; SIPs do not. Thinking "I will invest more later to catch up" -later investments have less time to compound; you cannot buy back time.'
    case 'target-amount':
      return 'Using an optimistic return assumption (15%+) -if markets deliver 10%, you fall short. Not accounting for inflation in the target -₹1 crore in 15 years buys what ₹35 lakh buys today at 7% inflation. Setting a monthly SIP that strains cash flow -unsustainable SIPs get stopped. Not building in a buffer for life events (job loss, health, family).'
    case 'child-education':
      return 'Using general inflation (6%) instead of education inflation (10–12%) -this underestimates the target by 2–3×. Starting when the child is 10+ -the monthly SIP becomes unaffordable. Ignoring the full cost (tuition + hostel + travel + laptop + coaching) -budget ₹30–50 lakh for a good UG program today. Not having a backup plan (education loan, scholarships) if corpus falls short.'
    case 'retirement':
      return 'Underestimating lifespan -plan for 90–95, not 75. Ignoring medical inflation (10–12%) -health costs can become the largest expense. Assuming expenses drop 70–80% in retirement -travel, healthcare, grandchildren often increase them. Counting only EPF/PPF -these alone rarely suffice for urban lifestyles. Not accounting for tax on withdrawals (NPS annuity, debt funds).'
    case 'swp':
      return 'Setting withdrawal rate too high (>6%) -corpus depletes in 12–15 years. Not adjusting withdrawals for inflation -fixed ₹50,000 becomes ₹27,000 purchasing power in 10 years at 6% inflation. Withdrawing from equity funds in a bear market -sequence of returns risk devastates corpus. Better: keep 2–3 years of withdrawals in liquid/debt funds, refill annually.'
    case 'fixed-monthly-withdrawal':
      return 'Assuming the withdrawal amount is guaranteed -it depends on returns. Not inflation-indexing the withdrawal -purchasing power erodes. Withdrawing from a single asset class -diversification across equity, debt, gold, and cash buckets extends corpus life. Ignoring taxes -SWP from equity funds (LTCG 12.5% >₹1.25L) is more tax-efficient than interest income (slab rate).'
    case 'lumpsum':
      return 'Investing the entire amount at a market peak -use STP (Systematic Transfer Plan) over 6–12 months from a liquid fund. Expecting linear returns -equity returns are lumpy; 0% for 3 years then 40% in 1 year is normal. Not having a goal tag -"investing for long term" without a purpose leads to panic selling. Ignoring exit loads and tax on redemption if money is needed early.'
    case 'inflation':
      return 'Using RBI\'s headline CPI (4–6%) for personal planning -your personal inflation (rent, school fees, healthcare, lifestyle) is often 8–10%. Assuming salaries keep pace with inflation -real wage growth in India has been near zero for years. Not inflation-adjusting all long-term goals -a ₹2 crore retirement corpus at 6% inflation is only ₹1.1 crore in today\'s money after 10 years.'
    case 'cagr':
      return 'Comparing CAGR across different periods -a 5-year CAGR cannot be compared to a 10-year CAGR directly. Using CAGR for SIPs -XIRR is the correct metric for irregular cash flows. Ignoring volatility -two funds with 12% CAGR can have very different risk profiles (max drawdown, Sharpe ratio). Assuming past CAGR predicts future returns -mean reversion is powerful.'
    case 'fixed-deposit':
      return 'Locking large sums in long-term FDs -you lose liquidity and miss rate hikes. Ladder FDs (1yr, 2yr, 3yr...) instead. Ignoring post-tax returns -7% FD = 4.9% post-tax (30% slab) = negative real return at 6% inflation. Not using the ₹50,000 senior citizen exemption (Section 80TTB) for parents\' FDs. Auto-renewal at lower rates -always review at maturity.'
    case 'ppf':
      return 'Not contributing the full ₹1.5L/year -you lose tax-free compounding space forever (cannot carry forward). Depositing after the 5th of the month -interest is calculated on the lowest balance between 5th and month-end; deposit by the 4th. Closing after 15 years instead of extending -extensions in 5-year blocks continue tax-free compounding. Not nominating -nominee claims are simpler than legal heir certificates.'
    case 'nps':
      return 'Choosing "Auto Choice" without understanding the glide path -equity drops to 10% by age 55; you may want more growth. Not using the ₹50K 80CCD(1B) deduction -it is the highest marginal tax-saving investment. Ignoring annuity taxation -40% corpus must buy an annuity; annuity income is fully taxable at slab rate. Not nominating in both Tier I and Tier II -separate nominations needed.'
    case 'epf':
      return 'Not transferring EPF when changing jobs -multiple accounts complicate tracking and claims. Withdrawing EPF before 5 years -becomes taxable (both contribution and interest). Not checking annual interest credit -employers sometimes delay deposits; interest is lost for those months. Opting out of EPF (if salary >₹15K) -you lose the employer match (12% of basic = 100% instant return). Not nominating -delays claims for family.'
    case 'home-loan-emi':
      return 'Focusing only on EMI fit, not total interest -a 30-year loan costs 2× the principal in interest. Not negotiating the spread -banks often reduce spread by 0.05–0.15% for good credit profiles. Ignoring prepayment charges on fixed-rate loans -floating rate loans have zero prepayment charges (RBI mandate). Not buying term insurance to cover the loan -family loses the home if you are not there. Not modeling rate hikes -a 1% increase on ₹50L adds ~₹3,000/EMI.'
    case 'mortgage-calculator':
      return 'Using the property price instead of loan principal -the EMI applies to price minus down payment, not the full price. Ignoring stamp duty and registration (5–10% of price) -these are upfront, not financed. Not comparing floating vs fixed rates -floating rates can reset upward mid-tenure. Forgetting that a lower down payment may trigger PMI or higher interest.'
    case 'house-affordability':
      return 'Using gross income instead of take-home income -you cannot spend tax and PF deductions on EMI. Not budgeting for maintenance, property tax, insurance, and society charges -these add 1–2% of home value yearly. Assuming income will rise -plan on current income, not hoped-for hikes. Maxing out affordability leaves no buffer for job loss or emergencies.'
    case 'debt-to-income':
      return 'Forgetting to include all debt -credit cards, personal loans, BNPL, and existing EMIs all count. Using net income instead of gross -lenders use gross. Not accounting for the new loan EMI you are applying for -include it in monthly debt. Thinking a high DTI is fine because you pay on time -lenders still cap DTI strictly.'
    case 'down-payment':
      return 'Underestimating the down payment -20% is typical, but some lenders need more for self-employed or lower credit scores. Forgetting closing costs -stamp duty, registration, legal, and brokerage can add 5–8% beyond the down payment. Not keeping an emergency fund separate -do not drain all savings into the down payment.'
    case 'rent-vs-buy':
      return 'Ignoring transaction costs -buying and selling costs 4–7% each way, which erodes buying advantage in short horizons. Assuming 6–8% appreciation every year -prices can be flat or fall for years. Comparing only EMI vs rent -buying adds maintenance, property tax, insurance, and opportunity cost of the down payment. Not factoring how long you stay -buying wins only over 7–10+ years typically.'
    case 'auto-loan-emi':
      return 'Financing the on-road price including insurance and registration -these should be paid upfront, not borrowed at 9%. Extending tenure to lower EMI -a 7-year loan costs far more interest than 5 years. Not comparing dealer financing with bank or credit union rates -dealer rates are often higher. Rolling negative equity from an old car into a new loan -this compounds debt quickly.'
    case 'net-worth':
      return 'Overvaluing property -use realistic market value, not purchase price or aspiration. Forgetting liabilities -credit cards and personal loans count fully. Not updating annually -net worth is only useful if tracked consistently. Including lifestyle assets (cars, electronics) at full value -they depreciate fast.'
    case 'bond-yield':
      return 'Confusing current yield with yield to maturity -current yield ignores capital gain/loss at maturity. Not accounting for credit risk -a high yield on a corporate bond may mean default risk. Ignoring interest rate risk -if you sell before maturity, rising rates lower the bond price. Not checking coupon frequency -some bonds pay semi-annually, changing effective yield.'
    case 'compound-interest':
      return 'Assuming the nominal rate equals the effective rate -monthly compounding at 8% is 8.3% effective, not 8%. Ignoring inflation -an 8% nominal return at 6% inflation is only 2% real. Not accounting for taxes on interest -FD interest is taxed at slab rate, reducing effective return. Using inconsistent compounding frequencies when comparing products.'
    case 'present-value':
      return 'Using the wrong discount rate -this should be your opportunity cost or required return, not inflation. Ignoring risk -a risky future sum should be discounted at a higher rate than a safe one. Not comparing present values of alternatives -PV only makes sense when comparing options. Forgetting that PV is sensitive to small rate changes over long periods.'
    case 'annuity-payout':
      return 'Not realizing annuity income is taxable -unlike PPF/EPF, annuity payouts are taxed at slab rate. Assuming the payout is guaranteed for life -most annuities have a fixed period or joint-life option. Ignoring inflation -a fixed ₹50,000 payout loses half its purchasing power in 12 years at 6% inflation. Not comparing with SWP from mutual funds, which may be more tax-efficient.'
    case 'apr-calculator':
      return 'Comparing APR across different tenures -a 3-year loan at 14% APR and a 5-year loan at 12% APR are not directly comparable; total cost differs. Ignoring that APR assumes you keep the loan to full tenure -prepaying changes the effective cost. Not including all fees -processing, documentation, insurance, and prepayment charges all affect true cost. Using APR alone -also compare total repayment and EMI affordability.'
    default:
      return 'Using the calculator once and forgetting it -financial planning is iterative; revisit when income, expenses, goals, or market conditions change. Treating the output as a guarantee -it is an estimate based on assumptions. Not consulting a qualified advisor for large, irreversible decisions (home purchase, retirement corpus withdrawal, large lump-sum deployment).'
  }
}

function getStepByStep(slug: string, fields: CalculatorDefinition['fields'] = []) {
  switch (slug) {
    case 'sip':
      return [
        'Enter the monthly amount you can commit to -start with what you can sustain, not what you wish you could save.',
        'Set the expected annual return. Use 10–12% for diversified equity funds and lower figures for debt or hybrid funds.',
        'Choose the investment period in years, then check how the estimate changes as you extend it.',
        'Read the result: the estimated value, the total invested, and the growth between them.',
        'Adjust one input at a time to see how a higher monthly amount or a longer period changes the outcome.',
      ]
    case 'step-up-sip':
      return [
        'Enter the monthly SIP you can start with today.',
        'Set the annual step-up to match your expected salary growth -8–10% is typical for salaried employees.',
        'Enter the expected annual return and the total investment period.',
        'Compare the result with a flat SIP of the same starting amount to see exactly what the step-up adds.',
        'Revisit the step-up percentage whenever your income changes so the plan stays realistic.',
      ]
    case 'delay-cost':
      return [
        'Enter the monthly SIP you are considering.',
        'Set the expected annual return and the total investment period.',
        'Enter how many years you would delay starting.',
        'Read the potential cost of delay -the gap between starting today and starting later.',
        'Change the delay to 1, 3, and 5 years to see how each year of waiting compounds.',
      ]
    case 'target-amount':
      return [
        'Enter the target amount you need and when you need it.',
        'Set a realistic expected annual return for the fund category you plan to use.',
        'Read the required monthly SIP.',
        'If the SIP is too high, extend the timeline, reduce the target, or revisit the return assumption -in that order.',
        'Re-check the calculation every year and after every income change.',
      ]
    case 'child-education':
      return [
        'Enter the education cost today, including tuition, hostel, books, and travel.',
        'Set education inflation -10% is a prudent planning figure in India.',
        'Enter the years until the education begins and the expected annual return.',
        'Read the future cost and the required monthly SIP side by side.',
        'Review the plan every two years, since courses, costs, and goals change.',
      ]
    case 'retirement':
      return [
        'Enter your current monthly expense -what you spend now, not what you earn.',
        'Set the expected inflation and the years until you plan to retire.',
        'Set the expected annual return on your investments.',
        'Read the estimated retirement corpus and the required monthly SIP.',
        'Stress-test the plan with higher inflation or lower returns to see the worst case.',
      ]
    case 'swp':
      return [
        'Enter the corpus you have accumulated at the start of withdrawals.',
        'Set the monthly withdrawal you need.',
        'Enter the expected annual return and the withdrawal period.',
        'Check whether the corpus is exhausted before the end of the selected period.',
        'Lower the withdrawal or shorten the period until the corpus survives the full horizon.',
      ]
    case 'fixed-monthly-withdrawal':
      return [
        'Enter the lump-sum corpus you have today.',
        'Set the expected annual return for the portfolio.',
        'Choose the withdrawal period in years.',
        'Read the estimated sustainable monthly withdrawal.',
        'Compare it with your actual monthly need -the gap is your planning shortfall.',
      ]
    case 'sip-emi':
      return [
        'Enter the monthly amount you are deciding between investing and paying as an EMI.',
        'Set the expected annual return and the investment period.',
        'Compare the estimated SIP value with the total you would pay as EMIs over the same months.',
        'If the EMI funds an asset like a home, weigh its appreciation separately before deciding.',
        'Use the gap to choose between prepaying the loan or investing the surplus.',
      ]
    case 'lumpsum':
      return [
        'Enter the one-time amount you can invest.',
        'Set a realistic expected annual return for the asset class.',
        'Choose the investment period in years.',
        'Read the estimated value and the estimated gain.',
        'If markets are at historic highs, consider staggering the entry over 6–12 months through an STP from a liquid fund.',
      ]
    case 'inflation':
      return [
        'Enter the amount you are planning for, in current prices.',
        'Set the inflation rate that applies to your goal -6–7% general, 10–12% for education and healthcare.',
        'Choose the time period in years.',
        'Read the future cost equivalent -what that amount will cost later.',
        'Feed the inflated target into your goal-based calculators so your SIP matches future prices.',
      ]
    case 'cagr':
      return [
        'Enter the initial value of the investment.',
        'Enter the final value.',
        'Enter the holding period in years.',
        'Read the annualized growth rate -the only fair way to compare different investments.',
        'Compare the CAGR against your target return, but remember past CAGR does not predict future returns.',
      ]
    case 'fixed-deposit':
      return [
        'Enter the deposit amount.',
        'Enter the annual interest rate the bank offers.',
        'Choose the tenure in years.',
        'Read the maturity value and estimated interest, computed with quarterly compounding.',
        'Compare the post-tax return with inflation before locking money in.',
      ]
    case 'ppf':
      return [
        'Enter your annual PPF contribution, up to the ₹1.5 lakh limit.',
        'Enter the current PPF interest rate, which the government revises quarterly.',
        'Choose the investment period -the minimum is 15 years.',
        'Read the maturity estimate and your total contributions.',
        'Plan to extend the account in 5-year blocks after year 15 to keep compounding tax-free.',
      ]
    case 'nps':
      return [
        'Enter your monthly NPS contribution.',
        'Set the expected annual return -10–12% for equity-heavy allocation, 7–8% for conservative portfolios.',
        'Choose the period until age 60.',
        'Read the estimated corpus, remembering 40% must buy an annuity at exit.',
        'Claim the additional ₹50,000 deduction under Section 80CCD(1B) when you file taxes.',
      ]
    case 'epf':
      return [
        'Enter your monthly employee contribution -12% of basic salary is standard.',
        'Enter the matching employer contribution.',
        'Enter the current EPF interest rate, declared annually.',
        'Choose the years until retirement.',
        'Check whether VPF could raise your tax-free corpus at the same guaranteed rate.',
      ]
    case 'home-loan-emi':
      return [
        'Enter the loan amount you need.',
        'Enter the annual interest rate your lender offers.',
        'Choose the tenure -prefer the shortest you can comfortably afford.',
        'Read the EMI and total interest, and compare total repayment with the principal.',
        'Model a prepayment by reducing the tenure, not just the EMI, to save the most interest.',
      ]
    case 'mortgage-calculator':
      return [
        'Enter the property price you are considering.',
        'Enter the down payment you can afford upfront.',
        'Enter the annual interest rate and choose the loan tenure.',
        'Read the monthly mortgage payment and total interest.',
        'Try a larger down payment or shorter tenure to see how much interest you save.',
      ]
    case 'house-affordability':
      return [
        'Enter your monthly take-home income.',
        'Enter monthly expenses excluding rent (you will not pay rent after buying).',
        'Enter the down payment you have available.',
        'Enter the expected home loan rate and tenure.',
        'Read the maximum affordable home price -stay below this, not at it.',
      ]
    case 'debt-to-income':
      return [
        'Enter your monthly gross income before tax and deductions.',
        'Enter all monthly debt payments -EMIs, credit card minimums, personal loans.',
        'Read your DTI percentage.',
        'If DTI is above 40%, pay down smaller debts first before applying for a new loan.',
        'Re-check after any income change or debt payoff.',
      ]
    case 'down-payment':
      return [
        'Enter the house price you are targeting.',
        'Enter the down payment percentage (typically 10–20%).',
        'Enter how much you can save each month.',
        'Read the required down payment and months needed to save.',
        'If the timeline is too long, consider a lower-priced home or a higher monthly savings rate.',
      ]
    case 'rent-vs-buy':
      return [
        'Enter the monthly rent you currently pay or would pay.',
        'Enter the home price and down payment you can afford.',
        'Enter the home loan rate and comparison period.',
        'Set expected home price appreciation and annual maintenance.',
        'Read the net difference -negative means buying is cheaper over the period.',
      ]
    case 'auto-loan-emi':
      return [
        'Enter the on-road car price.',
        'Enter the down payment you will pay upfront.',
        'Enter the annual interest rate and choose the loan tenure.',
        'Read the monthly EMI and total interest.',
        'Prefer a tenure of 3–5 years; longer tenures cost significantly more in interest.',
      ]
    case 'net-worth':
      return [
        'Enter cash, savings, and bank balances.',
        'Enter investment values -mutual funds, stocks, PPF, EPF, NPS.',
        'Enter the current market value of any property.',
        'Enter other assets (gold, jewelry, vehicle at resale value).',
        'Enter liabilities -home loan, car loan, personal loan, credit card dues.',
        'Read your net worth: assets minus liabilities.',
      ]
    case 'bond-yield':
      return [
        'Enter the face value of the bond (typically ₹1,000).',
        'Enter the annual coupon rate the bond pays.',
        'Enter the current market price (may be above or below face value).',
        'Enter years remaining until maturity.',
        'Read the estimated yield to maturity; current yield is shown separately in the breakdown.',
      ]
    case 'compound-interest':
      return [
        'Enter the principal amount you are investing.',
        'Enter the annual interest rate.',
        'Choose the compounding frequency -monthly (12) is typical for most products.',
        'Enter the investment period in years.',
        'Read the maturity value and total interest earned.',
      ]
    case 'present-value':
      return [
        'Enter the future sum you expect to receive.',
        'Enter the discount rate -your opportunity cost or required return.',
        'Enter the number of years until you receive it.',
        'Read the present value -what that future sum is worth today.',
        'Compare present values when choosing between receiving money now vs later.',
      ]
    case 'annuity-payout':
      return [
        'Enter the corpus you have available to annuitize.',
        'Enter the expected annual return on the corpus during payout.',
        'Enter the payout period in years.',
        'Read the estimated monthly payout.',
        'Compare with annuity quotes from insurers -check if their rate is competitive.',
      ]
    case 'apr-calculator':
      return [
        'Enter the loan amount you need.',
        'Enter the nominal interest rate quoted by the lender.',
        'Enter all processing fees and upfront charges.',
        'Enter the loan tenure in years.',
        'Read the effective APR -use it to compare loan offers across lenders.',
      ]
    default:
      return [
        `Enter ${fields.slice(0, 3).map(({ label }) => label.toLowerCase()).join(', ') || 'the values shown in the input panel'}.`,
        'Use rates and time periods that match your scenario; check the assumptions described below.',
        'Read the estimate and its breakdown, then change one input at a time to compare scenarios.',
        'Compare two or three scenarios before deciding.',
        'Verify provider, product, or official rules before acting on the estimate.',
      ]
  }
}

function getCalculatorFaqs(calculator: CalculatorDefinition): Array<{ question: string; answer: string }> {
  const bySlug: Record<string, Array<{ question: string; answer: string }>> = {
    sip: [
      {
        question: 'How does monthly SIP compounding differ from a lump sum deposit?',
        answer: 'Each monthly SIP installment compounds only for the remaining months up to maturity. Earlier installments earn returns longer than later ones, while rupee-cost averaging spreads your purchase price across market ups and downs.',
      },
      {
        question: 'What return rate is realistic to enter for Indian mutual funds?',
        answer: 'Historical 10-year Nifty 50 or flexi-cap equity SIP returns have typically ranged between 10% and 14% annually before tax, while debt funds usually earn 6% to 8%. Using a conservative 10%–12% estimate keeps your goal planning safer.',
      },
      {
        question: 'Are mutual fund SIP gains taxed on withdrawal?',
        answer: 'Yes. Equity mutual funds held over 12 months qualify for Long-Term Capital Gains (LTCG) above the annual exemption limit, while short-term redemptions and debt funds are taxed according to current Income Tax Act rules.',
      },
    ],
    'step-up-sip': [
      {
        question: 'Why does a 10% annual step-up change final corpus so dramatically?',
        answer: 'Because income generally grows each year, raising your SIP by 8%–10% annually channels salary hikes into compounding without squeezing your Year-1 monthly budget.',
      },
      {
        question: 'Can I pause or change my step-up percentage later?',
        answer: 'Most Indian mutual fund platforms and AMCs allow you to modify, pause, or top up an existing SIP mandate whenever your cash flow or expenses change.',
      },
      {
        question: 'Do step-up SIP estimates include exit loads or LTCG tax?',
        answer: 'No. This projection models pre-tax compound growth assuming annual step-ups at the end of each 12-month cycle.',
      },
    ],
    'fixed-deposit': [
      {
        question: 'How is FD interest compounded in Indian banks?',
        answer: 'Most cumulative Indian bank fixed deposits compound interest quarterly and pay principal plus accrued interest at maturity, while non-cumulative FDs pay monthly or quarterly.',
      },
      {
        question: 'Is FD interest taxable every year or only at maturity?',
        answer: 'Under Indian income tax rules, FD interest is taxable in the financial year it accrues at your slab rate, even for cumulative FDs where no cash is withdrawn until maturity.',
      },
      {
        question: 'How much of my bank FD is insured by DICGC?',
        answer: 'DICGC insures up to ₹5 lakh per depositor per insured commercial or small finance bank (covering both principal and accrued interest combined). Corporate or NBFC FDs do not carry DICGC cover.',
      },
    ],
    ppf: [
      {
        question: 'When should I deposit into PPF to maximize interest?',
        answer: 'PPF interest is calculated monthly on the lowest balance between the 5th and the last day of each month, so depositing before the 5th of April each financial year maximizes annual compounding.',
      },
      {
        question: 'What is the maximum annual deposit and lock-in period for PPF?',
        answer: 'You can deposit between ₹500 and ₹1,50,000 per financial year, with a 15-year maturity period (extendable in 5-year blocks).',
      },
      {
        question: 'Is PPF interest tax-free in India?',
        answer: 'PPF enjoys Exempt-Exempt-Exempt (EEE) status in India, meaning maturity proceeds and interest earned are exempt from income tax under current rules.',
      },
    ],
    epf: [
      {
        question: 'How is the employer share split between EPF and EPS?',
        answer: 'While an employee contributes 12% of basic pay + DA to EPF, part of the employer contribution (up to statutory wage ceilings) goes toward EPS pension and the balance builds your interest-bearing EPF corpus.',
      },
      {
        question: 'Is EPF interest taxable if annual contributions exceed ₹2.5 lakh?',
        answer: 'Interest earned on employee EPF contributions above ₹2.5 lakh per financial year (when an employer also contributes) is taxable under current Indian tax rules.',
      },
      {
        question: 'Should I withdraw EPF when changing jobs?',
        answer: 'Transferring your UAN/EPF balance instead of withdrawing before 5 years of continuous service preserves tax-free compounding and avoids TDS.',
      },
    ],
    'home-loan-emi': [
      {
        question: 'How can making one extra EMI a year cut home loan tenure?',
        answer: 'Prepayments go directly toward reducing principal, shrinking all future interest calculated on that balance and potentially cutting years off a 20-year tenure.',
      },
      {
        question: 'Should I pick a shorter tenure or lower EMI when starting?',
        answer: 'Keeping your home loan EMI comfortably under 35%–40% of net monthly income protects household cash flow, and you can pre-pay voluntarily whenever bonuses arrive.',
      },
      {
        question: 'Does this EMI calculation include processing fees or insurance?',
        answer: 'No. This figure shows principal and interest EMI only. Confirm stamp duty, legal valuation fees, and processing charges with your lender.',
      },
    ],
    retirement: [
      {
        question: 'Why must retirement planning account for inflation?',
        answer: 'Even 6% annual inflation halves purchasing power roughly every 12 years, so ₹50,000 of monthly expenses today requires far more monthly income 20 years later.',
      },
      {
        question: 'How should asset allocation shift closer to retirement?',
        answer: 'Investors commonly build growth via equity mutual funds early on and gradually shift 3–5 years of living expenses into safer debt, FDs, or liquid funds before retiring.',
      },
      {
        question: 'Are post-retirement pension payouts taxed?',
        answer: 'Annuity income, FD interest, and taxable SWP capital gains are subject to prevailing income tax slabs and rules.',
      },
    ],
  }

  if (bySlug[calculator.slug]) return bySlug[calculator.slug]

  const isIndia = calculator.region !== 'United States'
  return [
    {
      question: `How reliable are estimates from this ${calculator.title.toLowerCase()}?`,
      answer: `The ${calculator.title.toLowerCase()} applies standard ${isIndia ? 'Indian rupee (₹)' : 'financial'} math directly to the numbers and assumptions you enter. Actual returns, taxes, bank charges, or product rules can shift your final outcome.`,
    },
    {
      question: 'Should taxes, inflation, or fees be factored in separately?',
      answer: `Yes. Unless a specific field asks for fees or tax rates, results are pre-tax estimates so you can compare scenarios cleanly before adjusting for ${isIndia ? 'income tax slabs, LTCG/STCG, or processing fees' : 'local taxes and fees'}.`,
    },
    {
      question: 'What is the best way to test different scenarios here?',
      answer: 'Adjust one slider at a time—such as lowering expected return by 2% or extending tenure by 5 years—to stress-test your plan against conservative market or rate changes.',
    },
  ]
}

function getRelatedCalculatorGuides(slug: string): Array<{ title: string; href: string }> {
  const map: Record<string, Array<{ title: string; href: string }>> = {
    sip: [
      { title: 'Best Mutual Fund 5-4-3-2-1 Rule for Beginners', href: '/best-mutual-fund-5-4-3-2-1-rule' },
      { title: 'How to Build a ₹1 Crore Plan From a Real Salary', href: '/earn-1-crore-real-story-plan' },
    ],
    'step-up-sip': [
      { title: 'Save Money on a Tight Budget Starting With ₹100', href: '/save-money-on-a-tight-budget-start-with-100' },
      { title: 'Best Mutual Fund 5-4-3-2-1 Rule for Beginners', href: '/best-mutual-fund-5-4-3-2-1-rule' },
    ],
    'delay-cost': [
      { title: '7 Proven Laws to Build Lasting Wealth', href: '/build-wealth-7-proven-money-laws' },
      { title: 'How to Build a ₹1 Crore Plan From a Real Salary', href: '/earn-1-crore-real-story-plan' },
    ],
    'fixed-deposit': [
      { title: 'Tax on FD Interest in India (FY 2026-27 Rules)', href: '/tax-on-fd-interest-india-rules-2026' },
      { title: 'Emergency Fund: How Much Cash Buffer You Need', href: '/emergency-fund-how-much-do-you-need' },
    ],
    epf: [
      { title: 'New EPF Withdrawal & Compliance Rules (2026)', href: '/new-epf-rules-2026' },
      { title: 'How to File ITR Online in India Step-by-Step', href: '/how-to-file-itr-online-india' },
    ],
    'home-loan-emi': [
      { title: 'Home Loan Interest: 7 Practical Ways to Save Lakhs', href: '/home-loan-interest-reduction' },
      { title: 'Never Be a Surety for Someone Else’s Loan', href: '/never-be-a-surety-for-someone-elses-loan' },
    ],
    'rent-vs-buy': [
      { title: 'Land vs Mutual Funds: Which Builds Better Wealth?', href: '/land-vs-mutual-funds' },
      { title: 'Home Loan Interest: 7 Practical Ways to Save Lakhs', href: '/home-loan-interest-reduction' },
    ],
    swp: [
      { title: 'Passive Income in India Through Investments', href: '/passive-income-in-india-through-investments' },
      { title: 'Tax on FD Interest in India (FY 2026-27 Rules)', href: '/tax-on-fd-interest-india-rules-2026' },
    ],
  }

  return (
    map[slug] ?? [
      { title: 'Practical Personal Finance Tips for Indian Households', href: '/personal-finance-tips' },
      { title: 'Emergency Fund: How Much Cash Buffer You Actually Need', href: '/emergency-fund-how-much-do-you-need' },
    ]
  )
}

function getRealLifeExample(
  calculator: CalculatorDefinition,
  result: { primary: number; label: string },
  values: Record<string, number>,
) {
  const sampleInputs = calculator.fields.slice(0, 3).map((field) => {
    const displayedValue = field.suffix === '₹' || field.suffix === '$'
      ? formatCurrency(values[field.key] ?? field.defaultValue, calculator.currency)
      : `${values[field.key] ?? field.defaultValue}${field.suffix ? ` ${field.suffix}` : ''}`
    return `${field.label.toLowerCase()}: ${displayedValue}`
  })
  return `With ${sampleInputs.join(', ')}, the ${calculator.title.toLowerCase()} currently estimates ${formatResult(result.primary, calculator.currency, calculator.resultFormat, calculator.resultUnit)} for ${result.label.toLowerCase()}. Change one assumption at a time to compare scenarios.`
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
  const popularCalculators = calculators.filter(
    ({ slug }) => ['sip', 'retirement', 'home-loan-emi'].includes(slug) && slug !== calculator.slug,
  )

  return (
    <div className="mx-auto max-w-6xl px-4 py-5 sm:px-6 sm:py-9">
      <nav className="mb-6 text-xs text-[var(--muted)]" aria-label="Breadcrumb">
        <Link href="/" className="hover:text-[var(--brand-red)]">Home</Link>
        <span className="px-2">/</span>
        <Link href="/financial-calculators" className="hover:text-[var(--brand-red)]">Financial Calculators</Link>
        <span className="px-2">/</span>
        <span>{calculator.title}</span>
      </nav>
      <section className="mb-6 overflow-hidden rounded-3xl border border-[var(--line)] bg-gradient-to-br from-[#fff8f6] via-[var(--surface)] to-[#fff1ed] p-5 sm:p-8 lg:p-10">
        <div className="flex flex-col gap-6 sm:flex-row sm:items-start sm:justify-between">
          <div className="max-w-3xl">
            <h1 className="font-heading text-3xl font-bold leading-tight text-[var(--ink)] sm:text-5xl">{calculator.title}</h1>
            <p className="mt-4 max-w-2xl text-base leading-relaxed text-[var(--muted)]">{calculator.description}</p>
            <div className="mt-5 flex flex-wrap gap-2 text-xs font-semibold text-[var(--muted)]">
              <span className="rounded-full border border-[var(--line)] bg-[var(--surface)] px-3.5 py-2">Adjust inputs instantly</span>
              <span className="rounded-full border border-[var(--line)] bg-[var(--surface)] px-3.5 py-2">
                {calculator.region === 'United States' ? 'U.S. scenario estimate' : 'India-focused estimate'}
              </span>
              <span className="rounded-full border border-[var(--line)] bg-[var(--surface)] px-3.5 py-2">No sign-up required</span>
            </div>
          </div>
          <div className="hidden h-16 w-16 shrink-0 items-center justify-center rounded-2xl border border-[var(--brand-red)]/15 bg-[var(--surface)] text-[var(--brand-red)] sm:flex">
            <IconComponent size={30} aria-hidden="true" />
          </div>
        </div>
      </section>

      <aside aria-hidden="true" className="sticky top-12 md:top-16 z-20 mb-4 flex items-center justify-between gap-3 rounded-xl border border-[var(--brand-red)]/25 bg-[var(--surface)] px-4 py-3 shadow-sm lg:hidden">
        <div className="min-w-0">
          <p className="truncate text-xs font-semibold text-[var(--muted)]">{hasInvalidDraft ? 'Check your inputs' : result.label}</p>
          <p className="text-xs font-bold uppercase tracking-wide text-[var(--brand-red)]">Your estimate</p>
        </div>
        <p className="max-w-[55%] shrink-0 overflow-hidden text-ellipsis whitespace-nowrap text-right text-base font-extrabold tabular-nums text-[var(--ink)] sm:text-lg">
          {hasInvalidDraft ? '—' : formatResult(result.primary, calculator.currency, calculator.resultFormat, calculator.resultUnit)}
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
          <div className="bg-gradient-to-br from-[var(--brand-red)] to-[var(--brand-red-dark)] p-6 text-white sm:p-7">
            <p className="text-xs font-bold uppercase tracking-[0.12em] text-white/85">Your estimate</p>
            <p className="mt-3 text-sm font-semibold text-white/90">{hasInvalidDraft ? 'Check your inputs' : result.label}</p>
            <p aria-live="polite" aria-atomic="true" className="mt-1 min-h-[2.2em] break-words text-3xl font-extrabold leading-tight tracking-tight tabular-nums line-clamp-2 sm:text-4xl">
              {hasInvalidDraft ? '—' : formatResult(result.primary, calculator.currency, calculator.resultFormat, calculator.resultUnit)}
            </p>
          </div>
          <div className="p-6 sm:p-7">
            <p className="text-xs font-bold uppercase tracking-[0.1em] text-[var(--muted)]">Breakdown</p>
            <p className="mt-2 text-sm leading-relaxed tabular-nums text-[var(--ink)] lg:min-h-[6rem]">
              {hasInvalidDraft ? 'Correct the highlighted values to update this estimate.' : result.secondary}
            </p>
            <div className="mt-5 flex items-start gap-2 border-t border-[var(--line)] pt-4 text-xs leading-relaxed text-[var(--muted)]">
              <FiInfo className="mt-0.5 shrink-0 text-[var(--brand-red)]" size={16} aria-hidden="true" />
              <span>Educational estimate only. Returns are not assured or guaranteed; check the assumptions before making a financial decision.</span>
            </div>
          </div>
        </aside>
      </section>

      <section className="mt-5 rounded-2xl border border-[var(--line)] bg-[var(--surface)] p-5 sm:p-7">
        <h2 className="text-xl font-bold text-[var(--ink)]">Step-by-step guide</h2>
        <ol className="mt-4 space-y-4">
          {getStepByStep(calculator.slug, calculator.fields).map((step, index) => (
            <li key={step} className="flex gap-3 text-sm leading-relaxed text-[var(--muted)]">
              <span className="font-mono font-bold text-[var(--brand-red)]">{index + 1}.</span>
              <span>{step}</span>
            </li>
          ))}
        </ol>
      </section>

      <section className="mt-5 rounded-2xl border border-[var(--line)] bg-[var(--surface)] p-5 sm:p-7">
        <h2 className="text-xl font-bold text-[var(--ink)]">Real-life example</h2>
        <p className="mt-3 min-h-[16rem] text-sm leading-relaxed text-[var(--muted)] sm:min-h-[6rem]">
          {hasInvalidDraft
            ? 'Correct the highlighted values to see an example based on your current inputs.'
            : getRealLifeExample(calculator, result, values)}
        </p>
      </section>

      <section className="mt-5 rounded-2xl border border-[var(--line)] bg-[var(--surface)] p-5 sm:p-7">
        <h2 className="text-xl font-bold text-[var(--ink)]">How this calculator works</h2>
        <p className="mt-3 text-sm leading-relaxed text-[var(--muted)]">{getMethodology(calculator.slug, calculator.formula)}</p>
        <p className="mt-3 text-sm leading-relaxed text-[var(--muted)]">
          This is an educational estimate, not a quote, guarantee, or personalized financial, tax, or legal recommendation. Verify current rates, product terms, and official rules before making a decision.
        </p>
      </section>

      <section className="mt-5 rounded-2xl border border-[var(--line)] bg-[var(--surface)] p-5 sm:p-7">
        <h2 className="flex items-center gap-2 text-xl font-bold text-[var(--ink)]">
          <FiHelpCircle className="text-[var(--brand-red)]" size={22} /> Why this matters
        </h2>
        <p className="mt-3 text-sm leading-relaxed text-[var(--muted)]">{getWhyThisMatters(calculator.slug, calculator.formula)}</p>
      </section>

      <section className="mt-5 rounded-2xl border border-[var(--line)] bg-[var(--surface)] p-5 sm:p-7">
        <h2 className="flex items-center gap-2 text-xl font-bold text-[var(--ink)]">
          <FiAlertTriangle className="text-[var(--brand-red)]" size={22} /> Common mistakes to avoid
        </h2>
        <p className="mt-3 text-sm leading-relaxed text-[var(--muted)]">{getCommonMistakes(calculator.slug, calculator.formula)}</p>
      </section>

      <section className="mt-8 rounded-2xl border border-[var(--line)] bg-[var(--surface)] p-6 sm:p-8">
        <h2 className="text-xl font-bold text-[var(--ink)]">Frequently asked questions</h2>
        <div className="mt-5 space-y-5 text-sm leading-relaxed text-[var(--muted)]">
          {getCalculatorFaqs(calculator).map((faq) => (
            <div key={faq.question}>
              <h3 className="font-semibold text-[var(--ink)]">{faq.question}</h3>
              <p className="mt-1">{faq.answer}</p>
            </div>
          ))}
        </div>
      </section>

      <section className="mt-6 rounded-2xl border border-[var(--line)] bg-[var(--surface)] p-6 sm:p-8">
        <h2 className="text-xl font-bold text-[var(--ink)]">Related HelloMacha guides</h2>
        <p className="mt-2 text-sm text-[var(--muted)]">Read our full step-by-step guides to understand the tax, risk, and real-world rules behind these numbers.</p>
        <div className="mt-4 grid gap-3 sm:grid-cols-2">
          {getRelatedCalculatorGuides(calculator.slug).map((guide) => (
            <Link
              key={guide.href}
              href={guide.href}
              className="group flex items-center justify-between rounded-xl border border-[var(--line)] bg-[var(--page)] p-4 text-sm font-semibold text-[var(--ink)] transition hover:border-[var(--brand-red)]/60 hover:text-[var(--brand-red)]"
            >
              <span>{guide.title}</span>
              <FiArrowRight size={15} className="shrink-0 text-[var(--brand-red)]" aria-hidden="true" />
            </Link>
          ))}
        </div>
      </section>

      <section className="mt-10 border-t border-[var(--line)] pt-8">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <h2 className="font-heading text-xl font-bold text-[var(--ink)]">Popular calculators</h2>
            <p className="mt-1 text-sm text-[var(--muted)]">Explore another financial question with a free calculator.</p>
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
    </div>
  )
}
