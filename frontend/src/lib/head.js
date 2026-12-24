// Title, description, canonical and structured data for each public page.
// Used by the prerenderer at build time and by useHead in the browser.
export const SITE_URL = (import.meta.env.VITE_SITE_URL || 'https://www.cstechitsolutions.com').replace(/\/$/, '')

export const publicPaths = (c) => [
  '/', '/services', ...c.services.map((s) => `/services/${s.slug}`), '/pricing', '/about', '/contact',
]

export function headFor(path, c) {
  const { site, seo, contact, headings, about } = c.settings
  const canonical = SITE_URL + (path === '/' ? '/' : path)
  const titled = (t) => `${t} | ${site.name}`
  const page = (title, description, jsonld) => ({ title, description: description || seo.description, canonical, jsonld })

  if (path === '/') {
    return page(seo.title, seo.description, [{
      '@context': 'https://schema.org', '@type': 'ProfessionalService', name: site.name, url: SITE_URL,
      image: `${SITE_URL}/img/og.png`, email: contact.email, telephone: contact.phones[0],
      address: contact.locations.map((l) => l.address),
    }, ...(c.faqs.length ? [{
      '@context': 'https://schema.org', '@type': 'FAQPage',
      mainEntity: c.faqs.map((f) => ({
        '@type': 'Question', name: f.question, acceptedAnswer: { '@type': 'Answer', text: f.answer },
      })),
    }] : [])])
  }
  if (path === '/services') return page(titled('Services'), headings.services_intro)
  if (path === '/pricing') {
    return page(titled('Pricing'), headings.pricing_intro, c.plans.map((p) => ({
      '@context': 'https://schema.org', '@type': 'Service', name: p.name,
      provider: { '@type': 'Organization', name: site.name },
      offers: { '@type': 'Offer', price: p.price, priceCurrency: site.currency, url: canonical },
    })))
  }
  if (path === '/about') return page(titled('About us'), about.body.split('\n')[0].slice(0, 300))
  if (path === '/contact') return page(titled('Contact'), headings.contact_intro)
  const service = c.services.find((s) => path === `/services/${s.slug}`)
  if (service) return page(titled(service.title), service.summary)
  return { title: titled('Page not found'), description: '', noindex: true }
}

export function applyHead(h) {
  document.title = h.title
  const set = (selector, tag, attrs) => {
    let el = document.head.querySelector(selector)
    if (!attrs) return el?.remove()
    if (!el) document.head.append((el = document.createElement(tag)))
    for (const [k, v] of Object.entries(attrs)) el.setAttribute(k, v)
  }
  set('meta[name=description]', 'meta', h.description && { name: 'description', content: h.description })
  set('meta[name=robots]', 'meta', h.noindex && { name: 'robots', content: 'noindex' })
  set('link[rel=canonical]', 'link', h.canonical && { rel: 'canonical', href: h.canonical })
}
