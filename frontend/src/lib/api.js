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

const env = import.meta.env

export async function sendEnquiry(data) {
  await request('/enquiry', { method: 'POST', body: data })
  // The enquiry is saved. The email is a courtesy copy, so its failure is not the visitor's problem.
  if (env.VITE_EMAILJS_SERVICE && env.VITE_EMAILJS_TEMPLATE && env.VITE_EMAILJS_PUBLIC_KEY && !data.website) {
    fetch('https://api.emailjs.com/api/v1.0/email/send', {
      method: 'POST', keepalive: true, headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        service_id: env.VITE_EMAILJS_SERVICE,
        template_id: env.VITE_EMAILJS_TEMPLATE,
        user_id: env.VITE_EMAILJS_PUBLIC_KEY,
        template_params: {
          name: data.name, from_email: data.email, phone1: data.phone, address: '',
          message: data.interest ? `Interested in: ${data.interest}\n\n${data.message}` : data.message,
        },
      }),
    }).catch(() => {})
  }
}
