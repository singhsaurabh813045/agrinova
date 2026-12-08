import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import { CROPS, DEFAULT_INPUTS, SEASONS } from '../src/data/crops.js'
import { CROP_MAP } from '../src/data/crops.js'
import { ML_PROFILE_ALIASES, profileIdForLabel } from '../src/data/mlCrops.js'
import { computeProfit, formatINR } from '../src/lib/profit.js'
import { rangeScore } from '../src/lib/ranges.js'

const modelIndex = JSON.parse(
  readFileSync(new URL('../ml/saved_models/model_index.json', import.meta.url), 'utf-8'),
)

const mlClasses = modelIndex.models.crop.classes

describe('reference-band helpers', () => {
  it('scores values inside the band at 1', () => {
    expect(rangeScore(90, [80, 120])).toBe(1)
    expect(rangeScore(6.5, [5.5, 7])).toBe(1)
  })

  it('penalises values outside the band without going below zero', () => {
    expect(rangeScore(40, [80, 120])).toBeLessThan(1)
    expect(rangeScore(40, [80, 120])).toBeGreaterThanOrEqual(0)
    expect(rangeScore(1000, [80, 120])).toBe(0)
  })

  it('never evaluates the ML ranking', () => {
    expect(DEFAULT_INPUTS).not.toHaveProperty('score')
  })
})

describe('crop field guides', () => {
  it('covers every class emitted by the crop model', () => {
    expect(mlClasses).toHaveLength(22)
    for (const label of mlClasses) {
      const profileId = profileIdForLabel(label)
      expect(CROP_MAP[profileId], label).toBeTruthy()
    }
  })

  it('maps the mungbean label to the existing moong guide', () => {
    expect(ML_PROFILE_ALIASES.mungbean).toBe('moong')
    expect(CROP_MAP.mungbean).toBeUndefined()
  })

  it('keeps every profile complete and internally consistent', () => {
    for (const crop of CROPS) {
      expect(crop.issues.length, crop.name).toBeGreaterThanOrEqual(3)
      expect(crop.fertilizer.n, crop.name).toBeGreaterThan(0)
      const splitTotal = Object.values(crop.economics.split).reduce((sum, value) => sum + value, 0)
      expect(splitTotal, crop.name).toBe(crop.economics.cost)
      expect(crop.ideal.temp[0], crop.name).toBeLessThan(crop.ideal.temp[1])
      expect(SEASONS.map((season) => season.id)).toEqual(expect.arrayContaining(crop.seasons))
    }
  })

  it('uses unique crop ids', () => {
    expect(new Set(CROPS.map((crop) => crop.id)).size).toBe(CROPS.length)
  })
})

describe('reference economics', () => {
  it('computes yield, revenue, cost and profit for a field size', () => {
    const crop = CROP_MAP.rice
    const result = computeProfit(crop, 2, crop.economics.yield, crop.economics.price)
    expect(result.farmSize).toBe(2)
    expect(result.revenue).toBeGreaterThan(0)
    expect(result.totalCost).toBe(crop.economics.cost * 2)
    expect(result.profit).toBe(result.revenue - result.totalCost)
  })

  it('formats Indian rupee amounts', () => {
    expect(formatINR(125000, true)).toBe('₹1.3 L')
    expect(formatINR(999)).toBe('₹999')
  })
})
