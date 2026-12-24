import { request } from './api'
import { getToken } from './auth'

let onExpired = () => {}
export const setOnExpired = (fn) => { onExpired = fn }

export async function admin(path, options = {}) {
  const token = await getToken()
  try {
    return await request(`/admin${path}`, { ...options, headers: { Authorization: `Bearer ${token || ''}` } })
  } catch (e) {
    if (e.status === 401) onExpired()
    throw e
  }
}
