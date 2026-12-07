const number = (value, fallback) => {
  const parsed = Number(value)
  return Number.isFinite(parsed) ? parsed : fallback
}

export function formatINR(value, compact = false) {
  const amount = Number(value) || 0
  if (compact) {
    if (Math.abs(amount) >= 10000000) return `₹${(amount / 10000000).toFixed(1)} Cr`
    if (Math.abs(amount) >= 100000) return `₹${(amount / 100000).toFixed(1)} L`
    if (Math.abs(amount) >= 1000) return `₹${(amount / 1000).toFixed(0)}k`
  }
  return `₹${new Intl.NumberFormat('en-IN', { maximumFractionDigits: 0 }).format(Math.round(amount))}`
}

export function formatNumber(value) {
  return new Intl.NumberFormat('en-IN', { maximumFractionDigits: 1 }).format(Number(value) || 0)
}

export function computeProfit(crop, farmSize, yieldPerAcre, pricePerQuintal) {
  const size = Math.max(number(farmSize, 1), 0.1)
  const yieldValue = Math.max(number(yieldPerAcre, crop.economics.yield), 0)
  const price = Math.max(number(pricePerQuintal, crop.economics.price), 0)

  const totalCost = crop.economics.cost * size
  const revenue = yieldValue * price * size
  const profit = revenue - totalCost
  const margin = revenue > 0 ? profit / revenue : 0

  const split = Object.entries(crop.economics.split).map(([key, value]) => ({
    key,
    label: key.charAt(0).toUpperCase() + key.slice(1),
    value: value * size,
  }))

  const scenario = (yieldMultiplier, priceMultiplier) => {
    const scenarioRevenue = yieldValue * yieldMultiplier * price * priceMultiplier * size
    return {
      revenue: scenarioRevenue,
      profit: scenarioRevenue - totalCost,
    }
  }

  return {
    farmSize: size,
    yieldPerAcre: yieldValue,
    price,
    totalCost,
    revenue,
    profit,
    margin,
    breakEvenYield: price > 0 ? totalCost / (price * size) : 0,
    split,
    scenarios: [
      { name: 'Conservative', ...scenario(0.8, 0.9) },
      { name: 'Expected', revenue, profit },
      { name: 'Optimistic', ...scenario(1.15, 1.1) },
    ],
  }
}
