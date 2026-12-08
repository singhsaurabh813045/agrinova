const BASE_URL = (import.meta.env.VITE_API_BASE_URL || '').replace(/\/$/, '')

export class ApiError extends Error {
  constructor(message, { status = 0, detail = null } = {}) {
    super(message)
    this.name = 'ApiError'
    this.status = status
    this.detail = detail
  }
}

function describeValidation(detail) {
  if (!Array.isArray(detail) || detail.length === 0) return null
  return detail
    .slice(0, 2)
    .map((item) => `${item.field?.replace(/^body\./, '') || 'input'}: ${item.message}`)
    .join(' · ')
}

async function request(path, { method = 'GET', body, signal } = {}) {
  const controller = new AbortController()
  const timeout = window.setTimeout(() => controller.abort(), 60_000)
  const onAbort = () => controller.abort()
  signal?.addEventListener('abort', onAbort)

  try {
    const response = await fetch(`${BASE_URL}${path}`, {
      method,
      headers: body ? { 'Content-Type': 'application/json' } : undefined,
      body: body ? JSON.stringify(body) : undefined,
      signal: controller.signal,
    })
    const contentType = response.headers.get('content-type') || ''
    const payload = contentType.includes('application/json') ? await response.json() : null

    if (!response.ok) {
      const message =
        describeValidation(payload?.detail) ||
        payload?.message ||
        `The AgriNova API returned ${response.status}.`
      throw new ApiError(message, {
        status: response.status,
        detail: payload?.detail || null,
      })
    }
    return payload
  } catch (error) {
    if (error instanceof ApiError) throw error
    if (error.name === 'AbortError') {
      throw new ApiError('The AgriNova API took too long to respond. Is the Python service running?')
    }
    throw new ApiError(
      'Could not reach the AgriNova API. Start it with “npm run api” and try again.',
    )
  } finally {
    window.clearTimeout(timeout)
    signal?.removeEventListener('abort', onAbort)
  }
}

export const api = {
  health: () => request('/api/health'),
  modelStatus: () => request('/api/models/status'),
  modelMetrics: () => request('/api/models/metrics'),
  modelOptions: () => request('/api/models/options'),
  recommendCrops: (payload) => request('/api/crop/recommend', { method: 'POST', body: payload }),
  predictYield: (payload) => request('/api/yield/predict', { method: 'POST', body: payload }),
  recommendFertilizer: (payload) =>
    request('/api/fertilizer/recommend', { method: 'POST', body: payload }),
  predictIrrigation: (payload) =>
    request('/api/irrigation/predict', { method: 'POST', body: payload }),
}
