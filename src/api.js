const BASE_URL = (import.meta.env.VITE_API_BASE_URL || 'http://localhost:8000/api').replace(/\/$/, '')

export async function api(path, options = {}) {
  const headers = new Headers(options.headers || {})
  if (options.body != null && !headers.has('Content-Type')) {
    headers.set('Content-Type', 'application/json')
  }

  const response = await fetch(`${BASE_URL}${path}`, {
    ...options,
    headers,
  })
  if (!response.ok) {
    let message = '요청을 처리하지 못했습니다.'
    try { message = (await response.json()).detail || message } catch { /* keep fallback */ }
    throw new Error(message)
  }
  if (response.status === 204) return null
  return response.json()
}

export function qs(params) {
  const search = new URLSearchParams()
  Object.entries(params).forEach(([key, value]) => {
    if (value !== '' && value !== undefined && value !== null) search.set(key, value)
  })
  return `?${search.toString()}`
}
