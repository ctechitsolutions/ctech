import Hero from '../components/Hero'
import PlanPicker from '../components/PlanPicker'
import Practice from '../components/Practice'
import ResumeCompare from '../components/ResumeCompare'
import { AboutBlock, ConsultBand, Faqs, Heading, Products, Steps } from '../components/Sections'
import Showcase from '../components/Showcase'
import { useContent } from '../lib/content'

export default function Home() {
  const { plans, settings: { headings } } = useContent()
  return (
    <>
      <Hero />
      <Steps />
      <Showcase />
      <ResumeCompare />
      {plans.length > 0 && (
        <section id="pricing" className="section">
          <div className="wrap">
            <Heading title={headings.pricing_title} intro={headings.pricing_intro} />
            <PlanPicker />
          </div>
        </section>
      )}
      <Products />
      <Practice />
      <section id="about" className="section"><div className="wrap"><AboutBlock short /></div></section>
      <ConsultBand />
      <Faqs />
    </>
  )
}
