import { ArrowRight, Check, ChevronDown } from 'lucide-react'
import { Link } from 'react-router'
import { useContent } from '../lib/content'
import { money, paragraphs } from '../lib/format'
import { ServiceIcon } from '../lib/icons'

const key = (x) => x.id || x.slug || x.question || x.title || x.name

export function Heading({ as: Tag = 'h2', title, intro }) {
  return (
    <div className="reveal mb-10 max-w-3xl lg:mb-14">
      <Tag className="h2">{title}</Tag>
      {intro && <p className="mt-5 max-w-2xl text-lg sm:text-xl">{intro}</p>}
    </div>
  )
}

export function Price({ item, big, dark }) {
  const { currency } = useContent().settings.site
  if (item.price == null) return null
  return (
    <p className={`flex flex-wrap items-baseline gap-x-2 ${dark ? 'text-white' : 'text-ink'} ${big ? 'min-h-19 content-end' : ''}`}>
      {item.compare_at_price != null && (
        <s className={`${dark ? 'text-haze' : 'text-body'} ${big ? 'w-full' : ''}`}><span className="sr-only">Was </span>{money(item.compare_at_price, currency)}</s>
      )}
      <span className={`font-display font-bold tabular-nums ${big ? 'text-5xl' : 'text-2xl'}`}>{money(item.price, currency)}</span>
      {item.price_unit && <span className={dark ? 'text-haze' : 'text-body'}>/ {item.price_unit}</span>}
    </p>
  )
}

export function ServiceList({ services }) {
  return (
    <ul className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
      {services.map((s) => (
        <li key={key(s)} className="reveal">
          <Link to={`/services/${s.slug}`} className="lift group flex h-full flex-col overflow-hidden rounded-3xl border border-line bg-white hover:border-brand hover:shadow-[0_30px_50px_-30px_rgb(7_22_48/0.5)]">
            <span className="block aspect-[16/10] overflow-hidden bg-linear-to-br from-brand to-panel">
              {s.image_url && <img src={s.image_url} alt="" width="1200" height="900" loading="lazy" className="size-full object-cover transition-transform duration-500 group-hover:scale-107" />}
            </span>
            <span className="relative flex flex-1 flex-col p-6 pt-9">
              <span className="hex absolute -top-8 left-6 grid h-16 w-14 place-items-center bg-brand text-white"><ServiceIcon name={s.icon} size={24} /></span>
              <span className="font-display text-2xl font-bold tracking-tight text-ink">{s.title}</span>
              <span className="mt-2 block">{s.summary}</span>
              {s.price != null && <span className="mt-3 block"><PriceInline item={s} /></span>}
              <span className="mt-auto flex items-center gap-2 pt-5 font-semibold text-brand">Learn more<ArrowRight size={18} aria-hidden="true" className="transition-transform group-hover:translate-x-1.5" /></span>
            </span>
          </Link>
        </li>
      ))}
    </ul>
  )
}

function PriceInline({ item }) {
  const { currency } = useContent().settings.site
  return (
    <span className="font-semibold text-ink">
      {item.compare_at_price != null && <s className="mr-2 font-normal text-body">{money(item.compare_at_price, currency)}</s>}
      {money(item.price, currency)}{item.price_unit && ` / ${item.price_unit}`}
    </span>
  )
}

function Features({ items, dark }) {
  return items.map((f, i) => (
    <li key={i} className="flex gap-2.5 py-1.5"><Check size={18} aria-hidden="true" className={`mt-1 shrink-0 ${dark ? 'text-sky' : 'text-brand'}`} />{f}</li>
  ))
}

/** With `match`, that plan stands out instead of the featured ones. */
export function Plans({ match }) {
  const { plans } = useContent()
  const shown = 6
  return (
    <ul className="grid gap-5 sm:grid-cols-2 xl:grid-cols-4">
      {plans.map((p) => {
        const on = match ? p.slug === match : p.featured
        return (
        <li key={key(p)} data-match={on || undefined} className={`relative flex flex-col rounded-3xl p-6 ring-1 transition-[background-color,color,translate,box-shadow] duration-300 ${on ? 'bg-ink text-haze shadow-[0_40px_60px_-30px_rgb(7_22_48/0.7)] ring-ink xl:-translate-y-3' : 'bg-white ring-line'}`}>
          <div className="mb-3">
            <h3 className={`text-xl font-bold ${on ? 'text-white' : ''}`}>{p.name}</h3>
            {p.featured && <span className="absolute -top-3.5 right-5 rounded-md bg-sun px-2 py-1 text-xs font-semibold text-ink">Featured</span>}
          </div>
          <Price item={p} big dark={on} />
          <Link to={`/contact?plan=${p.slug}`} className={`btn my-6 ${on ? 'btn-primary' : 'btn-quiet'}`}>
            Choose<span className="sr-only"> {p.name}</span>
          </Link>
          <ul><Features items={p.features.slice(0, shown)} dark={on} /></ul>
          {p.features.length > shown && (
            <details className="group">
              <summary className={`flex min-h-11 items-center gap-2 font-semibold ${on ? 'text-sky' : 'text-brand'}`}>
                <ChevronDown size={18} aria-hidden="true" className="transition-transform group-open:rotate-180" />
                <span className="group-open:hidden">{p.features.length - shown} more included</span>
                <span className="hidden group-open:inline">Show less</span>
              </summary>
              <ul><Features items={p.features.slice(shown)} dark={on} /></ul>
            </details>
          )}
        </li>
        )
      })}
    </ul>
  )
}

