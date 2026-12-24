import { useState } from 'react'
import { ArrowDown, ArrowUp, Plus } from 'lucide-react'
import { Navigate, useParams } from 'react-router'
import { admin } from '../lib/adminApi'
import { money } from '../lib/format'
import { ServiceIcon } from '../lib/icons'
import Form, { Switch } from './Form'
import { COLLECTIONS } from './schemas'
import { initials, Loading, Page, Sheet, useLoad, useToast } from './ui'

export default function Collection() {
  const { name } = useParams()
  return COLLECTIONS[name] ? <List key={name} name={name} config={COLLECTIONS[name]} /> : <Navigate to="/admin/content" replace />
}

function List({ name, config }) {
  const { data, error, reload } = useLoad(`/c/${name}`)
  const { data: settings } = useLoad('/settings')
  const [open, setOpen] = useState(null) // row, or {} for a new one
  const [dirty, setDirty] = useState(false)
  const [moving, setMoving] = useState(false)
  const toast = useToast()

  const close = () => {
    if (dirty && !confirm('Close without saving your changes?')) return
    setDirty(false)
    setOpen(null)
  }
  async function save(body) {
    if (open.id) await admin(`/c/${name}/${open.id}`, { method: 'PUT', body: { ...body, updated_at: open.updated_at } })
    else await admin(`/c/${name}`, { method: 'POST', body })
    setOpen(null)
    toast(body.published ? 'Saved. The website is updated.' : 'Saved. Hidden from the website.')
    reload()
  }
  async function remove() {
    if (!confirm(`Delete "${open[config.title]}"? This can't be undone. To take it off the website for now, turn off "Show on the website" instead.`)) return
    try {
      await admin(`/c/${name}/${open.id}`, { method: 'DELETE' })
      setDirty(false)
      setOpen(null)
      toast('Deleted.')
    } catch (e) { toast(e.message, true) }
    reload()
  }
  async function publish(row, published) {
    const body = { ...Object.fromEntries(config.fields.map((f) => [f.name, row[f.name]])), published, updated_at: row.updated_at }
    try {
      await admin(`/c/${name}/${row.id}`, { method: 'PUT', body })
      toast(published ? 'Now live on the website.' : 'Hidden from the website.')
    } catch (e) { toast(e.message, true) }
    reload()
  }
  async function move(i, by) {
    const ids = data.map((r) => r.id)
    ;[ids[i], ids[i + by]] = [ids[i + by], ids[i]]
    setMoving(true)
    try { await admin(`/c/${name}/reorder`, { method: 'POST', body: { ids } }) } catch (e) { toast(e.message, true) }
    await reload()
    setMoving(false)
  }

  return (
    <Page title={config.label} action={<button className="btn btn-primary" onClick={() => setOpen({})}><Plus size={18} aria-hidden="true" />Add {config.one}</button>}>
      {!data ? <Loading error={error} reload={reload} /> : data.length === 0 ? (
        <p className="rounded-3xl bg-white p-8 text-lg">{config.empty || `Nothing here yet. Add your first ${config.one}.`}</p>
      ) : (
        <ul className="space-y-3">
          {data.map((row, i) => {
            const title = row[config.title]
            const image = row.image_url || row.photo_url
            return (
              <li key={row.id} className="group flex flex-wrap items-center gap-x-2 rounded-3xl bg-white p-2 transition-shadow hover:shadow-[0_16px_36px_-20px_rgb(7_22_48/0.45)] sm:flex-nowrap sm:pr-4">
                <button onClick={() => setOpen(row)} className="flex min-w-0 flex-1 basis-full items-center gap-4 rounded-2xl p-2 text-left sm:basis-auto">
                  {image ? <img src={image} alt="" className={`size-16 shrink-0 rounded-2xl object-cover ${row.published ? '' : 'grayscale'}`} />
                    : <span aria-hidden="true" className="hex grid h-14 w-12 shrink-0 place-items-center bg-mist font-display font-bold text-brand">{row.icon ? <ServiceIcon name={row.icon} size={20} /> : name === 'team_members' ? initials(title) : i + 1}</span>}
                  <span className="min-w-0 flex-1">
                    <span className={`line-clamp-2 text-lg font-semibold group-hover:text-brand ${row.published ? 'text-ink' : 'text-body'}`}>{title}</span>
                    <span className="line-clamp-1 text-sm">{row.role || row.summary || row.body || row.answer || row.tip || row.description || (row.features && `${row.features.length} features`)}</span>
                  </span>
                  {row.price != null && <span className="font-display text-xl font-bold tabular-nums text-ink">{money(row.price, settings?.site?.currency)}</span>}
                </button>
                <span className="ml-auto flex items-center gap-1 pb-1 pr-1 sm:pb-0 sm:pr-0">
                  <span className="mr-2 flex items-center gap-2 text-sm font-medium">{row.published ? 'Live' : 'Hidden'}
                    <Switch label={`Show ${title} on the website`} checked={row.published} onChange={(v) => publish(row, v)} /></span>
                  <button className="grid size-11 place-items-center rounded-xl hover:bg-mist disabled:opacity-30" disabled={i === 0 || moving} onClick={() => move(i, -1)} aria-label={`Move ${title} up`}><ArrowUp size={20} /></button>
                  <button className="grid size-11 place-items-center rounded-xl hover:bg-mist disabled:opacity-30" disabled={i === data.length - 1 || moving} onClick={() => move(i, 1)} aria-label={`Move ${title} down`}><ArrowDown size={20} /></button>
                </span>
              </li>
            )
          })}
        </ul>
      )}
      {open && (
        <Sheet title={open.id ? `Edit ${config.one}` : `Add ${config.one}`} onClose={close}>
          <Form fields={config.fields} item={open} isNew={!open.id} onSave={save} onDirty={setDirty}
            extra={open.id && <button type="button" onClick={remove} className="btn btn-quiet text-red-700">Delete</button>} />
        </Sheet>
      )}
    </Page>
  )
}
