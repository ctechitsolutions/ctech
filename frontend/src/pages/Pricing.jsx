import { PageHero } from '../components/Hero'
import PlanPicker from '../components/PlanPicker'
import { ConsultBand, Faqs, Products, Steps } from '../components/Sections'
import { useContent } from '../lib/content'

export default function Pricing() {
  const { headings } = useContent().settings
  return (
    <>
      <PageHero title={headings.pricing_title} intro={headings.pricing_intro} />
      <section className="section bg-mist"><div className="wrap"><PlanPicker /></div></section>
      <Products />
      <Steps />
      <ConsultBand />
      <Faqs />
    </>
  )
}
