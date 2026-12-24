import { Fragment, useCallback, useEffect, useRef, useState } from 'react'
import {
  BadgeDollarSign, BookOpen, Briefcase, CircleQuestionMark, ExternalLink, Heading, Heart, House, Image, Inbox, KeyRound, Layers,
  ListOrdered, LogOut, Megaphone, Menu, MessagesSquare, Package, PanelsTopLeft, Phone, Search, Users,
} from 'lucide-react'
import { Link, Navigate, NavLink, Route, Routes, useLocation, useNavigate } from 'react-router'
import HexField from '../components/HexField'
import { admin, setOnExpired } from '../lib/adminApi'
import { signIn, signOut } from '../lib/auth'
import Collection from './Collection'
import Enquiries from './Enquiries'
import Prices from './Prices'
import { COLLECTIONS, SETTINGS } from './schemas'
import Settings from './Settings'
import Staff from './Staff'
import { Avatar, Loading, Page, Status, ToastProvider, useLoad } from './ui'

export default function Admin() {
  const [user, setUser] = useState(undefined) // undefined = checking, null = signed out
  const [error, setError] = useState(null)

  const check = useCallback(async () => {
    setError(null)
    try {
      setUser(await admin('/me'))
    } catch (e) {
      if (e.status === 401) setUser(null)
      else setError(e)
    }
  }, [])

  useEffect(() => {
    document.title = 'Admin | CS-Tech'
    setOnExpired(() => setUser(null))
    check()
  }, [check])

  const leave = async () => { await signOut(); setError(null); setUser(null) }

  if (error) {
    return (
      <div className="mx-auto max-w-md p-6 pt-20"><Loading error={error} reload={check} />
        <button className="btn btn-quiet mt-4" onClick={leave}>Sign out</button></div>
    )
  }
  if (user === undefined) return <p role="status" className="p-8">Loading…</p>
  if (!user) return <Login onDone={check} />
  return <ToastProvider><Shell user={user} onLeave={leave} /></ToastProvider>
}

function Login({ onDone }) {
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  async function submit(e) {
    e.preventDefault()
    const data = new FormData(e.target)
    setBusy(true)
    setError('')
    try {
      await signIn(data.get('email'), data.get('password'))
      await onDone()
    } catch (err) {
      setError(err.message)
      setBusy(false)
    }
  }
  return (
    <main className="dark-area relative grid min-h-dvh place-items-center overflow-clip p-5">
      <div aria-hidden="true" className="absolute inset-0 bg-[radial-gradient(50rem_40rem_at_50%_50%,#12419c,transparent_70%)]" />
      <HexField />
      <form onSubmit={submit} className="relative w-full max-w-md space-y-5 rounded-3xl bg-white p-6 text-body shadow-2xl shadow-black/50 sm:p-10">
        <img src="/img/logo.webp" alt="CS-Tech" width="520" height="147" className="h-14 w-auto" />
        <p role="heading" aria-level="1" className="font-display text-3xl font-extrabold tracking-tight text-ink">Staff sign in</p>
        <div><label className="label" htmlFor="email">Email</label><input id="email" name="email" type="email" required autoComplete="username" className="field" /></div>
        <div><label className="label" htmlFor="password">Password</label><input id="password" name="password" type="password" required autoComplete="current-password" className="field" /></div>
        {error && <p role="alert" className="rounded-xl bg-red-50 p-3 text-red-800">{error}</p>}
        <button className="btn btn-primary w-full" disabled={busy}>{busy ? 'Signing in…' : 'Sign in'}</button>
      </form>
    </main>
  )
}

const TABS = [['/admin', 'Home', House], ['/admin/enquiries', 'Enquiries', Inbox], ['/admin/prices', 'Prices', BadgeDollarSign], ['/admin/content', 'Content', PanelsTopLeft], ['/admin/more', 'More', Menu]]
const ICONS = {
  services: Briefcase, plans: Layers, products: Package, faqs: CircleQuestionMark, company_values: Heart, team_members: Users, steps: ListOrdered, interview_questions: MessagesSquare,
  hero: Image, about: BookOpen, contact: Phone, headings: Heading, site: Megaphone, seo: Search,
}
const MENU = [
  ['', TABS.slice(0, 3)],
  ['Lists', Object.entries(COLLECTIONS).map(([k, c]) => [`/admin/content/${k}`, c.label, ICONS[k]])],
  ['Page text', Object.entries(SETTINGS).map(([k, c]) => [`/admin/settings/${k}`, c.label, ICONS[k]])],
]
const STAFF = ['Access', [['/admin/staff', 'Staff', KeyRound]]]

