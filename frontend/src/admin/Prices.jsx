import { useState } from 'react'
import { admin } from '../lib/adminApi'
import { COLLECTIONS } from './schemas'
import { Loading, Page, useLoad, useToast, useUnsaved } from './ui'

const PRICED = ['plans', 'services', 'products']
const text = (v) => (v == null ? '' : String(v))
const off = (e) => (e.price !== '' && Number(e.compare_at_price) > Number(e.price) ? Math.round((1 - e.price / e.compare_at_price) * 100) : 0)
const number = (v) => (v === '' ? null : Number(v))

/** Every price on the website on one screen, saved together. */
export default function Prices() {
  const lists = { plans: useLoad('/c/plans'), services: useLoad('/c/services'), products: useLoad('/c/products') }
  const { data: settings } = useLoad('/settings')
  const [edits, setEdits] = useState({}) // id -> {price, compare_at_price} as typed
  const [error, setError] = useState('')
  const [saving, setSaving] = useState(false)
  const toast = useToast()

  const ready = PRICED.every((k) => lists[k].data)
  const failed = PRICED.map((k) => lists[k]).find((l) => l.error && !l.data)
  const rows = ready ? PRICED.flatMap((k) => lists[k].data.map((r) => ({ ...r, collection: k }))) : []
  const current = (r) => edits[r.id] || { price: text(r.price), compare_at_price: text(r.compare_at_price) }
  const changed = rows.filter((r) => {
    const e = edits[r.id]
    return e && (number(e.price) !== r.price || number(e.compare_at_price) !== r.compare_at_price)
  })
  useUnsaved(changed.length > 0)

  function problem(r) {
    const { price, compare_at_price: was } = current(r)
    if (price === '' && r.collection !== 'services') return 'Enter a price.'
    if (was !== '' && (price === '' || Number(was) <= Number(price))) return 'The crossed-out price must be higher than the price.'
    return ''
  }
  const blocked = changed.some(problem)

  async function save(e) {
    e.preventDefault()
    setSaving(true)
    setError('')
    try {
      await admin('/prices', {
        method: 'PATCH',
        body: { changes: changed.map((r) => ({ collection: r.collection, id: r.id, price: number(edits[r.id].price), compare_at_price: number(edits[r.id].compare_at_price) })) },
      })
      await Promise.all(PRICED.map((k) => lists[k].reload()))
      setEdits({})
      toast('Prices saved. The website is updated.')
    } catch (err) {
      setError(Object.values(err.fields || {})[0] || err.message)
    } finally {
      setSaving(false)
    }
  }

  const input = (r, field, label) => (
    <label className="block min-w-0 flex-1 sm:w-36 sm:flex-none">
      <span className="mb-1 block text-sm">{label}<span className="sr-only"> for {r.name || r.title}</span></span>
      <input type="number" min="0" max="999999" step="0.01" inputMode="decimal" className="field tabular-nums" value={current(r)[field]}
        onChange={(e) => setEdits((s) => ({ ...s, [r.id]: { ...current(r), [field]: e.target.value } }))} />
    </label>
  )

  return (
    <Page title="Prices">
      {!ready ? <Loading error={failed?.error} reload={() => PRICED.forEach((k) => lists[k].reload())} /> : (
        <form onSubmit={save}>
          <p className="mb-6">Amounts are in {settings?.site?.currency || 'USD'}. A service with no price shows none on the website.</p>
          {PRICED.filter((k) => lists[k].data.length).map((k) => (
            <section key={k} className="mb-8">
              <h2 className="mb-3 text-lg font-bold">{COLLECTIONS[k].label}</h2>
              <ul className="divide-y divide-line overflow-hidden rounded-3xl bg-white">
                {rows.filter((r) => r.collection === k).map((r) => (
                  <li key={r.id} className={`flex flex-wrap items-end gap-3 px-5 py-4 ${changed.includes(r) ? 'bg-sun/15' : ''}`}>
                    <span className="w-full font-semibold text-ink sm:w-auto sm:flex-1 sm:self-center">{r.name || r.title}
                      {r.price_unit && <span className="font-normal text-body"> per {r.price_unit}</span>}
                      {!r.published && <span className="font-normal text-body"> (hidden)</span>}
                      {off(current(r)) > 0 && <span className="ml-2.5 rounded-lg bg-sun px-2 py-1 text-sm">{off(current(r))}% off</span>}</span>
                    {input(r, 'price', 'Price')}{input(r, 'compare_at_price', 'Crossed out')}
                    {changed.includes(r) && problem(r) && <p role="alert" className="w-full text-sm font-medium text-red-700">{problem(r)}</p>}
                  </li>
                ))}
              </ul>
            </section>
          ))}
          {changed.length > 0 && <div className="sticky bottom-20 rounded-3xl bg-ink p-3 shadow-xl shadow-ink/30 lg:bottom-4">
            {error && <p role="alert" className="mb-3 rounded-xl bg-red-50 p-3 text-red-800">{error}</p>}
            <div className="flex gap-3">
              <button className="btn btn-primary flex-1" disabled={blocked || saving}>
                {saving ? 'Saving…' : `Save ${changed.length} ${changed.length === 1 ? 'change' : 'changes'}`}
              </button>
              <button type="button" className="btn btn-quiet" onClick={() => setEdits({})}>Undo</button>
            </div>
          </div>}
        </form>
      )}
    </Page>
  )
}
