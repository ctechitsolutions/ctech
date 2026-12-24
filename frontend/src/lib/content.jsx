import { createContext, useContext, useEffect, useState } from 'react'
import { fetchContent } from './api'

const Ctx = createContext(null)
export const useContent = () => useContext(Ctx)

/** Starts from the content baked into the page, then swaps in whatever the admin panel holds now. */
export function ContentProvider({ initial, children }) {
  const [content, setContent] = useState(initial)
  const [failed, setFailed] = useState(false)

  useEffect(() => {
    let live = true
    let checked = 0
    const refresh = async () => {
      if (document.visibilityState !== 'visible' || Date.now() - checked < 30_000) return
      checked = Date.now()
      try {
        const fresh = await fetchContent()
        if (!live) return
        setFailed(false)
        setContent((old) => (JSON.stringify(old) === JSON.stringify(fresh) ? old : fresh))
      } catch {
        checked = 0
        if (live) setFailed(true)
      }
    }
    refresh()
    document.addEventListener('visibilitychange', refresh)
    return () => { live = false; document.removeEventListener('visibilitychange', refresh) }
  }, [])

  if (!content) {
    return (
      <div className="grid min-h-dvh place-items-center p-6 text-center" role="status">
        {failed ? (
          <div>
            <p className="mb-4">The page couldn't load. Check your connection.</p>
            <button className="btn btn-primary" onClick={() => location.reload()}>Try again</button>
          </div>
        ) : 'Loading…'}
      </div>
    )
  }
  return <Ctx value={content}>{children}</Ctx>
}
