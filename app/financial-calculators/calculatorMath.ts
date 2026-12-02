export function monthlyFutureValue(monthly: number, annualRate: number, years: number) {
  const months = Math.max(0, Math.round(years * 12))
  const monthlyRate = annualRate / 1200
  if (months === 0) return 0
  if (monthlyRate === 0) return monthly * months
  return monthly * ((Math.pow(1 + monthlyRate, months) - 1) / monthlyRate)
}

export function calculateEmi(principal: number, annualRate: number, years: number) {
  const monthlyRate = annualRate / 1200
  const months = Math.round(years * 12)
  if (principal <= 0 || months <= 0) return 0
  if (monthlyRate === 0) return principal / months
  return principal * monthlyRate / (1 - Math.pow(1 + monthlyRate, -months))
}

export function compareAmortizedLoanCosts(input: {
  balance: number
  oldRate: number
  newRate: number
  oldYears: number
  newYears: number
  fees: number
}) {
  const oldMonths = Math.max(0, Math.round(input.oldYears * 12))
  const newMonths = Math.max(0, Math.round(input.newYears * 12))
  const oldPayment = calculateEmi(input.balance, input.oldRate, input.oldYears)
  const newPayment = calculateEmi(input.balance, input.newRate, input.newYears)
  const oldTotalCost = oldPayment * oldMonths
  const newTotalCost = newPayment * newMonths + input.fees
  const netSavings = oldTotalCost - newTotalCost

  let cumulativeSavings = -input.fees
  let lastNegativeMonth = cumulativeSavings < -0.01 ? 0 : -1
  for (let month = 1; month <= Math.max(oldMonths, newMonths); month += 1) {
    if (month <= oldMonths) cumulativeSavings += oldPayment
    if (month <= newMonths) cumulativeSavings -= newPayment
    if (cumulativeSavings < -0.01) lastNegativeMonth = month
  }

  return {
    oldPayment,
    newPayment,
    oldTotalCost,
    newTotalCost,
    netSavings,
    breakEvenMonths: netSavings >= -0.01 ? lastNegativeMonth + 1 : null,
  }
}

export function monthlyCompoundValue(principal: number, annualRate: number, years: number) {
  const months = Math.max(0, Math.round(years * 12))
  return principal * Math.pow(1 + annualRate / 1200, months)
}

export function delayedMonthlyFutureValue(
  monthly: number,
  annualRate: number,
  totalYears: number,
  delayYears: number,
) {
  const delay = Math.min(Math.max(0, delayYears), Math.max(0, totalYears))
  const contributionYears = Math.max(0, totalYears - delay)
  const valueAtContributionEnd = monthlyFutureValue(monthly, annualRate, contributionYears)
  return monthlyCompoundValue(valueAtContributionEnd, annualRate, delay)
}

export function stepUpSipFutureValue(
  monthly: number,
  annualRate: number,
  years: number,
  annualStepUp: number,
) {
  const months = Math.max(0, Math.round(years * 12))
  const monthlyRate = annualRate / 1200
  const stepUp = annualStepUp / 100
  let balance = 0
  let invested = 0
  let contribution = monthly

  for (let month = 0; month < months; month += 1) {
    if (month > 0 && month % 12 === 0) contribution *= 1 + stepUp
    balance = balance * (1 + monthlyRate) + contribution
    invested += contribution
  }

  return { balance, invested }
}

export function annualContributionFutureValue(annual: number, annualRate: number, years: number) {
  const periods = Math.max(0, Math.round(years))
  const rate = annualRate / 100
  let balance = 0

  for (let year = 0; year < periods; year += 1) {
    balance = (balance + annual) * (1 + rate)
  }

  return balance
}

export function projectSystematicWithdrawal(
  corpus: number,
  monthlyWithdrawal: number,
  annualRate: number,
  years: number,
) {
  const months = Math.max(0, Math.round(years * 12))
  const monthlyRate = annualRate / 1200
  let balance = Math.max(0, corpus)
  let totalWithdrawn = 0
  let monthsPaid = 0
  let depletedAtMonth: number | null = null

  for (let month = 1; month <= months; month += 1) {
    balance *= 1 + monthlyRate
    const paid = Math.min(Math.max(0, monthlyWithdrawal), balance)
    balance -= paid
    totalWithdrawn += paid
    monthsPaid += 1

    if (paid < monthlyWithdrawal) {
      balance = 0
      depletedAtMonth = month
      break
    }
  }

  return {
    remaining: balance,
    totalWithdrawn,
    monthsPaid,
    depletedAtMonth,
  }
}

