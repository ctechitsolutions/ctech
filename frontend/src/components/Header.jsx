import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import { ArrowRight, ChevronDown, Phone } from 'lucide-react'
import { Link, useLocation } from 'react-router'
import { useContent } from '../lib/content'
import { money, telHref } from '../lib/format'
import { ServiceIcon } from '../lib/icons'

const LINKS = [['/', 'Home'], ['/services', 'Services', 'services'], ['/pricing', 'Pricing', 'plans'], ['/about', 'About']]
const useBrowserLayout = typeof window === 'undefined' ? useEffect : useLayoutEffect
const isAt = (path, to) => (to === '/' ? path === '/' : path === to || path.startsWith(`${to}/`))

export default function Header() {
  const content = useContent()
  const { site, contact, hero } = content.settings
  const { pathname, search } = useLocation()
  const [scrolled, setScrolled] = useState(false)
  const [panel, setPanel] = useState(null) // which drop-down is open
  const [menu, setMenu] = useState(false) // full-screen menu on phones and tablets
  const [hover, setHover] = useState(null)
  const [glide, setGlide] = useState(null)
  const root = useRef(null)
  const list = useRef(null)
  const closing = useRef(0)

  useEffect(() => {
    const check = () => setScrolled(window.scrollY > 24)
    check()
    window.addEventListener('scroll', check, { passive: true })
    return () => window.removeEventListener('scroll', check)
  }, [])
  useEffect(() => { setPanel(null); setMenu(false); setHover(null) }, [pathname, search])
  useEffect(() => () => clearTimeout(closing.current), [])

  // The highlight sits behind the hovered link, or the current page's link.
  const target = hover ?? panel ?? LINKS.find(([to]) => isAt(pathname, to))?.[0]
  useBrowserLayout(() => {
    const place = () => {
      const el = list.current?.querySelector(`[data-to="${target}"]`)
      setGlide(el ? { left: el.offsetLeft, width: el.offsetWidth } : null)
    }
    place()
    document.fonts?.ready.then(place)
    window.addEventListener('resize', place)
    return () => window.removeEventListener('resize', place)
  }, [target])

  useEffect(() => {
    if (!panel && !menu) return
    const key = (e) => {
      if (e.key !== 'Escape') return
      root.current.querySelector(menu ? '[data-menu]' : `[data-toggle="${panel}"]`)?.focus()
      setPanel(null); setMenu(false)
    }
    window.addEventListener('keydown', key)
    return () => window.removeEventListener('keydown', key)
  }, [panel, menu])
  useEffect(() => {
    if (!menu) return
    document.documentElement.style.overflow = 'hidden'
    const wide = matchMedia('(min-width: 64rem)')
    const shut = () => wide.matches && setMenu(false)
    wide.addEventListener('change', shut)
    return () => { document.documentElement.style.overflow = ''; wide.removeEventListener('change', shut) }
  }, [menu])

  const has = (kind) => kind && content[kind].length > 0
  const mouse = (fn) => (e) => { if (e.pointerType === 'mouse') fn() }
  const enter = (to, kind) => mouse(() => { clearTimeout(closing.current); setHover(to); setPanel(has(kind) ? to : null) })
  const leave = mouse(() => { clearTimeout(closing.current); closing.current = setTimeout(() => { setHover(null); setPanel(null) }, 160) })
  const stay = mouse(() => clearTimeout(closing.current))
  const close = () => { setPanel(null); setMenu(false); setHover(null) } // also when the link is the current page

  return (
    <header ref={root} className="pointer-events-none sticky top-0 z-40 -mb-18 h-18 lg:-mb-22 lg:h-22"
      onBlur={(e) => { if (panel && e.relatedTarget && !e.currentTarget.contains(e.relatedTarget)) setPanel(null) }}>
      <div className={`pointer-events-auto relative bg-white transition-shadow duration-300 ${scrolled || panel ? 'shadow-[0_14px_40px_-16px_rgb(5_14_32/0.5)]' : ''}`}>
        <div className={`mx-auto flex max-w-[96rem] items-center justify-between gap-4 px-4 transition-[height] duration-300 sm:px-8 ${scrolled ? 'h-16 lg:h-18' : 'h-18 lg:h-22'}`}>
          <Link to="/" onClick={close} aria-label={`${site.name}, home`} className="shrink-0 transition-transform duration-300 hover:scale-104">
            {site.logo_url
              ? <img src={site.logo_url} alt={site.name} width="520" height="147" className={`w-auto transition-[height] duration-300 ${scrolled ? 'h-10 lg:h-11' : 'h-11 lg:h-14'}`} />
              : <span className="font-display text-xl font-bold text-ink">{site.name}</span>}
          </Link>

          <nav aria-label="Main" className="hidden lg:block" onPointerLeave={leave}>
            <ul ref={list} className="relative flex items-center">
              {glide && <li aria-hidden="true" className="absolute inset-y-0 left-0 rounded-xl bg-brand transition-[translate,width] duration-300 ease-[cubic-bezier(0.2,0.9,0.3,1.15)]" style={{ width: glide.width, translate: `${glide.left}px 0` }} />}
              {LINKS.map(([to, label, kind]) => {
                const on = target === to
                return (
                  <li key={to} data-to={to} onPointerEnter={enter(to, kind)} className={`relative flex items-center font-semibold transition-colors duration-200 ${on ? (glide ? 'text-white' : 'text-brand') : 'text-ink'}`}>
                    <Link to={to} onClick={close} aria-current={pathname === to ? 'page' : undefined} className={`flex min-h-12 items-center pl-5 ${has(kind) ? 'pr-1' : 'pr-5'}`}>{label}</Link>
                    {has(kind) && (
                      <button data-toggle={to} aria-expanded={panel === to} aria-controls={`panel-${kind}`} aria-label={`Show ${label.toLowerCase()}`} onClick={() => setPanel(panel === to && hover !== to ? null : to)} className="grid min-h-12 w-9 place-items-center pr-2">
                        <ChevronDown size={18} aria-hidden="true" className={`transition-transform duration-300 ${panel === to ? 'rotate-180' : ''}`} />
                      </button>
                    )}
                  </li>
                )
              })}
            </ul>
          </nav>

          <div className="flex items-center gap-2">
            {contact.phones[0] && (
              <a href={telHref(contact.phones[0])} className="btn group text-ink hover:text-brand max-sm:size-12 max-sm:p-0 lg:max-xl:size-12 lg:max-xl:p-0">
                <Phone size={19} aria-hidden="true" className="transition-transform duration-300 group-hover:-rotate-15 group-hover:scale-115" />
                <span className="max-sm:sr-only lg:max-xl:sr-only"><span className="sr-only">Call </span>{contact.phones[0]}</span>
              </a>
            )}
            <Link to="/contact" onClick={close} className="btn btn-primary group max-lg:hidden">{hero.cta_label}<ArrowRight size={18} aria-hidden="true" className="transition-transform duration-300 group-hover:translate-x-1" /></Link>
            <button data-menu aria-expanded={menu} aria-controls="mobile-menu" onClick={() => setMenu(!menu)} className="grid size-12 place-items-center rounded-xl bg-ink text-white lg:hidden">
              <span className="sr-only">{menu ? 'Close menu' : 'Open menu'}</span>
              <span aria-hidden="true" className="relative block h-4 w-6">
                <span className={`absolute left-0 top-0 h-0.5 w-6 rounded bg-current transition-[translate,rotate] duration-300 ${menu ? 'translate-y-[7px] rotate-45' : ''}`} />
                <span className={`absolute left-0 top-[7px] h-0.5 w-4 rounded bg-current transition-opacity duration-200 ${menu ? 'opacity-0' : ''}`} />
                <span className={`absolute left-0 top-[14px] h-0.5 w-6 rounded bg-current transition-[translate,rotate] duration-300 ${menu ? '-translate-y-[7px] -rotate-45' : ''}`} />
              </span>
            </button>
          </div>
        </div>
        <div aria-hidden="true" className="scroll-line absolute inset-x-0 bottom-0 h-[3px] origin-left [scale:0_1] bg-linear-to-r from-brand to-sky" />

        <Panel id="panel-services" open={panel === '/services'} onPointerEnter={stay} onPointerLeave={leave}><ServicesPanel services={content.services} onPick={close} /></Panel>
        <Panel id="panel-plans" open={panel === '/pricing'} onPointerEnter={stay} onPointerLeave={leave}><PlansPanel plans={content.plans} currency={site.currency} onPick={close} /></Panel>
        <MobileMenu open={menu} content={content} pathname={pathname} onPick={close} />
      </div>
    </header>
  )
}

