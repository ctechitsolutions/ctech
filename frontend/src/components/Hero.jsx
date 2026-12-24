import { useEffect, useState } from 'react'
import { ArrowRight, Check } from 'lucide-react'
import { Link } from 'react-router'
import { useContent } from '../lib/content'
import HexField from './HexField'

/** Keeps hyphenated names like CS-Tech on one line. */
const unbroken = (text) => text.split(/(\S*-\S*)/).map((part, i) => (i % 2 ? <span key={i} className="whitespace-nowrap">{part}</span> : part))

export default function Hero() {
  const { hero } = useContent().settings
  return (
    <section className="dark-area relative overflow-clip">
      <div aria-hidden="true" className="absolute inset-0 bg-[radial-gradient(60rem_44rem_at_78%_45%,#12419c,transparent_70%)]" />
      <HexField />
      <div aria-hidden="true" className="absolute inset-0 bg-[linear-gradient(90deg,var(--color-night)_10%,transparent_75%)] max-lg:bg-[linear-gradient(180deg,var(--color-night)_25%,transparent)]" />
      <div className="wrap relative grid items-center gap-12 pb-20 pt-32 lg:min-h-[min(54rem,100dvh)] lg:grid-cols-[1.1fr_1fr] lg:gap-8 lg:pb-16 lg:pt-32">
        <div className="min-w-0">
          <h1 className="text-[clamp(2.75rem,11.5vw,5.25rem)] font-extrabold leading-[0.98] tracking-[-0.035em] lg:text-[clamp(3.25rem,5.6vw,5.25rem)]">{unbroken(hero.title)}</h1>
          <p className="mt-6 max-w-lg text-lg sm:text-xl">{hero.subtitle}</p>
          <div className="mt-9 flex flex-wrap gap-3">
            <Link to="/contact" className="btn btn-primary max-sm:w-full lg:px-7">{hero.cta_label}<ArrowRight size={18} aria-hidden="true" /></Link>
            <Link to="/services" className="btn btn-ghost max-sm:w-full lg:px-7">See our services</Link>
          </div>
        </div>
        <div className="relative mx-auto w-full max-w-md min-w-0 lg:max-w-none">
          <div aria-hidden="true" className="hex absolute inset-x-0 top-0 mx-auto aspect-[0.887] w-full max-w-lg scale-106 bg-linear-to-br from-sky to-brand transition-transform duration-300 ease-out [transform:translate(calc(var(--px,0)*-26px),calc(var(--py,0)*-26px))]" />
          {hero.image_url && <img src={hero.image_url} alt={hero.image_alt} width="1100" height="1240" fetchPriority="high" className="hex relative mx-auto aspect-[0.887] w-full max-w-lg object-cover" />}
          <div className="absolute -bottom-8 -left-1 max-sm:origin-bottom-left max-sm:scale-85 transition-transform duration-300 ease-out [transform:translate(calc(var(--px,0)*34px),calc(var(--py,0)*34px))] sm:-left-4 lg:bottom-6 lg:left-0 xl:-left-10"><Tracker /></div>
        </div>
      </div>
    </section>
  )
}

const STAGES = ['Resume polished', 'Profile optimized', 'Applications sent', 'Interview ready']

/** A small picture of a search moving forward. Decorative, so hidden from screen readers. */
function Tracker() {
  const [done, setDone] = useState(1)
  useEffect(() => {
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) { setDone(4); return }
    const t = setInterval(() => setDone((d) => (d >= 4 ? 0 : d + 1)), 1500)
    return () => clearInterval(t)
  }, [])
  return (
    <div aria-hidden="true" className="w-60 rounded-2xl bg-white p-4 text-ink shadow-2xl shadow-black/40">
      <p className="mb-3 font-display font-bold">Your job search</p>
      <div className="mb-3 h-1.5 overflow-hidden rounded-full bg-mist"><div className="h-full origin-left bg-brand transition-transform duration-700" style={{ transform: `scaleX(${done / 4})` }} /></div>
      <ul className="space-y-2 text-sm font-medium">
        {STAGES.map((s, i) => (
          <li key={s} className={`flex items-center gap-2.5 transition-opacity duration-500 ${i < done ? '' : 'opacity-45'}`}>
            <span className={`grid size-5 place-items-center rounded-full transition-colors duration-500 ${i < done ? 'bg-brand text-white' : 'bg-line'}`}>{i < done && <Check size={13} strokeWidth={3} />}</span>{s}
          </li>
        ))}
      </ul>
    </div>
  )
}

/** The dark opening used by every page except the home page. */
export function PageHero({ title, intro, image, children }) {
  return (
    <section className="dark-area relative overflow-clip">
      <HexField />
      {image && <img src={image} alt="" width="1200" height="900" className="absolute inset-y-0 right-0 h-full w-full object-cover opacity-30 [mask-image:linear-gradient(90deg,transparent,black)] lg:w-3/5 lg:opacity-80" />}
      <div aria-hidden="true" className="absolute inset-0 bg-[linear-gradient(90deg,var(--color-night)_15%,transparent_85%)]" />
      <div className="wrap relative pb-16 pt-32 lg:pb-24 lg:pt-44">
        <h1 className="max-w-3xl text-[clamp(2.6rem,9vw,4.75rem)] font-extrabold leading-none tracking-[-0.035em]">{title}</h1>
        {intro && <p className="mt-6 max-w-xl text-lg sm:text-xl">{intro}</p>}
        {children}
      </div>
    </section>
  )
}
