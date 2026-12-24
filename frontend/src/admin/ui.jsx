import { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react'
import { X } from 'lucide-react'
import { admin } from '../lib/adminApi'

const Toast = createContext(() => {})
export const useToast = () => useContext(Toast)

export function ToastProvider({ children }) {
  const [msg, setMsg] = useState(null)
  const timer = useRef()
  const show = useCallback((text, bad = false) => {
    clearTimeout(timer.current)
    setMsg({ text, bad })
    timer.current = setTimeout(() => setMsg(null), bad ? 8000 : 3500)
  }, [])
  return (
    <Toast value={show}>
      {children}
      <div role="status" aria-live="polite" className="pointer-events-none fixed inset-x-4 top-4 z-60 flex justify-center">
        {msg && <p className={`rounded-xl px-5 py-3 font-medium text-white shadow-lg ${msg.bad ? 'bg-red-700' : 'bg-ink'}`}>{msg.text}</p>}
      </div>
    </Toast>
  )
}

export function useLoad(path) {
  const [state, setState] = useState({ path: null, data: null, error: null })
  const latest = useRef(0)
  const reload = useCallback(async () => {
    const run = ++latest.current
    try {
      const data = await admin(path)
      if (run === latest.current) setState({ path, data, error: null })
    } catch (error) {
      if (run === latest.current) setState((s) => ({ path, data: s.path === path ? s.data : null, error }))
    }
  }, [path])
  useEffect(() => { reload() }, [reload])
  const current = state.path === path
  return { data: current ? state.data : null, error: current ? state.error : null, reload }
}

export function Page({ title, action, children }) {
  return (
    <>
      <div className="mb-7 flex min-h-12 flex-wrap items-center justify-between gap-3">
        <h1 className="text-3xl font-extrabold tracking-tight sm:text-4xl">{title}</h1>{action}
      </div>
      {children}
    </>
  )
}

export function Loading({ error, reload }) {
  if (!error) {
    return (
      <div role="status" className="space-y-3"><span className="sr-only">Loading…</span>
        {[0, 1, 2, 3].map((i) => <div key={i} className="h-18 animate-pulse rounded-2xl bg-white" style={{ animationDelay: `${i * 120}ms` }} />)}
      </div>
    )
  }
  return (
    <div role="alert" className="rounded-2xl border border-line bg-white p-6">
      <p className="mb-4">{error.message}</p><button className="btn btn-quiet" onClick={reload}>Try again</button>
    </div>
  )
}

/** Full-height sheet on phones, side panel on larger screens. */
export function Sheet({ title, onClose, children }) {
  const ref = useRef(null)
  useEffect(() => { ref.current.showModal() }, [])
  return (
    <dialog ref={ref} aria-label={title} onCancel={(e) => { e.preventDefault(); onClose() }}
      className="slide fixed inset-y-0 left-auto right-0 m-0 h-dvh max-h-none w-full max-w-xl overflow-y-auto bg-white text-body backdrop:bg-night/60 backdrop:backdrop-blur-xs sm:rounded-l-3xl">
      <div className="sticky top-0 z-10 flex items-center justify-between gap-3 border-b border-line bg-white px-5 py-3">
        <h2 className="min-w-0 truncate text-2xl font-bold tracking-tight">{title}</h2>
        <button type="button" aria-label="Close" className="grid size-12 shrink-0 place-items-center rounded-xl bg-mist text-ink hover:text-brand" onClick={onClose}><X size={22} aria-hidden="true" /></button>
      </div>
      <div className="p-5">{children}</div>
    </dialog>
  )
}

/** Warns before the browser tab closes with unsaved edits. */
export function useUnsaved(dirty) {
  useEffect(() => {
    if (!dirty) return
    const warn = (e) => e.preventDefault()
    window.addEventListener('beforeunload', warn)
    return () => window.removeEventListener('beforeunload', warn)
  }, [dirty])
}

export const initials = (name) => name.trim().split(/\s+/).slice(0, 2).map((w) => w[0]).join('').toUpperCase()
export function Avatar({ name, src }) {
  return src
    ? <img src={src} alt="" className="hex h-12 w-10.5 shrink-0 object-cover" />
    : <span aria-hidden="true" className="hex grid h-12 w-10.5 shrink-0 place-items-center bg-linear-to-br from-brand to-sky text-sm font-bold text-white">{initials(name)}</span>
}

const TONES = { New: 'bg-brand text-white', Contacted: 'bg-sun text-ink', Closed: 'bg-line text-ink' }
export const Status = ({ children }) => <span className={`rounded-lg px-2.5 py-1 text-sm font-semibold ${TONES[children]}`}>{children}</span>