/** Stays in the page while closed so it can animate; `inert` keeps it out of reach. */
function Panel({ open, children, ...props }) {
  return (
    <div {...props} inert={!open} className={`absolute inset-x-0 top-full hidden border-t border-line bg-white shadow-[0_40px_60px_-30px_rgb(5_14_32/0.6)] transition-[opacity,translate,visibility] duration-250 lg:block ${open ? '' : 'invisible -translate-y-3 opacity-0'}`}>
      <div className="mx-auto max-w-[96rem] px-8 py-8">{children}</div>
    </div>
  )
}

function ServicesPanel({ services, onPick }) {
  const [at, setAt] = useState(0)
  const shown = services[at] || services[0]
  if (!shown) return null
  return (
    <div className="grid grid-cols-[1fr_24rem] gap-10">
      <ul className="grid grid-cols-2 content-start gap-2">
        {services.map((s, i) => (
          <li key={s.slug}>
            <Link to={`/services/${s.slug}`} onClick={onPick} onPointerEnter={() => setAt(i)} onFocus={() => setAt(i)}
              className={`flex h-full items-start gap-4 rounded-2xl p-4 transition-colors duration-200 ${s === shown ? 'bg-mist' : ''}`}>
              <span className={`hex grid h-13 w-11.5 shrink-0 place-items-center transition-colors duration-200 ${s === shown ? 'bg-brand text-white' : 'bg-mist text-brand'}`}><ServiceIcon name={s.icon} size={20} /></span>
              <span className="min-w-0"><span className="block font-display text-lg font-bold text-ink">{s.title}</span><span className="mt-0.5 line-clamp-2 text-sm">{s.summary}</span></span>
            </Link>
          </li>
        ))}
      </ul>
      <div aria-hidden="true" className="relative min-h-72 overflow-hidden rounded-3xl bg-linear-to-br from-brand to-panel">
        {services.map((s) => s.image_url && <img key={s.slug} src={s.image_url} alt="" loading="lazy" className={`absolute inset-0 size-full object-cover transition-[opacity,scale] duration-500 ${s === shown ? '' : 'scale-110 opacity-0'}`} />)}
        <div className="absolute inset-0 bg-linear-to-t from-night/90 to-transparent to-65%" />
        <p className="absolute inset-x-6 bottom-5 font-display text-2xl font-bold text-white">{shown.title}</p>
      </div>
    </div>
  )
}

