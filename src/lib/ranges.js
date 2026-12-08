const clamp = (value, min, max) => Math.min(max, Math.max(min, value))

const number = (value, fallback) => {
  const parsed = Number(value)
  return Number.isFinite(parsed) ? parsed : fallback
}

/** Reference-band proximity used in the field guide, not in the ML ranking. */
export function rangeScore(value, range, flexibility = 0.6) {
  const [min, max] = range
  const current = number(value, min)
  if (current >= min && current <= max) return 1
  const span = Math.max(max - min, 1)
  const distance = current < min ? min - current : current - max
  return clamp(1 - distance / (span * flexibility), 0, 1)
}

export function conditionStatus(score) {
  if (score == null) return null
  if (score >= 0.999) return { label: 'In range', tone: 'text-pine-700 bg-pine-50 border-pine-200' }
  if (score >= 0.7) return { label: 'Close', tone: 'text-harvest-800 bg-harvest-50 border-harvest-200' }
  return { label: 'Outside', tone: 'text-red-700 bg-red-50 border-red-200' }
}
