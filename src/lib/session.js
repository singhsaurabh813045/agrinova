const KEY = 'agrinova:last-analysis'

export function saveAnalysis(analysis) {
  try {
    window.localStorage.setItem(KEY, JSON.stringify(analysis))
  } catch {
    // Storage can be unavailable in private browsing — the route state still works.
  }
}

export function loadAnalysis() {
  try {
    const raw = window.localStorage.getItem(KEY)
    return raw ? JSON.parse(raw) : null
  } catch {
    return null
  }
}

export function clearAnalysis() {
  try {
    window.localStorage.removeItem(KEY)
  } catch {
    // Ignore.
  }
}
