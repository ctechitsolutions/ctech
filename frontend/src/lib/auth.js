// Staff sign-in. Production uses Supabase Auth; local mode uses the API's own login.
import { request } from './api'

const url = import.meta.env.VITE_SUPABASE_URL
const key = import.meta.env.VITE_SUPABASE_KEY
const LOCAL = 'cstech-local-token'

let client
async function supabase() {
  if (!client) {
    const { createClient } = await import('@supabase/supabase-js')
    client = createClient(url, key)
  }
  return client
}

export const usesSupabase = Boolean(url && key)

export async function getToken() {
  if (!usesSupabase) return sessionStorage.getItem(LOCAL)
  const { data } = await (await supabase()).auth.getSession()
  return data.session?.access_token || null
}

export async function signIn(email, password) {
  if (!usesSupabase) {
    const { access_token } = await request('/auth/local-login', { method: 'POST', body: { email, password } })
    sessionStorage.setItem(LOCAL, access_token)
    return
  }
  const { error } = await (await supabase()).auth.signInWithPassword({ email, password })
  if (error) throw new Error(error.code === 'invalid_credentials' ? 'Wrong email or password.' : error.message)
}

export async function signOut() {
  if (!usesSupabase) sessionStorage.removeItem(LOCAL)
  else await (await supabase()).auth.signOut({ scope: 'local' })
}