export interface SnowballDebt {
  balance: number
  minimumPayment: number
  annualRate: number
}

export function calculateDebtSnowball(
  inputs: SnowballDebt[],
  extraPayment: number,
  maxMonths = 1200,
) {
  const debts = inputs.map((debt) => ({
    balance: Math.max(0, debt.balance),
    minimumPayment: Math.max(0, debt.minimumPayment),
    monthlyRate: debt.annualRate / 1200,
  }))
  let totalInterest = 0
  let months = 0

  while (debts.some((debt) => debt.balance > 0.01) && months < maxMonths) {
    for (const debt of debts) {
      if (debt.balance <= 0.01) continue
      const interest = debt.balance * debt.monthlyRate
      debt.balance += interest
      totalInterest += interest
    }

    let snowball = Math.max(0, extraPayment) + debts
      .filter((debt) => debt.balance <= 0.01)
      .reduce((total, debt) => total + debt.minimumPayment, 0)
    for (const debt of debts) {
      if (debt.balance <= 0.01) continue
      const payment = Math.min(debt.minimumPayment, debt.balance)
      debt.balance -= payment
      snowball += debt.minimumPayment - payment
    }

    const targets = debts
      .filter((debt) => debt.balance > 0.01)
      .sort((left, right) => left.balance - right.balance)
    for (const debt of targets) {
      const payment = Math.min(snowball, debt.balance)
      debt.balance -= payment
      snowball -= payment
      if (snowball <= 0.01) break
    }

    months += 1
  }

  return {
    paidOff: debts.every((debt) => debt.balance <= 0.01),
    months,
    totalInterest,
    remainingBalance: debts.reduce((total, debt) => total + debt.balance, 0),
  }
}

export function recurringDepositMaturity(monthly: number, annualRate: number, years: number) {
  const months = Math.max(0, Math.round(years * 12))
  const quarterlyRate = annualRate / 400
  if (quarterlyRate === 0) return monthly * months

  let maturity = 0
  for (let month = 1; month <= months; month += 1) {
    maturity += monthly * Math.pow(1 + quarterlyRate, (months - month) / 3)
  }
  return maturity
}

export function calculateStockSplit(shares: number, price: number, newSharesPerOldShare: number) {
  if (newSharesPerOldShare <= 0) return null
  return {
    shares: shares * newSharesPerOldShare,
    price: price / newSharesPerOldShare,
  }
}

export function calculateBondYieldToMaturity(
  faceValue: number,
  couponRate: number,
  marketPrice: number,
  years: number,
) {
  if (faceValue <= 0 || marketPrice <= 0 || years <= 0) return null

  const coupon = faceValue * couponRate / 100
  const netPresentValue = (yieldRate: number) => {
    let presentValue = 0
    for (let year = 1; year <= years; year += 1) {
      presentValue += coupon / Math.pow(1 + yieldRate, year)
    }
    return presentValue + faceValue / Math.pow(1 + yieldRate, years) - marketPrice
  }

  let low = -0.99
  let high = 1
  let lowValue = netPresentValue(low)
  let highValue = netPresentValue(high)

  while (highValue > 0 && high < 1000) {
    high = high * 2 + 1
    highValue = netPresentValue(high)
  }
  if (lowValue * highValue > 0) return null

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

  return ((low + high) / 2) * 100
}

export function compareRentAndBuy(input: {
  monthlyRent: number
  homePrice: number
  downPayment: number
  annualRate: number
  years: number
  annualAppreciation: number
  annualMaintenance: number
}) {
  const months = Math.max(0, Math.round(input.years * 12))
  const price = Math.max(0, input.homePrice)
  const downPayment = Math.min(price, Math.max(0, input.downPayment))
  const loanPrincipal = price - downPayment
  const monthlyPayment = calculateEmi(loanPrincipal, input.annualRate, input.years)
  const totalRent = input.monthlyRent * months
  const homeValueAtEnd = price * Math.pow(1 + input.annualAppreciation / 100, input.years)
  const maintenanceTotal = price * (input.annualMaintenance / 100) * input.years
  const buyNetCost = downPayment + monthlyPayment * months + maintenanceTotal - homeValueAtEnd

  return {
    difference: buyNetCost - totalRent,
    totalRent,
    buyNetCost,
    loanPrincipal,
    monthlyPayment,
  }
}
