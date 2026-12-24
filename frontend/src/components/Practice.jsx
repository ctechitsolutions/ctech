import { useEffect, useState } from 'react'
import { ArrowRight, Lightbulb, Pause, Play } from 'lucide-react'
import { AnimatePresence, domAnimation, LazyMotion, MotionConfig } from 'motion/react'
import * as m from 'motion/react-m'
import { useContent } from '../lib/content'
import { Heading } from './Sections'

const LIMIT = 120

/** A practice deck: a question, a two-minute timer, and a tip to check yourself against. */
export default function Practice() {
  const { interview_questions: questions = [], settings: { headings } } = useContent()
  const [index, setIndex] = useState(0)
  const [tip, setTip] = useState(false)
  const [left, setLeft] = useState(LIMIT)
  const [running, setRunning] = useState(false)

  useEffect(() => {
    if (!running) return
    const end = Date.now() + left * 1000
    const t = setInterval(() => {
      const s = Math.max(0, Math.round((end - Date.now()) / 1000))
      setLeft(s)
      if (s === 0) setRunning(false)
    }, 250)
    return () => clearInterval(t)
  }, [running]) // the end time is fixed when the timer starts

  if (!questions.length) return null
  const i = index % questions.length
  const next = () => { setIndex(i + 1); setTip(false); setRunning(false); setLeft(LIMIT) }
  const toggle = () => { if (left === 0) setLeft(LIMIT); else setRunning(!running) }

  return (
    <section id="practice" className="section dark-area relative overflow-clip">
      <img src="/img/practice.webp" alt="" loading="lazy" width="1100" height="1200" className="absolute inset-y-0 right-0 hidden h-full w-1/2 object-cover object-top opacity-60 [mask-image:linear-gradient(90deg,transparent,black_70%)] lg:block" />
      <div className="wrap relative">
        <Heading title={headings.practice_title} intro={headings.practice_intro} />
        <LazyMotion features={domAnimation} strict>
          <MotionConfig reducedMotion="user">
            <div className="max-w-2xl rounded-3xl bg-white p-6 text-body sm:p-9">
              <div className="flex items-center justify-between gap-4">
                <p>Question {i + 1} of {questions.length}</p>
                <button onClick={toggle} className="flex min-h-11 items-center gap-2 rounded-xl bg-mist px-4 font-semibold tabular-nums text-ink hover:text-brand">
                  {running ? <Pause size={18} aria-hidden="true" /> : <Play size={18} aria-hidden="true" />}
                  <span className="sr-only">{running ? 'Pause timer' : left === 0 ? 'Reset timer' : 'Start timer'}, </span>{Math.floor(left / 60)}:{String(left % 60).padStart(2, '0')}
                </button>
              </div>
              <div className="mt-4 h-1.5 overflow-hidden rounded-full bg-mist"><div className="h-full origin-left bg-brand transition-transform duration-300 ease-linear" style={{ transform: `scaleX(${left / LIMIT})` }} /></div>
              <div aria-live="polite" className="min-h-64 pt-7 sm:min-h-60">
                <AnimatePresence mode="wait" initial={false}>
                  <m.div key={i} initial={{ opacity: 0, x: 50 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -50 }} transition={{ duration: 0.2 }}>
                    <p className="font-display text-3xl font-bold leading-[1.1] tracking-tight text-ink text-balance sm:text-4xl">{questions[i].question}</p>
                    {tip && <m.p initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} className="mt-5 text-lg">{questions[i].tip}</m.p>}
                  </m.div>
                </AnimatePresence>
              </div>
              <div className="flex flex-wrap gap-3">
                <button className="btn btn-quiet flex-1" aria-expanded={tip} onClick={() => setTip(!tip)}><Lightbulb size={18} aria-hidden="true" />{tip ? 'Hide the tip' : 'Show a tip'}</button>
                <button className="btn btn-primary flex-1" onClick={next}>Next question<ArrowRight size={18} aria-hidden="true" /></button>
              </div>
            </div>
          </MotionConfig>
        </LazyMotion>
      </div>
    </section>
  )
}
