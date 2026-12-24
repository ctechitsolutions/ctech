import { useState } from 'react'
import { Mail, Phone } from 'lucide-react'
import { admin } from '../lib/adminApi'
import { telHref } from '../lib/format'
import { Avatar, Loading, Page, Sheet, Status, useLoad, useToast } from './ui'

const STATUSES = ['New', 'Contacted', 'Closed']
const when = (iso) => new Date(iso).toLocaleString(undefined, { dateStyle: 'medium', timeStyle: 'short' })

export default function Enquiries({ canDelete }) {
  const [status, setStatus] = useState('New')
  const [page, setPage] = useState(1)
  const { data, error, reload } = useLoad(`/enquiries?page=${page}${status ? `&status=${status}` : ''}`)
  const [open, setOpen] = useState(null)
  const { data: totals, reload: recount } = useLoad('/summary')
  const toast = useToast()
  const refresh = () => { reload(); recount() }
  async function advance(e) {
    const next = e.status === 'New' ? 'Contacted' : 'Closed'
    try { await admin(`/enquiries/${e.id}`, { method: 'PUT', body: { status: next, notes: e.notes } }); toast(`Moved to ${next}.`) } catch (err) { toast(err.message, true) }
    refresh()
  }
  const pages = data ? Math.max(1, Math.ceil(data.total / data.page_size)) : 1

  return (
    <Page title="Enquiries">
      <div className="mb-5 flex flex-wrap gap-2" role="group" aria-label="Filter by status">
        {[...STATUSES, ''].map((s) => (
          <button key={s} aria-pressed={status === s} onClick={() => { setStatus(s); setPage(1) }}
            className={`min-h-11 rounded-xl border px-4 font-semibold ${status === s ? 'border-ink bg-ink text-white' : 'border-transparent bg-white text-ink hover:text-brand'}`}>{s || 'All'}{s && totals && <span className={`ml-2 tabular-nums ${status === s ? 'text-sky' : 'text-body'}`}>{totals.enquiries[s]}</span>}</button>
        ))}
      </div>
      {!data ? <Loading error={error} reload={reload} /> : data.items.length === 0 ? (
        page > 1
          ? <button className="btn btn-quiet" onClick={() => setPage(1)}>Back to the first page</button>
          : <p className="rounded-3xl bg-white p-8 text-lg">{status === 'New' ? 'No new enquiries. Messages from the contact form appear here.' : 'No enquiries here.'}</p>
      ) : (
        <ul className="space-y-3">
          {data.items.map((e) => (
            <li key={e.id} className="flex flex-wrap items-center gap-2 rounded-3xl bg-white p-2 transition-shadow hover:shadow-[0_16px_36px_-20px_rgb(7_22_48/0.45)] sm:flex-nowrap sm:pr-4">
              <button onClick={() => setOpen(e)} className="flex min-w-0 flex-1 basis-full items-center gap-4 rounded-2xl p-3 text-left sm:basis-auto">
                <Avatar name={e.name} />
                <span className="min-w-0 flex-1">
                  <span className="flex flex-wrap items-center gap-x-3 gap-y-1"><strong className="text-lg text-ink [overflow-wrap:anywhere]">{e.name}</strong>{e.interest && <span className="rounded-lg bg-mist px-2 py-0.5 text-sm font-medium text-ink">{e.interest}</span>}{!status && <Status>{e.status}</Status>}</span>
                  <span className="mt-1 block truncate">{e.message}</span>
                  <span className="mt-0.5 block text-sm">{when(e.created_at)}</span>
                </span>
              </button>
              <span className="ml-auto flex gap-2 pb-2 pr-2 sm:pb-0 sm:pr-0">
                <a href={telHref(e.phone)} aria-label={`Call ${e.name}`} className="grid size-12 place-items-center rounded-xl bg-mist text-brand hover:bg-brand hover:text-white"><Phone size={20} aria-hidden="true" /></a>
                {e.status !== 'Closed' && <button className="btn btn-quiet whitespace-nowrap" onClick={() => advance(e)}>{e.status === 'New' ? 'Mark contacted' : 'Close'}<span className="sr-only">: {e.name}</span></button>}
              </span>
            </li>
          ))}
        </ul>
      )}
      {pages > 1 && (
        <div className="mt-5 flex items-center justify-between gap-3">
          <button className="btn btn-quiet" disabled={page <= 1} onClick={() => setPage(page - 1)}>Newer</button>
          <span>Page {page} of {pages}</span>
          <button className="btn btn-quiet" disabled={page >= pages} onClick={() => setPage(page + 1)}>Older</button>
        </div>
      )}
      {open && <Detail enquiry={open} canDelete={canDelete} onClose={() => setOpen(null)} onSaved={() => { setOpen(null); refresh() }} />}
    </Page>
  )
}

function Detail({ enquiry: e, canDelete, onClose, onSaved }) {
  const [form, setForm] = useState({ status: e.status, notes: e.notes })
  const [busy, setBusy] = useState(false)
  const toast = useToast()
  const dirty = form.status !== e.status || form.notes !== e.notes

  async function run(fn, done) {
    setBusy(true)
    try { await fn(); toast(done); onSaved() } catch (err) { toast(err.message, true); setBusy(false) }
  }
  return (
    <Sheet title={e.name} onClose={() => { if (!dirty || confirm('Close without saving your changes?')) onClose() }}>
      <div className="mb-6 grid gap-3 sm:grid-cols-2">
        <a href={telHref(e.phone)} className="btn btn-primary"><Phone size={18} aria-hidden="true" />{e.phone}</a>
        <a href={`mailto:${encodeURIComponent(e.email).replace('%40', '@')}`} className="btn btn-quiet min-w-0"><Mail size={18} aria-hidden="true" className="shrink-0" /><span className="min-w-0 [overflow-wrap:anywhere]">{e.email}</span></a>
      </div>
      <p className="text-sm">Sent {when(e.created_at)}</p>
      {e.interest && <p className="mt-2">Interested in <strong className="text-ink">{e.interest}</strong></p>}
      <p className="my-5 whitespace-pre-wrap rounded-xl bg-mist p-4 text-ink [overflow-wrap:anywhere]">{e.message}</p>
      <form className="space-y-5" onSubmit={(ev) => { ev.preventDefault(); run(() => admin(`/enquiries/${e.id}`, { method: 'PUT', body: form }), 'Saved.') }}>
        <div><label className="label" htmlFor="status">Status</label><select id="status" className="field" value={form.status} onChange={(ev) => setForm({ ...form, status: ev.target.value })}>{STATUSES.map((s) => <option key={s}>{s}</option>)}</select></div>
        <div><label className="label" htmlFor="notes">Private notes</label><textarea id="notes" rows={4} maxLength={5000} className="field" value={form.notes} onChange={(ev) => setForm({ ...form, notes: ev.target.value })} /></div>
        <div className="flex gap-3">
          <button className="btn btn-primary flex-1" disabled={busy || !dirty}>Save</button>
          {canDelete && <button type="button" className="btn btn-quiet text-red-700" disabled={busy} onClick={() => confirm("Delete this enquiry? This can't be undone.") && run(() => admin(`/enquiries/${e.id}`, { method: 'DELETE' }), 'Deleted.')}>Delete</button>}
        </div>
      </form>
    </Sheet>
  )
}
