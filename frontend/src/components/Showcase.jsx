import { useEffect, useRef, useState } from 'react'
import { ArrowRight, Check } from 'lucide-react'
import { Link } from 'react-router'
import { useContent } from '../lib/content'
import { ServiceIcon } from '../lib/icons'
import { Heading, Price } from './Sections'
import ServiceVisual from './Visuals'

/** Services as large panels. On wide screens the list on the left follows the scroll. */
export default function Showcase() {
  const { services, settings: { headings } } = useContent()
  const [active, setActive] = useState(0)
  const list = useRef(null)

  useEffect(() => {
    const seen = new IntersectionObserver((entries) => {
      for (const e of entries) if (e.isIntersecting) setActive(Number(e.target.dataset.i))
    }, { rootMargin: '-45% 0px -45% 0px' })
    for (const el of list.current?.children || []) seen.observe(el)
    return () => seen.disconnect()
  }, [services])

  if (!services.length) return null
  return (
    <section id="services" className="dark-area section">
      <div className="wrap">
        <Heading title={headings.services_title} intro={headings.services_intro} />
        <div className="lg:grid lg:grid-cols-[17rem_1fr] lg:gap-14">
          <nav aria-label="Services on this page" className="sticky top-32 hidden self-start lg:block">
            <ul className="border-l border-white/15">
              {services.map((s, i) => (
                <li key={s.slug}>
                  <a href={`#s-${s.slug}`} aria-current={i === active || undefined}
                    className={`-ml-px flex min-h-13 items-center gap-3 border-l-2 pl-5 font-medium transition-colors duration-300 ${i === active ? 'border-sky text-white' : 'border-transparent hover:text-white'}`}>
                    <ServiceIcon name={s.icon} size={20} className={i === active ? 'text-sky' : ''} />{s.title}
                  </a>
                </li>
              ))}
            </ul>
          </nav>
          <ul ref={list} className="space-y-6 lg:space-y-10">
            {services.map((s, i) => (
              <li key={s.slug} id={`s-${s.slug}`} data-i={i} className="overflow-clip rounded-3xl bg-panel">
                <div className="relative overflow-clip">
                  {s.image_url
                    ? <img src={s.image_url} alt="" width="1200" height="900" loading="lazy" className="zoom aspect-[4/3] w-full object-cover sm:aspect-[2/1]" />
                    : <div className="aspect-[2/1] bg-linear-to-br from-brand to-panel" />}
                  <div aria-hidden="true" className="absolute inset-0 bg-linear-to-t from-panel via-panel/10 to-transparent" />
                  <div className="absolute bottom-3 right-3 origin-bottom-right max-sm:scale-70 sm:bottom-6 sm:right-8"><ServiceVisual icon={s.icon} on={i === active} /></div>
                </div>
                <div className="grid gap-6 p-6 sm:p-9 md:grid-cols-[1.4fr_1fr] md:gap-10">
                  <div>
                    <h3 className="text-3xl font-bold tracking-tight sm:text-4xl">{s.title}</h3>
                    <p className="mt-3 text-lg">{s.summary}</p>
                    {s.price != null && <div className="mt-4"><Price item={s} dark /></div>}
                  </div>
                  <div>
                    <ul className="space-y-2.5 text-white">{(s.highlights || []).map((h) => <li key={h} className="flex gap-2.5"><Check size={20} aria-hidden="true" className="mt-0.5 shrink-0 text-sky" />{h}</li>)}</ul>
                    <Link to={`/services/${s.slug}`} className="btn btn-ghost mt-6 max-sm:w-full">Learn more<span className="sr-only"> about {s.title}</span><ArrowRight size={18} aria-hidden="true" /></Link>
                  </div>
                </div>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </section>
  )
}
