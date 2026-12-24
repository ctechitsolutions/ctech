import { useState } from 'react'
import { useContent } from '../lib/content'
import { plural } from '../lib/format'
import { Plans } from './Sections'

const options = (plans, field) => [...new Set(plans.map((p) => p[field]))].sort((a, b) => a - b)

/** Two choices that light up the matching plan. The choices come from the plans in the admin panel. */
export default function PlanPicker() {
  const plans = useContent().plans.filter((p) => p.months && p.assistants)
  const start = plans.find((p) => p.featured) || plans[0]
  const [picked, setPicked] = useState(null)
  if (plans.length < 2) return <Plans />

  const has = (w) => plans.find((p) => p.months === w.months && p.assistants === w.assistants)
  // An admin may remove the picked plan while the page is open, so fall back to the default.
  const want = picked && has(picked) ? picked : { months: start.months, assistants: start.assistants }
  const pick = (field, value) => {
    const next = { ...want, [field]: value }
    const near = has(next) || plans.find((p) => p[field] === value)
    setPicked({ months: near.months, assistants: near.assistants })
  }
  return (
    <>
      <div className="mb-10 flex flex-col gap-5 sm:flex-row sm:gap-10">
        <Choice legend="How long?" name="months" unit="month" values={options(plans, 'months')} value={want.months} onPick={pick} />
        <Choice legend="How much help?" name="assistants" unit="assistant" values={options(plans, 'assistants')} value={want.assistants} onPick={pick} />
      </div>
      <p className="sr-only" aria-live="polite">Your match: {has(want).name}</p>
      <Plans match={has(want).slug} />
    </>
  )
}

function Choice({ legend, name, unit, values, value, onPick }) {
  return (
    <fieldset>
      <legend className="mb-2 font-semibold text-ink">{legend}</legend>
      <div className="flex flex-wrap gap-1 rounded-2xl border border-line bg-white p-1.5">
        {values.map((v) => (
          <label key={v} className="flex min-h-12 min-w-28 flex-1 whitespace-nowrap cursor-pointer items-center justify-center rounded-xl px-4 font-semibold text-ink transition-colors duration-200 hover:text-brand has-checked:bg-brand has-checked:text-white has-focus-visible:outline-3 has-focus-visible:outline-offset-2 has-focus-visible:outline-sky">
            <input type="radio" name={name} value={v} checked={v === value} onChange={() => onPick(name, v)} className="sr-only" />{plural(v, unit)}
          </label>
        ))}
      </div>
    </fieldset>
  )
}
