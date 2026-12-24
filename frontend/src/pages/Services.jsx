import { PageHero } from '../components/Hero'
import ResumeCompare from '../components/ResumeCompare'
import { ConsultBand, ServiceList, Steps } from '../components/Sections'
import { useContent } from '../lib/content'

export default function Services() {
  const { services, settings: { headings } } = useContent()
  return (
    <>
      <PageHero title={headings.services_title} intro={headings.services_intro} image={services[0]?.image_url} />
      <section className="section"><div className="wrap"><ServiceList services={services} /></div></section>
      <ResumeCompare />
      <Steps />
      <ConsultBand />
    </>
  )
}