export function Products() {
  const { products, settings: { headings } } = useContent()
  if (!products.length) return null
  return (
    <section id="products" className="section bg-mist">
      <div className="wrap">
        <Heading title={headings.products_title} intro={headings.products_intro} />
        <ul className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {products.map((p) => (
            <li key={key(p)} className="flex flex-col overflow-hidden rounded-2xl border border-line bg-white">
              {p.image_url && <img src={p.image_url} alt="" loading="lazy" className="aspect-[3/2] w-full object-cover" />}
              <div className="flex flex-1 flex-col gap-3 p-6">
                <h3 className="text-xl font-bold">{p.name}</h3>
                {p.description && <p>{p.description}</p>}
                <div className="mt-auto pt-2"><Price item={p} /></div>
                <Link to={`/contact?product=${p.slug}`} className="btn btn-quiet">Ask about this<span className="sr-only">: {p.name}</span></Link>
              </div>
            </li>
          ))}
        </ul>
      </div>
    </section>
  )
}

export function AboutBlock({ short }) {
  const { about } = useContent().settings
  const text = paragraphs(about.body)
  return (
    <div className="grid items-center gap-10 lg:grid-cols-2 lg:gap-16">
      {about.image_url && (
        <img src={about.image_url} alt={about.image_alt} width="800" height="600" loading={short ? 'lazy' : 'eager'}
          className="reveal aspect-[4/3] w-full rounded-3xl object-cover" />
      )}
      <div>
        {about.eyebrow && <p className="mb-3 font-semibold text-brand">{about.eyebrow}</p>}
        <h2 className="h2">{about.title}</h2>
        <div className="mt-5 space-y-4 text-lg">{(short ? text.slice(0, 1) : text).map((p, i) => <p key={i}>{p}</p>)}</div>
        {short && <Link to="/about" className="btn btn-quiet mt-7">Meet the team</Link>}
      </div>
    </div>
  )
}

export function Faqs() {
  const { faqs, settings: { headings } } = useContent()
  if (!faqs.length) return null
  return (
    <section id="faq" className="section">
      <div className="wrap grid gap-x-16 lg:grid-cols-[1fr_1.7fr]">
        <Heading title={headings.faq_title} />
        <div className="border-t border-line">
          {faqs.map((f) => (
            <details key={key(f)} className="group border-b border-line">
              <summary className="flex min-h-16 items-center justify-between gap-4 py-5 text-lg font-semibold text-ink hover:text-brand">
                {f.question}
                <ChevronDown size={22} aria-hidden="true" className="shrink-0 text-brand transition-transform group-open:rotate-180" />
              </summary>
              <p className="max-w-prose whitespace-pre-line pb-6">{f.answer}</p>
            </details>
          ))}
        </div>
      </div>
    </section>
  )
}

export function Steps() {
  const { steps = [], settings: { headings } } = useContent()
  if (!steps.length) return null
  return (
    <section id="how" className="section">
      <div className="wrap">
        <Heading title={headings.steps_title} intro={headings.steps_intro} />
        <div className="relative">
          <div aria-hidden="true" className="absolute left-0 right-0 top-8 hidden h-1 rounded-full bg-line lg:block"><div className="fill h-full origin-left rounded-full bg-linear-to-r from-brand to-sky" /></div>
          <ol className="grid gap-10 sm:grid-cols-2 lg:grid-cols-[repeat(auto-fit,minmax(12rem,1fr))] lg:gap-8">
            {steps.map((s, i) => (
              <li key={key(s)} className="reveal relative">
                <span className="hex mb-5 grid h-17 w-15 place-items-center bg-brand font-display text-2xl font-bold text-white">{i + 1}</span>
                <h3 className="text-2xl font-bold tracking-tight">{s.title}</h3>
                <p className="mt-2 text-lg">{s.body}</p>
              </li>
            ))}
          </ol>
        </div>
      </div>
    </section>
  )
}

export function Values() {
  const { company_values: values, settings: { headings } } = useContent()
  if (!values.length) return null
  return (
    <section className="section bg-mist">
      <div className="wrap">
        <Heading title={headings.values_title} intro={headings.values_intro} />
        <ul className="grid gap-5 lg:grid-cols-3">
          {values.map((v) => (
            <li key={key(v)} className="lift reveal group relative overflow-hidden rounded-3xl bg-white p-7 sm:p-8">
              <span aria-hidden="true" className="hex absolute -right-12 -top-14 h-44 w-39 bg-mist transition-[scale,background-color] duration-500 group-hover:scale-125 group-hover:bg-sky/25" />
              {v.image_url && <img src={v.image_url} alt="" loading="lazy" className="relative mb-6 h-32 object-contain" />}
              <h3 className="relative max-w-60 text-2xl font-bold tracking-tight">{v.title}</h3>
              <p className="relative mt-4">{v.body}</p>
            </li>
          ))}
        </ul>
      </div>
    </section>
  )
}

export function ConsultBand() {
  const { hero, headings } = useContent().settings
  return (
    <section className="dark-area relative overflow-clip">
      {headings.band_image_url && <img src={headings.band_image_url} alt="" loading="lazy" width="1600" height="900" className="zoom absolute inset-0 size-full object-cover opacity-45" />}
      <div aria-hidden="true" className="absolute inset-0 bg-linear-to-r from-night via-brand/60 to-transparent" />
      <div className="wrap relative py-24 lg:py-36">
        <h2 className="max-w-3xl text-[clamp(2.5rem,8vw,5rem)] font-extrabold leading-none tracking-[-0.035em]">{headings.band_title}</h2>
        <Link to="/contact" className="btn btn-sun mt-9 max-sm:w-full lg:px-7">{hero.cta_label}<ArrowRight size={18} aria-hidden="true" /></Link>
      </div>
    </section>
  )
}