function Shell({ user, onLeave }) {
  const { pathname } = useLocation()
  const [finding, setFinding] = useState(false)
  useEffect(() => { window.scrollTo(0, 0) }, [pathname]) // braces matter: scrollTo can return a value
  useEffect(() => {
    const key = (e) => { if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k' && !document.querySelector('dialog[open]')) { e.preventDefault(); setFinding(true) } }
    window.addEventListener('keydown', key)
    return () => window.removeEventListener('keydown', key)
  }, [])
  const isAdmin = user.role === 'admin'
  const menu = isAdmin ? [...MENU, STAFF] : MENU
  const side = ({ isActive }) => `flex min-h-11 items-center gap-3 rounded-xl px-3 font-medium transition-colors ${isActive ? 'bg-brand text-white' : 'text-haze hover:bg-white/10 hover:text-white'}`
  return (
    <div className="min-h-dvh bg-mist lg:grid lg:grid-cols-[17rem_1fr]">
      <aside className="sticky top-0 hidden h-dvh flex-col bg-night lg:flex">
        <div className="m-4 rounded-2xl bg-white px-4 py-3"><img src="/img/logo.webp" alt="CS-Tech admin" width="520" height="147" className="h-10 w-auto" /></div>
        <nav aria-label="Admin" className="flex-1 space-y-0.5 overflow-y-auto px-4 pb-4 [scrollbar-color:#24407a_transparent] [scrollbar-width:thin]">
          {menu.map(([title, items]) => (
            <Fragment key={title}>
              {title && <p className="px-3 pb-1 pt-5 text-sm text-[#8fa9c7]">{title}</p>}
              {items.map(([to, label, Icon]) => <NavLink key={to} to={to} end={to === '/admin'} className={side}><Icon size={19} aria-hidden="true" className="shrink-0" />{label}</NavLink>)}
            </Fragment>
          ))}
        </nav>
        <div className="flex items-center gap-3 border-t border-white/10 p-4">
          <Avatar name={user.email} />
          <p className="min-w-0 flex-1 text-sm"><span className="block truncate font-medium text-white">{user.email}</span><span className="capitalize text-haze">{user.role}</span></p>
          <button onClick={onLeave} aria-label="Sign out" title="Sign out" className="grid size-11 shrink-0 place-items-center rounded-xl text-haze hover:bg-white/10 hover:text-white"><LogOut size={20} aria-hidden="true" /></button>
        </div>
      </aside>
      <div className="min-w-0">
        <div className="sticky top-0 z-20 flex items-center gap-3 bg-mist/90 px-4 py-3 backdrop-blur sm:px-8">
          <img src="/img/icon-192.png" alt="" width="192" height="192" className="size-10 lg:hidden" />
          <button onClick={() => setFinding(true)} className="flex min-h-12 min-w-0 flex-1 items-center gap-3 rounded-2xl bg-white px-4 text-left hover:text-brand sm:max-w-md">
            <Search size={19} aria-hidden="true" className="shrink-0" /><span className="flex-1 truncate">What do you want to change?</span><kbd className="hidden rounded-md bg-mist px-2 py-0.5 font-sans text-sm lg:block">Ctrl K</kbd>
          </button>
          <a href="/" target="_blank" className="btn btn-quiet ml-auto border-transparent max-sm:size-12 max-sm:p-0"><ExternalLink size={19} aria-hidden="true" /><span className="max-sm:sr-only">View website</span></a>
        </div>
        <main className="mx-auto w-full max-w-6xl px-4 pb-32 pt-5 sm:px-8 lg:pb-16 lg:pt-7">
          <Routes>
            <Route index element={<Dashboard />} />
            <Route path="enquiries" element={<Enquiries canDelete={isAdmin} />} />
            <Route path="prices" element={<Prices />} />
            <Route path="content" element={<ContentMenu />} />
            <Route path="content/:name" element={<Collection />} />
            <Route path="settings/:name" element={<Settings />} />
            {isAdmin && <Route path="staff" element={<Staff me={user} />} />}
            <Route path="more" element={<More user={user} onLeave={onLeave} />} />
            <Route path="*" element={<Navigate to="/admin" replace />} />
          </Routes>
        </main>
      </div>
      <nav aria-label="Admin" className="fixed inset-x-0 bottom-0 z-30 border-t border-line bg-white pb-[env(safe-area-inset-bottom)] lg:hidden">
        <div className="mx-auto flex max-w-xl px-1">
          {TABS.map(([to, label, Icon]) => (
            <NavLink key={to} to={to} end={to === '/admin'} className={({ isActive }) => {
              const on = isActive || (to === '/admin/content' && pathname.startsWith('/admin/settings')) || (to === '/admin/more' && pathname === '/admin/staff')
              return `group flex min-h-17 flex-1 flex-col items-center justify-center gap-1 text-xs font-medium ${on ? 'on text-brand' : 'text-body'}`
            }}><span className="grid h-8 w-13 place-items-center rounded-full transition-colors group-[.on]:bg-brand group-[.on]:text-white"><Icon size={21} aria-hidden="true" /></span>{label}</NavLink>
          ))}
        </div>
      </nav>
      {finding && <Finder items={menu.flatMap(([, items]) => items)} onClose={() => setFinding(false)} />}
    </div>
  )
}

/** Type a few letters to jump to any screen, including by the fields on it. */
function Finder({ items, onClose }) {
  const ref = useRef(null)
  const go = useNavigate()
  const [text, setText] = useState('')
  const [at, setAt] = useState(0)
  useEffect(() => { ref.current.showModal() }, [])
  const words = text.toLowerCase().split(/\s+/).filter(Boolean)
  const all = items.map(([to, label, Icon]) => {
    const name = to.split('/').pop()
    const fields = (to.includes('/content/') ? COLLECTIONS[name] : SETTINGS[name])?.fields.map((f) => f.label) || []
    return { to, label, Icon, fields }
  })
  const found = all.filter((x) => words.every((w) => [x.label, ...x.fields].join(' ').toLowerCase().includes(w)))
  const open = (x) => { if (x) { onClose(); go(x.to) } }
  const keys = (e) => {
    if (e.key === 'ArrowDown') { e.preventDefault(); setAt((i) => Math.min(i + 1, found.length - 1)) }
    if (e.key === 'ArrowUp') { e.preventDefault(); setAt((i) => Math.max(i - 1, 0)) }
    if (e.key === 'Enter') { e.preventDefault(); open(found[at]) }
  }
  return (
    <dialog ref={ref} aria-label="Find a screen" onClose={onClose} onClick={(e) => e.target === ref.current && onClose()}
      className="mx-auto mt-[10dvh] w-[calc(100%-2rem)] max-w-xl overflow-hidden rounded-3xl bg-white text-body shadow-2xl backdrop:bg-night/60 backdrop:backdrop-blur-xs">
      <div className="flex items-center gap-3 border-b border-line px-5">
        <Search size={22} aria-hidden="true" className="shrink-0 text-brand" />
        <input autoFocus value={text} onChange={(e) => { setText(e.target.value); setAt(0) }} onKeyDown={keys} role="combobox" aria-expanded="true" aria-controls="found" aria-activedescendant={found[at] ? `found-${at}` : undefined}
          aria-label="Find a screen" placeholder="Try phone, logo or headline" className="min-h-16 w-full min-w-0 bg-transparent text-lg text-ink outline-none placeholder:text-[#6b7f98]" />
        <button onClick={onClose} className="min-h-11 rounded-lg px-2 font-semibold text-brand">Close</button>
      </div>
      <ul id="found" role="listbox" aria-label="Screens" className="max-h-[55dvh] overflow-y-auto p-2">
        {found.map((x, i) => {
          const field = words.length && !words.every((w) => x.label.toLowerCase().includes(w)) && x.fields.find((f) => words.some((w) => f.toLowerCase().includes(w)))
          return (
            <li key={x.to} id={`found-${i}`} role="option" aria-selected={i === at} onClick={() => open(x)} onPointerMove={() => setAt(i)}
              className={`flex min-h-13 cursor-pointer items-center gap-3 rounded-2xl px-4 font-medium ${i === at ? 'bg-mist text-brand' : 'text-ink'}`}>
              <x.Icon size={20} aria-hidden="true" className="shrink-0" />{x.label}{field && <span className="ml-auto truncate text-sm font-normal text-body">{field}</span>}
            </li>
          )
        })}
        {!found.length && <li className="p-5">Nothing matches. Try another word.</li>}
      </ul>
    </dialog>
  )
}

function Tiles({ items }) {
  return (
    <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3 xl:grid-cols-4">
      {items.map(([to, label, Icon, count]) => (
        <li key={to}>
          <Link to={to} className="lift group flex h-full min-h-34 flex-col justify-between rounded-3xl bg-white p-5 font-semibold text-ink hover:text-brand hover:shadow-[0_20px_40px_-22px_rgb(7_22_48/0.5)]">
            <span className="flex items-start justify-between">
              <span className="hex grid h-12 w-10.5 place-items-center bg-mist text-brand transition-colors group-hover:bg-brand group-hover:text-white"><Icon size={20} aria-hidden="true" /></span>
              {count != null && <span className="font-display text-3xl font-bold tabular-nums">{count}</span>}
            </span>{label}
          </Link>
        </li>
      ))}
    </ul>
  )
}

function Dashboard() {
  const { data, error, reload } = useLoad('/summary')
  if (!data) return <Page title="Home"><Loading error={error} reload={reload} /></Page>
  const fresh = data.enquiries.New
  return (
    <div className="space-y-8">
      <section className="dark-area relative overflow-clip rounded-3xl">
        <div aria-hidden="true" className="absolute inset-0 bg-[radial-gradient(36rem_24rem_at_85%_40%,#12419c,transparent_70%)]" />
        <HexField />
        <div aria-hidden="true" className="absolute inset-0 bg-linear-to-r from-night via-night/75 to-transparent max-sm:to-night/60" />
        <div className="relative p-6 sm:p-10">
          <h1 className="max-w-xl text-4xl font-extrabold leading-none tracking-tight sm:text-5xl">{fresh === 0 ? 'You are all caught up' : `${fresh} new ${fresh === 1 ? 'enquiry' : 'enquiries'} waiting`}</h1>
          <div className="mt-7 flex flex-wrap gap-3">
            <Link to="/admin/enquiries" className="btn btn-sun max-sm:w-full">Open enquiries</Link>
            <Link to="/admin/prices" className="btn btn-ghost max-sm:w-full">Change prices</Link>
          </div>
        </div>
      </section>
      <section aria-labelledby="recent" className="rounded-3xl bg-white p-5 sm:p-7">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
          <h2 id="recent" className="text-2xl font-bold tracking-tight">Latest enquiries</h2>
          <p className="text-sm">{data.enquiries.Contacted} contacted, {data.enquiries.Closed} closed</p>
        </div>
        {data.recent.length === 0 ? <p>Messages from the contact form appear here.</p> : (
          <ul className="divide-y divide-line">
            {data.recent.map((e) => (
              <li key={e.id} className="flex items-center gap-4 py-3">
                <Avatar name={e.name} />
                <span className="min-w-0 flex-1"><strong className="block truncate text-ink">{e.name}</strong><span className="block truncate text-sm">{e.interest || e.message}</span></span>
                <Status>{e.status}</Status>
              </li>
            ))}
          </ul>
        )}
      </section>
      <section>
        <h2 className="mb-4 text-2xl font-bold tracking-tight">Shown on the website now</h2>
        <Tiles items={Object.entries(COLLECTIONS).map(([k, c]) => [`/admin/content/${k}`, c.label, ICONS[k], data[k]])} />
      </section>
    </div>
  )
}

function ContentMenu() {
  return (
    <Page title="Content">
      {MENU.slice(1).map(([title, items]) => <section key={title} className="mb-9"><h2 className="mb-4 text-xl font-bold">{title}</h2><Tiles items={items} /></section>)}
    </Page>
  )
}

function More({ user, onLeave }) {
  return (
    <Page title="More">
      <p className="mb-4 [overflow-wrap:anywhere]">Signed in as <strong className="text-ink">{user.email}</strong></p>
      <div className="flex flex-col gap-3">
        {user.role === 'admin' && <Link to="/admin/staff" className="btn btn-quiet">Staff logins</Link>}
        <a href="/" target="_blank" className="btn btn-quiet"><ExternalLink size={18} aria-hidden="true" />View website</a>
        <button className="btn btn-quiet" onClick={onLeave}><LogOut size={18} aria-hidden="true" />Sign out</button>
      </div>
    </Page>
  )
}