function PlansPanel({ plans, currency, onPick }) {
  return (
    <ul className="grid grid-cols-4 gap-4">
      {plans.map((p) => (
        <li key={p.slug}>
          <Link to={`/contact?plan=${p.slug}`} onClick={onPick} className="group block h-full rounded-2xl bg-mist p-5 transition-colors duration-200 hover:bg-ink">
            <span className="font-semibold text-ink group-hover:text-white">{p.name}</span>
            <span className="mt-2 flex items-baseline gap-2"><span className="font-display text-4xl font-bold tabular-nums text-ink group-hover:text-white">{money(p.price, currency)}</span>
              {p.price_unit && <span className="group-hover:text-haze">/ {p.price_unit}</span>}</span>
            <span className="mt-3 flex items-center gap-2 font-semibold text-brand group-hover:text-sky">Choose<ArrowRight size={17} aria-hidden="true" className="transition-transform duration-300 group-hover:translate-x-1.5" /></span>
          </Link>
        </li>
      ))}
    </ul>
  )
}

function MobileMenu({ open, content, pathname, onPick }) {
  const { services, settings: { hero } } = content
  const item = (i) => ({
    style: { transitionDelay: open ? `${60 + i * 45}ms` : '0ms' },
    className: `transition-[opacity,translate] duration-300 ${open ? '' : 'translate-x-8 opacity-0'}`,
  })
  return (
    <div id="mobile-menu" inert={!open} className={`dark-area absolute inset-x-0 top-full h-dvh overflow-y-auto overscroll-contain transition-[opacity,visibility] duration-300 lg:hidden ${open ? '' : 'invisible opacity-0'}`}>
      <nav aria-label="Menu" className="mx-auto max-w-2xl px-5 pb-60 pt-6 sm:px-8">
        <ul>
          {[...LINKS, ['/contact', 'Contact']].map(([to, label], i) => (
            <li key={to} {...item(i)}>
              <Link to={to} onClick={onPick} aria-current={pathname === to ? 'page' : undefined} className={`flex min-h-15 items-center justify-between border-b border-white/12 font-display text-3xl font-bold ${isAt(pathname, to) ? 'text-sky' : 'text-white'}`}>{label}<ArrowRight size={22} aria-hidden="true" /></Link>
            </li>
          ))}
        </ul>
        <ul className="mt-7 grid grid-cols-2 gap-3">
          {services.map((s, i) => (
            <li key={s.slug} {...item(i + 5)}>
              <Link to={`/services/${s.slug}`} onClick={onPick} className="flex h-full min-h-26 flex-col justify-between gap-3 rounded-2xl bg-panel p-4 font-semibold text-white active:bg-brand"><ServiceIcon name={s.icon} size={22} className="text-sky" />{s.title}</Link>
            </li>
          ))}
        </ul>
        <Link to="/contact" onClick={onPick} className="btn btn-sun mt-6 w-full">{hero.cta_label}</Link>
      </nav>
    </div>
  )
}
