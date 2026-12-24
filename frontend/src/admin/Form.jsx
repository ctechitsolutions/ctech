import { useId, useState } from 'react'
import { Plus, Trash2, Upload } from 'lucide-react'
import { admin } from '../lib/adminApi'
import { useUnsaved } from './ui'

const slugify = (s) => s.toLowerCase().replace(/&/g, ' and ').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 80)

// The form edits plain strings; these convert to and from what the API stores.
function toForm(fields, item) {
  return Object.fromEntries(fields.map((f) => {
    const v = item?.[f.name] ?? f.default
    if (f.type === 'lines') return [f.name, (v || []).join('\n')]
    if (f.type === 'toggle') return [f.name, Boolean(v)]
    if (f.type === 'group') return [f.name, (v || []).map((x) => toForm(f.fields, x))]
    return [f.name, v == null ? '' : String(v)]
  }))
}
function fromForm(fields, form) {
  return Object.fromEntries(fields.map((f) => {
    const v = form[f.name]
    if (f.type === 'lines') return [f.name, v.split('\n').map((s) => s.trim()).filter(Boolean)]
    if (f.type === 'money' || f.type === 'number') return [f.name, v === '' ? null : Number(v)]
    if (f.type === 'group') return [f.name, v.map((x) => fromForm(f.fields, x))]
    return [f.name, v]
  }))
}

export default function Form({ fields, item, isNew, onSave, onDirty, extra }) {
  const [start, setStart] = useState(() => toForm(fields, item))
  const [form, setForm] = useState(start)
  const [slugTouched, setSlugTouched] = useState(!isNew)
  const [error, setError] = useState(null)
  const [saving, setSaving] = useState(false)
  const dirty = JSON.stringify(form) !== JSON.stringify(start)
  useUnsaved(dirty)

  const set = (name, value) => {
    onDirty?.(true)
    if (name === 'slug') setSlugTouched(true)
    setForm((f) => {
      const next = { ...f, [name]: value }
      const slug = fields.find((x) => x.type === 'slug')
      if (slug && slug.from === name && !slugTouched) next.slug = slugify(value)
      return next
    })
  }

  async function submit(e) {
    e.preventDefault()
    setSaving(true)
    setError(null)
    try {
      await onSave(fromForm(fields, form))
      setStart(form)
      onDirty?.(false)
    } catch (err) {
      setError(err)
    } finally {
      setSaving(false)
    }
  }

  return (
    <form onSubmit={submit} className="space-y-5">
      {fields.map((f) => <Field key={f.name} field={f} value={form[f.name]} onChange={(v) => set(f.name, v)} errors={error?.fields || {}} path={f.name} />)}
      <div className="sticky bottom-0 -mx-5 border-t border-line bg-white px-5 py-4">
        {error && <p role="alert" className="mb-3 rounded-xl bg-red-50 p-3 text-red-800">{error.fields?.[''] || error.message}</p>}
        <div className="flex gap-3">
          <button className="btn btn-primary flex-1" disabled={saving || (!dirty && !isNew)}>{saving ? 'Saving…' : dirty || isNew ? 'Save' : 'Saved'}</button>
          {extra}
        </div>
      </div>
    </form>
  )
}

