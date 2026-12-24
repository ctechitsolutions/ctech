import { ArrowLeft, Check } from 'lucide-react'
import { Link, useParams } from 'react-router'
import { PageHero } from '../components/Hero'
import Practice from '../components/Practice'
import ResumeCompare from '../components/ResumeCompare'
import { ConsultBand, Price, ServiceList } from '../components/Sections'
import ServiceVisual from '../components/Visuals'
import { useContent } from '../lib/content'
import { paragraphs } from '../lib/format'
import NotFound from './NotFound'

export default function ServiceDetail() {
  const { slug } = useParams()
  const { services, settings: { hero } } = useContent()
  const service = services.find((s) => s.slug === slug)
  if (!service) return <NotFound />
  const others = services.filter((s) => s !== service).slice(0, 3)
  const text = paragraphs(service.description)
  return (
    <>
      <PageHero title={service.title} intro={service.summary} image={service.image_url}>
        {service.price != null && <div className="mt-6"><Price item={service} dark /></div>}
        <div className="mt-8 flex flex-wrap gap-3">
          <Link to={`/contact?service=${service.slug}`} className="btn btn-primary max-sm:w-full">{hero.cta_label}</Link>
          <Link to="/services" className="btn btn-ghost max-sm:w-full"><ArrowLeft size={18} aria-hidden="true" />All services</Link>
        </div>
      </PageHero>
      {(text.length > 0 || service.highlights?.length > 0) && (
        <section className="section">
          <div className="wrap grid gap-12 lg:grid-cols-[1.3fr_1fr] lg:gap-20">
            <div>
              {text.map((p, i) => <p key={i} className={i ? 'mt-5 text-lg' : 'font-display text-2xl font-medium leading-snug text-ink sm:text-3xl'}>{p}</p>)}
              {service.highlights?.length > 0 && (
                <ul className={`grid gap-4 ${text.length ? 'mt-9' : ''}`}>
                  {service.highlights.map((h, i) => <li key={i} className="flex items-center gap-4 text-xl font-semibold text-ink"><span className="hex grid h-10 w-9 shrink-0 place-items-center bg-brand text-white"><Check aria-hidden="true" size={18} /></span>{h}</li>)}
                </ul>
              )}
            </div>
            <div className="grid min-h-80 min-w-0 grid-cols-[minmax(0,1fr)] place-items-center self-start rounded-3xl bg-linear-to-br from-brand to-sky p-6"><ServiceVisual icon={service.icon} /></div>
          </div>
        </section>
      )}
      {service.icon === 'file-text' && <ResumeCompare />}
      {service.icon === 'messages' && <Practice />}
      {others.length > 0 && (
        <section className="section"><div className="wrap"><h2 className="h2 mb-10">Other services</h2><ServiceList services={others} /></div></section>
      )}
      <ConsultBand />
    </>
  )
}
