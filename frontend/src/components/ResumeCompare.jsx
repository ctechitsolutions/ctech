import { useState } from 'react'
import { MoveHorizontal } from 'lucide-react'
import { useContent } from '../lib/content'
import { Heading } from './Sections'

/** Drag to compare a weak resume with a clear one. The person on it is made up. */
export default function ResumeCompare() {
  const { headings } = useContent().settings
  const [at, setAt] = useState(50)
  return (
    <section className="section overflow-clip bg-mist">
      <div className="wrap grid items-center gap-10 lg:grid-cols-[1fr_1.25fr] lg:gap-16">
        <div>
          <Heading title={headings.resume_title} intro={headings.resume_intro} />
          <div className="-mt-4 flex flex-wrap gap-3 lg:-mt-6">
            <button className={`btn ${at < 25 ? 'btn-quiet' : 'btn-primary'}`} onClick={() => setAt(0)}>Show the new one</button>
            <button className="btn btn-quiet" onClick={() => setAt(100)}>Show the old one</button>
          </div>
        </div>
        <div className="reveal relative mx-auto w-full max-w-xl min-w-0 select-none overflow-hidden rounded-2xl bg-white shadow-[0_40px_80px_-40px_rgb(7_22_48/0.5)] has-focus-visible:outline-3 has-focus-visible:outline-offset-4 has-focus-visible:outline-sky">
          <After />
          <div aria-hidden="true" className="absolute inset-0 bg-[#fbfaf6]" style={{ clipPath: `inset(0 ${100 - at}% 0 0)` }}><Before /></div>
          <div aria-hidden="true" className="pointer-events-none absolute inset-y-0 w-1 -translate-x-1/2 bg-brand" style={{ left: `${at}%` }}>
            <span className="absolute left-1/2 top-1/2 grid size-13 -translate-1/2 place-items-center rounded-full bg-brand text-white shadow-lg"><MoveHorizontal size={24} /></span>
          </div>
          <input type="range" min="0" max="100" value={at} onChange={(e) => setAt(Number(e.target.value))} aria-label="Compare the old and new resume"
            aria-valuetext={`${at}% old resume, ${100 - at}% new resume`} className="absolute inset-0 size-full cursor-ew-resize touch-pan-y opacity-0" />
        </div>
      </div>
    </section>
  )
}

const Before = () => (
  <div className="p-5 font-serif text-[0.8rem] leading-snug text-[#3c3c3c] sm:p-9 sm:text-[0.95rem]">
    <p className="text-center underline">RESUME</p>
    <p>Name: Sam Example</p><p>Objective: Looking for a challenging position in a reputed organization where I can use my skills and grow.</p>
    <p className="mt-3">Work: Office assistant, 2 years. Responsible for reports. Responsible for data entry. Helped the team with various tasks and other duties as assigned by the manager from time to time.</p>
    <p className="mt-3">Skills: MS Office, hard working, team player, Excel, sql, internet, fast learner, punctual, python (basic)</p>
    <p className="mt-3">Education: degree completed. School completed. Certificates available on request.</p>
    <p className="mt-3">Hobbies: Music, travelling, cricket</p>
    <p className="mt-3">I hereby declare that the above information is true to the best of my knowledge.</p>
  </div>
)
const After = () => (
  <div className="min-h-105 p-5 text-[0.82rem] leading-snug text-ink sm:min-h-125 sm:p-9 sm:text-[0.95rem]">
    <p className="font-display text-2xl font-bold sm:text-4xl">Sam Example</p>
    <p className="mt-1 font-semibold text-brand">Data analyst: Excel, SQL, Python</p>
    <Part title="Summary">Analyst with two years of reporting experience who turns messy spreadsheets into numbers a team can act on.</Part>
    <Part title="Experience">
      <span className="flex justify-between gap-3 font-semibold"><span>Reporting assistant</span><span>2 years</span></span>
      <span className="mt-1 block pl-4 -indent-4">•  Built a weekly sales report in Excel and SQL, replacing three manual ones</span>
      <span className="mt-1 block pl-4 -indent-4">•  Cut data entry errors by adding simple validation checks</span>
    </Part>
    <Part title="Skills"><span className="flex flex-wrap gap-1.5">{['SQL', 'Excel', 'Python', 'Reporting', 'Data cleaning'].map((s) => <span key={s} className="rounded-md bg-mist px-2 py-1 font-medium">{s}</span>)}</span></Part>
    <Part title="Education">Bachelor's degree</Part>
  </div>
)
const Part = ({ title, children }) => <div className="mt-4 border-t border-line pt-3 sm:mt-5"><p className="mb-1 font-display font-bold text-brand">{title}</p><div>{children}</div></div>
