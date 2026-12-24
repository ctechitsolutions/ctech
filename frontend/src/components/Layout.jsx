import { useEffect, useRef } from 'react'
import { BadgeDollarSign, Briefcase, CalendarCheck, House, Mail, MapPin, Phone, Users } from 'lucide-react'
import { Link, NavLink, Outlet, useLocation } from 'react-router'
import { useContent } from '../lib/content'
import { telHref } from '../lib/format'
import { applyHead, headFor } from '../lib/head'
import Header from './Header'

const LINKS = [['/', 'Home'], ['/services', 'Services'], ['/pricing', 'Pricing'], ['/about', 'About'], ['/contact', 'Contact']]

export default function Layout() {
  const content = useContent()
  const { pathname, hash } = useLocation()
  const first = useRef(true)

  useEffect(() => { applyHead(headFor(pathname, content)) }, [pathname, content])
  useEffect(() => {
    if (hash) document.getElementById(hash.slice(1))?.scrollIntoView()
    else if (!first.current) window.scrollTo({ top: 0, behavior: 'instant' })
    first.current = false
  }, [pathname, hash])

  return (
    <div className="pb-[calc(5rem+env(safe-area-inset-bottom))] lg:pb-0">
      <a href="#main" className="sr-only z-50 rounded-lg bg-ink px-4 py-3 text-white focus:not-sr-only focus:fixed focus:left-3 focus:top-3">Skip to content</a>
      <Announcement />
      <Header />
      <main id="main" tabIndex={-1} className="outline-none"><Outlet /></main>
      <Footer />
      <TabBar />
    </div>
  )
}

function Announcement() {
  const { site } = useContent().settings
  if (!site.announcement) return null
  return (
    <p className="bg-brand px-5 py-2.5 text-center text-sm font-medium text-white">
      {site.announcement_link
        ? <a href={site.announcement_link} className="underline underline-offset-4">{site.announcement}</a>
        : site.announcement}
    </p>
  )
}

function TabBar() {
  const tab = ({ isActive }) =>
    `flex min-h-14 flex-1 flex-col items-center justify-center gap-1 text-xs font-medium ${isActive ? 'text-brand' : 'text-body'}`
  return (
    <nav aria-label="Quick links" className="fixed inset-x-0 bottom-0 z-30 border-t border-line bg-white pb-[env(safe-area-inset-bottom)] lg:hidden">
      <div className="mx-auto flex h-18 max-w-xl items-center px-2">
        <NavLink to="/" end className={tab}><House size={22} aria-hidden="true" />Home</NavLink>
        <NavLink to="/services" className={tab}><Briefcase size={22} aria-hidden="true" />Services</NavLink>
        <NavLink to="/contact" className="flex flex-1 flex-col items-center gap-1 text-xs font-semibold text-ink">
          <span className="-mt-8 grid size-15 place-items-center rounded-full border-4 border-white bg-brand text-white"><CalendarCheck size={24} aria-hidden="true" /></span>
          Consult
        </NavLink>
        <NavLink to="/pricing" className={tab}><BadgeDollarSign size={22} aria-hidden="true" />Pricing</NavLink>
        <NavLink to="/about" className={tab}><Users size={22} aria-hidden="true" />About</NavLink>
      </div>
    </nav>
  )
}

function Footer() {
  const { services, settings: { site, contact } } = useContent()
  const link = 'inline-block py-1.5 text-[#c3d5ea] hover:text-white hover:underline'
  return (
    <footer className="bg-night text-[#c3d5ea]">
      <div className="wrap grid gap-10 py-14 sm:grid-cols-2 lg:grid-cols-[1.4fr_1fr_1fr_1.4fr]">
        <div>
          <p className="font-display text-2xl font-bold text-white">{site.name}</p>
          {site.tagline && <p className="mt-2">{site.tagline}</p>}
        </div>
        <nav aria-label="Pages">
          <ul>{LINKS.map(([to, label]) => <li key={to}><Link to={to} className={link}>{label}</Link></li>)}</ul>
        </nav>
        <nav aria-label="Services">
          <ul>{services.map((s) => <li key={s.id || s.slug}><Link to={`/services/${s.slug}`} className={link}>{s.title}</Link></li>)}</ul>
        </nav>
        <address className="not-italic"><ContactList contact={contact} linkClass={link} /></address>
      </div>
      <div className="wrap"><p className="border-t border-white/15 py-6 text-sm">© {site.name}. All rights reserved.</p></div>
    </footer>
  )
}

export function ContactList({ contact, linkClass }) {
  const row = 'flex gap-3'
  const icon = { size: 18, 'aria-hidden': true, className: 'mt-2.5 shrink-0 text-sky' }
  return (
    <ul className="space-y-2">
      {contact.phones.map((p) => <li key={p} className={row}><Phone {...icon} /><a href={telHref(p)} className={linkClass}>{p}</a></li>)}
      <li className={row}><Mail {...icon} /><a href={`mailto:${contact.email}`} className={`${linkClass} min-w-0 [overflow-wrap:anywhere]`}>{contact.email}</a></li>
      {contact.locations.map((l) => <li key={l.address} className={row}><MapPin {...icon} /><span className="py-1.5">{l.address}</span></li>)}
    </ul>
  )
}
