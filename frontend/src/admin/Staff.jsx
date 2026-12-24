import { useState } from 'react'
import { Plus } from 'lucide-react'
import { admin } from '../lib/adminApi'
import { Avatar, Loading, Page, Sheet, useLoad, useToast } from './ui'

export default function Staff({ me }) {
  const { data, error, reload } = useLoad('/users')
  const [sheet, setSheet] = useState(null) // 'new' or a user
  const [problem, setProblem] = useState('')
  const toast = useToast()
  const open = (s) => { setProblem(''); setSheet(s) }

  async function submit(e) {
    e.preventDefault()
    const body = Object.fromEntries(new FormData(e.target))
    setProblem('')
    try {
      if (sheet === 'new') await admin('/users', { method: 'POST', body })
      else await admin(`/users/${sheet.id}/password`, { method: 'PUT', body })
      toast(sheet === 'new' ? 'Login created.' : 'Password changed.')
      setSheet(null)
      reload()
    } catch (err) { setProblem(Object.values(err.fields || {})[0] || err.message) }
  }
  async function remove(u) {
    if (!confirm(`Delete the login for ${u.email}?`)) return
    try { await admin(`/users/${u.id}`, { method: 'DELETE' }); toast('Login deleted.') } catch (e) { toast(e.message, true) }
    reload()
  }
  return (
    <Page title="Staff" action={<button className="btn btn-primary" onClick={() => open('new')}><Plus size={18} aria-hidden="true" />Add login</button>}>
      <p className="mb-5">Editors change content, prices and enquiries. Admins can also manage logins and delete enquiries.</p>
      {!data ? <Loading error={error} reload={reload} /> : (
        <ul className="divide-y divide-line overflow-hidden rounded-3xl bg-white">
          {data.map((u) => (
            <li key={u.id} className="flex flex-wrap items-center gap-3 px-5 py-4">
              <Avatar name={u.email} />
              <span className="min-w-0 flex-1 basis-48"><strong className="block text-ink [overflow-wrap:anywhere]">{u.email}</strong><span className="capitalize">{u.role || 'No access'}</span>{u.id === me.id && ' (you)'}</span>
              <button className="btn btn-quiet" onClick={() => open(u)}>Set password</button>
              {u.id !== me.id && <button className="btn btn-quiet text-red-700" onClick={() => remove(u)}>Delete</button>}
            </li>
          ))}
        </ul>
      )}
      {sheet && (
        <Sheet title={sheet === 'new' ? 'Add login' : sheet.email} onClose={() => setSheet(null)}>
          <form onSubmit={submit} className="space-y-5">
            {sheet === 'new' && <>
              <div><label className="label" htmlFor="u-email">Email</label><input id="u-email" name="email" type="email" required className="field" autoComplete="off" /></div>
              <div><label className="label" htmlFor="u-role">Access</label><select id="u-role" name="role" className="field"><option value="editor">Editor</option><option value="admin">Admin</option></select></div>
            </>}
            <div><label className="label" htmlFor="u-pass">New password</label><input id="u-pass" name="password" type="password" minLength={10} maxLength={72} required className="field" autoComplete="new-password" /><p className="mt-1.5 text-sm">At least 10 characters.</p></div>
            {problem && <p role="alert" className="rounded-xl bg-red-50 p-3 text-red-800">{problem}</p>}
            <button className="btn btn-primary w-full">Save</button>
          </form>
        </Sheet>
      )}
    </Page>
  )
}
