import assert from 'node:assert/strict'
import test from 'node:test'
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
} from '../app/financial-calculators/calculatorMath.ts'

test('monthly contributions use end-of-month timing', () => {
  assert.ok(Math.abs(monthlyFutureValue(100, 12, 1) - 1268.25) < 0.01)
  assert.equal(monthlyFutureValue(100, 0, 1), 1200)
})

test('EMI handles zero interest and standard amortization', () => {
  assert.equal(calculateEmi(1200, 0, 1), 100)
  assert.ok(Math.abs(calculateEmi(100000, 12, 1) - 8884.88) < 0.01)
})

test('loan comparisons use separate remaining and new terms and include upfront fees', () => {
  const sameTerms = compareAmortizedLoanCosts({
    balance: 12000,
    oldRate: 12,
    newRate: 0,
    oldYears: 2,
    newYears: 2,
    fees: 300,
  })
  assert.ok(Math.abs(sameTerms.netSavings - (calculateEmi(12000, 12, 2) * 24 - 12300)) < 0.01)
  assert.equal(sameTerms.newTotalCost, 12300)
  assert.notEqual(sameTerms.breakEvenMonths, null)

  const longerNewTerm = compareAmortizedLoanCosts({
    balance: 12000,
    oldRate: 0,
    newRate: 0,
    oldYears: 2,
    newYears: 3,
    fees: 300,
  })
  assert.equal(longerNewTerm.netSavings, -300)
  assert.equal(longerNewTerm.breakEvenMonths, null)
})

test('annual deposits accrue from the start of each year', () => {
  assert.equal(annualContributionFutureValue(100, 0, 2), 200)
  assert.ok(Math.abs(annualContributionFutureValue(100, 10, 2) - 231) < 0.001)
})

test('lump sums use the same monthly compounding basis as monthly contributions', () => {
  assert.ok(Math.abs(monthlyCompoundValue(1000, 12, 1) - 1126.825) < 0.001)
})

test('delayed SIP contributions compound to the same final date', () => {
  const expected = 100 * ((1.01 ** 12 - 1) / 0.01) * (1.01 ** 12)
  assert.ok(Math.abs(delayedMonthlyFutureValue(100, 12, 2, 1) - expected) < 0.001)
  assert.equal(delayedMonthlyFutureValue(100, 0, 2, 1), 1200)
  assert.equal(delayedMonthlyFutureValue(100, 12, 2, 0), monthlyFutureValue(100, 12, 2))
  assert.equal(delayedMonthlyFutureValue(100, 12, 2, 2), 0)
})

test('step-up SIP applies the increase each year without changing compounding basis', () => {
  assert.deepEqual(stepUpSipFutureValue(100, 0, 2, 10), {
    balance: 2520,
    invested: 2520,
  })
})

test('withdrawal projection stops at zero instead of reporting a negative corpus', () => {
  assert.deepEqual(projectSystematicWithdrawal(1000, 300, 0, 1), {
    remaining: 0,
    totalWithdrawn: 1000,
    monthsPaid: 4,
    depletedAtMonth: 4,
  })
})

test('debt snowball rolls a paid debt minimum into the next smallest debt', () => {
  const result = calculateDebtSnowball([
    { balance: 100, minimumPayment: 100, annualRate: 0 },
    { balance: 1000, minimumPayment: 100, annualRate: 0 },
  ], 0)

  assert.equal(result.paidOff, true)
  assert.equal(result.months, 6)
  assert.equal(result.totalInterest, 0)
})

test('recurring deposit uses quarterly compounding and end-of-month deposits', () => {
  assert.equal(recurringDepositMaturity(1000, 0, 1), 12000)
  assert.ok(recurringDepositMaturity(1000, 12, 1) > 12000)
})

test('stock split supports reverse splits while preserving theoretical value', () => {
  assert.deepEqual(calculateStockSplit(100, 500, 0.5), {
    shares: 50,
    price: 1000,
  })
})

test('bond yield to maturity discounts annual coupons and principal', () => {
  assert.ok(Math.abs(calculateBondYieldToMaturity(1000, 7, 950, 5) - 8.26) < 0.01)
  assert.equal(calculateBondYieldToMaturity(1000, 7, 0, 5), null)
})

test('rent-versus-buy includes the down payment and resale value in ownership cost', () => {
  const result = compareRentAndBuy({
    monthlyRent: 50,
    homePrice: 1200,
    downPayment: 200,
    annualRate: 0,
    years: 2,
    annualAppreciation: 0,
    annualMaintenance: 0,
  })

  assert.equal(result.totalRent, 1200)
  assert.equal(result.buyNetCost, 0)
  assert.equal(result.difference, -1200)
})
