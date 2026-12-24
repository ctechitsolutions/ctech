import { PageHero } from '../components/Hero'
import { AboutBlock, ConsultBand, Heading, Values } from '../components/Sections'
import { useContent } from '../lib/content'

const initials = (name) => name.split(/\s+/).slice(0, 2).map((w) => w[0]).join('').toUpperCase()

export default function About() {
  const { team_members: team, settings: { headings, site } } = useContent()
  return (
    <>
      <PageHero title={site.tagline || site.name} image={headings.band_image_url} />
      <section className="section"><div className="wrap"><AboutBlock /></div></section>
      <Values />
      {team.length > 0 && (
        <section id="team" className="section">
          <div className="wrap">
            <Heading title={headings.team_title} />
            <ul className="grid grid-cols-2 gap-x-5 gap-y-10 lg:grid-cols-4">
              {team.map((p) => (
                <li key={p.id || p.name} className="reveal group min-w-0">
                  {p.photo_url
                    ? <img src={p.photo_url} alt="" loading="lazy" className="hex mb-4 h-40 w-35 object-cover transition-transform duration-300 group-hover:-translate-y-2 sm:h-48 sm:w-42" />
                    : <span aria-hidden="true" className="hex mb-4 grid h-40 w-35 transition-transform duration-300 group-hover:-translate-y-2 sm:h-48 sm:w-42 place-items-center bg-linear-to-br from-brand to-sky font-display text-3xl font-bold text-white">{initials(p.name)}</span>}
                  <h3 className="text-xl font-bold [overflow-wrap:anywhere]">{p.name}</h3>
                  <p>{p.role}</p>
                  {p.bio && <p className="mt-2 text-sm">{p.bio}</p>}
                  {p.linkedin_url && <a href={p.linkedin_url} className="inline-block py-2 font-semibold text-brand hover:underline">LinkedIn<span className="sr-only"> profile of {p.name}</span></a>}
                </li>
              ))}
            </ul>
          </div>
        </section>
      )}
      <ConsultBand />
    </>
  )
}
