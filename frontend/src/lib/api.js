export const API_URL = (import.meta.env.VITE_API_URL || 'http://localhost:8000').replace(/\/$/, '')

export class ApiError extends Error {
  constructor(status, detail) {
    const list = Array.isArray(detail) ? detail : null
    super(list ? 'Check the highlighted fields.' : detail || 'Something went wrong. Try again.')
    this.status = status
    // field path ("locations.0.address") -> message
    this.fields = Object.fromEntries(
      (list || []).map((e) => [e.loc.slice(1).join('.'), e.msg.replace(/^Value error, /, '')]),
    )
  }
}

export async function request(path, { method = 'GET', body, headers, signal } = {}) {
  const form = body instanceof FormData
  let res
  try {
    res = await fetch(API_URL + path, {
      method, signal,
      headers: { ...(body && !form ? { 'Content-Type': 'application/json' } : {}), ...headers },
      body: form ? body : body && JSON.stringify(body),
    })
  } catch (e) {
    if (e.name === 'AbortError') throw e
    throw new ApiError(0, "Can't reach the server. Check your connection and try again.")
  }
  if (res.status === 204) return null
  const data = await res.json().catch(() => null)
  if (!res.ok) throw new ApiError(res.status, data?.detail)
  return data
}

export const fetchContent = () => request('/content')

export const sendEnquiry = (data) => request('/enquiry', { method: 'POST', body: data })