function Field({ field: f, value, onChange, errors, path }) {
  const id = useId()
  const error = errors[path] || (f.type === 'lines' && Object.entries(errors).find(([k]) => k.startsWith(`${path}.`))?.[1])
  const common = {
    id, value, required: f.required, className: 'field', onChange: (e) => onChange(e.target.value),
    'aria-invalid': error ? true : undefined, 'aria-describedby': `${id}-help`,
  }
  if (f.type === 'toggle') {
    return (
      <label className="flex min-h-12 cursor-pointer items-center justify-between gap-4 rounded-xl border border-line px-4 font-semibold text-ink">
        {f.label}<Switch checked={value} onChange={onChange} />
      </label>
    )
  }
  if (f.type === 'group') {
    return (
      <fieldset>
        <legend className="label">{f.label}</legend>
        <div className="space-y-3">
          {value.map((row, i) => (
            <div key={i} className="space-y-3 rounded-xl border border-line p-4">
              {f.fields.map((sub) => <Field key={sub.name} field={sub} value={row[sub.name]} errors={errors} path={`${path}.${i}.${sub.name}`}
                onChange={(v) => onChange(value.map((r, j) => (j === i ? { ...r, [sub.name]: v } : r)))} />)}
              <button type="button" className="btn btn-quiet" onClick={() => onChange(value.filter((_, j) => j !== i))}><Trash2 size={18} aria-hidden="true" />Remove {f.one}</button>
            </div>
          ))}
          <button type="button" className="btn btn-quiet" onClick={() => onChange([...value, toForm(f.fields)])}><Plus size={18} aria-hidden="true" />Add {f.one}</button>
        </div>
      </fieldset>
    )
  }
  return (
    <div>
      <label htmlFor={id} className="label">{f.label}</label>
      {(f.type === 'textarea' || f.type === 'lines') && <textarea {...common} rows={f.rows || 5} />}
      {f.type === 'select' && <select {...common}>{f.options.map((o) => <option key={o}>{o}</option>)}</select>}
      {f.type === 'money' && <input {...common} type="number" min="0" max="999999" step="0.01" inputMode="decimal" />}
      {f.type === 'number' && <input {...common} type="number" min="1" step="1" inputMode="numeric" />}
      {(f.type === 'text' || f.type === 'slug') && <input {...common} type="text" autoCapitalize={f.type === 'slug' ? 'none' : undefined} />}
      {f.type === 'image' && <ImageField id={id} value={value} onChange={onChange} />}
      <p id={`${id}-help`} className="mt-1.5 text-sm">{error ? <span className="font-medium text-red-700">{error}</span> : f.help}</p>
    </div>
  )
}

export function Switch({ checked, onChange, label }) {
  return (
    <span className="relative inline-flex h-8 w-14 shrink-0">
      <input type="checkbox" role="switch" aria-label={label} checked={checked} onChange={(e) => onChange(e.target.checked)} className="peer absolute inset-0 z-10 size-full cursor-pointer opacity-0" />
      <span className="absolute inset-0 rounded-full bg-[#8ea3bc] transition-colors peer-checked:bg-brand peer-focus-visible:outline-3 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-sky" />
      <span className="absolute left-1 top-1 size-6 rounded-full bg-white transition-transform peer-checked:translate-x-6" />
    </span>
  )
}

function ImageField({ id, value, onChange }) {
  const [state, setState] = useState({ busy: false, error: '' })
  async function upload(e) {
    const file = e.target.files[0]
    e.target.value = ''
    if (!file) return
    setState({ busy: true, error: '' })
    const body = new FormData()
    body.append('file', file)
    try {
      onChange((await admin('/media', { method: 'POST', body })).url)
      setState({ busy: false, error: '' })
    } catch (err) {
      setState({ busy: false, error: err.message })
    }
  }
  return (
    <div className="flex flex-wrap items-center gap-3">
      {value && <img src={value} alt="Current" className="h-20 max-w-40 rounded-lg border border-line bg-white object-contain" />}
      <label className="btn btn-quiet cursor-pointer has-focus-visible:outline-3 has-focus-visible:outline-sky">
        <Upload size={18} aria-hidden="true" />{state.busy ? 'Uploading…' : value ? 'Replace' : 'Upload'}
        <input id={id} type="file" accept="image/jpeg,image/png,image/webp" className="sr-only" onChange={upload} disabled={state.busy} />
      </label>
      {value && <button type="button" className="btn btn-quiet" onClick={() => onChange('')}>Remove</button>}
      {state.error && <p role="alert" className="w-full text-sm font-medium text-red-700">{state.error}</p>}
    </div>
  )
}
