import { useEffect, useRef, useState } from 'react'
import { CircleCheck, Clock } from 'lucide-react'
import { useSearchParams } from 'react-router'
import { ContactList } from '../components/Layout'
import HexField from '../components/HexField'
import { Heading } from '../components/Sections'
import { sendEnquiry } from '../lib/api'
import { useContent } from '../lib/content'
import { telHref } from '../lib/format'

export default function Contact() {
  const { headings, contact } = useContent().settings
  return (
    <section className="dark-area relative overflow-clip">
      <HexField />
      <div className="wrap relative grid gap-12 pb-20 pt-32 lg:grid-cols-[1fr_1.2fr] lg:gap-20 lg:pb-28 lg:pt-44">
        <div className="min-w-0">
          <Heading as="h1" title={headings.contact_title} intro={headings.contact_intro} />
          <div className="-mt-4 text-lg">
            <ContactList contact={contact} linkClass="inline-block py-1.5 font-medium text-white hover:text-sky hover:underline" />
            {contact.hours.length > 0 && (
              <p className="mt-2 flex gap-3"><Clock size={18} aria-hidden="true" className="mt-1.5 shrink-0 text-sky" /><span>{contact.hours.map((h) => <span key={h} className="block">{h}</span>)}</span></p>
            )}
          </div>
        </div>
        <EnquiryForm />
      </div>
    </section>
  )
}

const EMPTY = { name: '', email: '', phone: '', interest: '', message: '', website: '' }
const LABELS = { email: 'Enter a valid email address.', phone: 'Enter a phone number, digits only or like +1 (214) 555-0100.' }

function EnquiryForm() {
  const { services, plans, products, settings: { contact } } = useContent()
  const [params] = useSearchParams()
  const [form, setForm] = useState(EMPTY)
  const [state, setState] = useState('idle') // idle | sending | slow | sent
  const [error, setError] = useState(null)
  const done = useRef(null)

  // Set after load, because the prerendered page doesn't know the query string.
  useEffect(() => {
    const plan = plans.find((p) => p.slug === params.get('plan'))
    const service = services.find((s) => s.slug === params.get('service'))
    const product = products.find((p) => p.slug === params.get('product'))
    const interest = plan?.name || service?.title || product?.name
    if (interest) setForm((f) => (f.interest ? f : { ...f, interest }))
  }, [params, plans, services, products])

  useEffect(() => { if (state === 'sent') done.current?.focus() }, [state])

  const input = (name) => ({
    id: name, name, value: form[name],
    onChange: (e) => setForm((f) => ({ ...f, [name]: e.target.value })),
    'aria-invalid': error?.fields?.[name] ? true : undefined,
    'aria-describedby': error?.fields?.[name] ? `${name}-error` : undefined,
    className: 'field',
  })
  const problem = (name) => error?.fields?.[name] && (
    <p id={`${name}-error`} className="mt-1.5 text-sm font-medium text-red-700">{LABELS[name] || error.fields[name]}</p>
  )

  async function submit(e) {
    e.preventDefault()
    if (state !== 'idle') return
    setError(null)
    setState('sending')
    const slow = setTimeout(() => setState('slow'), 5000)
    try {
      await sendEnquiry(form)
      setForm(EMPTY)
      setState('sent')
    } catch (err) {
      setError(err)
      setState('idle')
    } finally {
      clearTimeout(slow)
    }
  }

  if (state === 'sent') {
    return (
      <div ref={done} tabIndex={-1} role="status" className="self-start rounded-3xl bg-white p-7 text-body outline-none sm:p-10">
        <CircleCheck size={40} aria-hidden="true" className="mb-4 text-brand" />
        <p className="text-xl font-semibold text-ink">{contact.success_message}</p>
        <button className="btn btn-quiet mt-6" onClick={() => setState('idle')}>Send another message</button>
      </div>
    )
  }

  const group = (label, items, field) => items.length > 0 && (
    <optgroup label={label}>{items.map((x) => <option key={x.slug}>{x[field]}</option>)}</optgroup>
  )
  return (
    <form onSubmit={submit} className="grid min-w-0 gap-5 self-start rounded-3xl bg-white p-5 text-body shadow-2xl shadow-black/40 sm:grid-cols-2 sm:p-9">
      <div className="sm:col-span-2"><label htmlFor="name" className="label">Your name</label><input {...input('name')} required maxLength={120} autoComplete="name" />{problem('name')}</div>
      <div><label htmlFor="email" className="label">Email</label><input {...input('email')} type="email" required autoComplete="email" inputMode="email" />{problem('email')}</div>
      <div><label htmlFor="phone" className="label">Phone</label><input {...input('phone')} type="tel" required maxLength={25} autoComplete="tel" />{problem('phone')}</div>
      <div className="sm:col-span-2">
        <label htmlFor="interest" className="label">What are you interested in?</label>
        <select {...input('interest')}>
          <option value="">Not sure yet</option>
          {group('Plans', plans, 'name')}{group('Services', services, 'title')}{group('Products', products, 'name')}
        </select>
      </div>
      <div className="sm:col-span-2"><label htmlFor="message" className="label">Message</label><textarea {...input('message')} required rows={5} maxLength={4000} />{problem('message')}</div>
      <div aria-hidden="true" className="absolute -left-[9999px]"><label htmlFor="website">Leave this empty</label><input {...input('website')} tabIndex={-1} autoComplete="off" /></div>
      <div className="sm:col-span-2">
        {error && (
          <p role="alert" className="mb-4 rounded-xl bg-red-50 p-4 text-red-800">
            {error.message} {(!error.status || error.status >= 500) && contact.phones[0] && <>You can also call <a className="font-semibold underline" href={telHref(contact.phones[0])}>{contact.phones[0]}</a>.</>}
          </p>
        )}
        <button className="btn btn-primary w-full" disabled={state !== 'idle'}>{state === 'idle' ? 'Send message' : 'Sending…'}</button>
        <p role="status" className="mt-3 min-h-6 text-sm">{state === 'slow' && 'Still sending. This can take up to a minute.'}</p>
      </div>
    </form>
  )
}
