// Describes the admin forms. Field names match backend/models.py.
import { ICONS } from '../lib/icons'

const published = { name: 'published', label: 'Show on the website', type: 'toggle', default: true }
const slug = (from) => ({ name: 'slug', label: 'Web address name', type: 'slug', from, required: true, help: 'Lowercase words joined with hyphens. Changing it breaks existing links to this item.' })
const prices = (required) => [
  { name: 'price', label: 'Price', type: 'money', required, help: required ? undefined : 'Leave empty to show no price.' },
  { name: 'compare_at_price', label: 'Crossed-out price', type: 'money', help: 'Optional. Must be higher than the price.' },
  { name: 'price_unit', label: 'Price is per', type: 'text', help: 'For example "mo" shows as "$249 / mo". Leave empty for a one-off price.' },
]

export const COLLECTIONS = {
  services: {
    label: 'Services', one: 'service', title: 'title', priced: true,
    fields: [
      { name: 'title', label: 'Name', type: 'text', required: true },
      { name: 'summary', label: 'Short description', type: 'textarea', rows: 3 },
      { name: 'description', label: 'Full description', type: 'textarea', rows: 8, help: 'Shown on the service page. Leave a blank line between paragraphs.' },
      { name: 'highlights', label: 'Highlights', type: 'lines', help: 'One per line.' },
      { name: 'image_url', label: 'Photo', type: 'image' },
      { name: 'icon', label: 'Icon', type: 'select', options: Object.keys(ICONS), default: 'briefcase' },
      ...prices(false), slug('title'), published,
    ],
  },
  plans: {
    label: 'Plans', one: 'plan', title: 'name', priced: true,
    fields: [
      { name: 'name', label: 'Name', type: 'text', required: true },
      ...prices(true),
      { name: 'months', label: 'Months', type: 'number', help: 'Used by "Find your plan" on the home page.' },
      { name: 'assistants', label: 'Assistants', type: 'number', help: 'Used by "Find your plan" on the home page.' },
      { name: 'features', label: "What's included", type: 'lines', rows: 10, help: 'One per line.' },
      { name: 'featured', label: 'Mark as featured', type: 'toggle', default: false },
      slug('name'), published,
    ],
  },
  products: {
    label: 'Products', one: 'product', title: 'name', priced: true,
    empty: 'The Products section stays hidden on the website until you add one.',
    fields: [
      { name: 'name', label: 'Name', type: 'text', required: true },
      { name: 'description', label: 'Description', type: 'textarea', rows: 4 },
      { name: 'image_url', label: 'Image', type: 'image' },
      ...prices(true), slug('name'), published,
    ],
  },
  faqs: {
    label: 'FAQs', one: 'question', title: 'question',
    fields: [
      { name: 'question', label: 'Question', type: 'text', required: true },
      { name: 'answer', label: 'Answer', type: 'textarea', rows: 7, required: true },
      published,
    ],
  },
  company_values: {
    label: 'Values', one: 'value', title: 'title',
    fields: [
      { name: 'title', label: 'Title', type: 'text', required: true },
      { name: 'body', label: 'Text', type: 'textarea', rows: 6 },
      { name: 'image_url', label: 'Image', type: 'image' },
      published,
    ],
  },
  steps: {
    label: 'How it works', one: 'step', title: 'title',
    fields: [
      { name: 'title', label: 'Step', type: 'text', required: true },
      { name: 'body', label: 'Text', type: 'textarea', rows: 4 },
      published,
    ],
  },
  interview_questions: {
    label: 'Practice questions', one: 'question', title: 'question',
    fields: [
      { name: 'question', label: 'Interview question', type: 'text', required: true },
      { name: 'tip', label: 'Tip for answering', type: 'textarea', rows: 5, required: true },
      published,
    ],
  },
  team_members: {
    label: 'Team', one: 'team member', title: 'name',
    fields: [
      { name: 'name', label: 'Name', type: 'text', required: true },
      { name: 'role', label: 'Job title', type: 'text' },
      { name: 'photo_url', label: 'Photo', type: 'image', help: 'Initials are shown when there is no photo.' },
      { name: 'bio', label: 'Short bio', type: 'textarea', rows: 3 },
      { name: 'linkedin_url', label: 'LinkedIn link', type: 'text' },
      published,
    ],
  },
}

const t = (name, label, extra) => ({ name, label, type: 'text', ...extra })
const area = (name, label, extra) => ({ name, label, type: 'textarea', rows: 3, ...extra })

export const SETTINGS = {
  hero: { label: 'Home page banner', fields: [t('title', 'Headline', { required: true }), area('subtitle', 'Text under the headline'), t('cta_label', 'Button text', { required: true }), { name: 'image_url', label: 'Photo', type: 'image' }, t('image_alt', 'Photo description')] },
  about: {
    label: 'About us',
    fields: [t('eyebrow', 'Small heading'), t('title', 'Heading', { required: true }),
      area('body', 'Text', { rows: 12, help: 'Leave a blank line between paragraphs. The home page shows the first one.' }),
      { name: 'image_url', label: 'Image', type: 'image' }, t('image_alt', 'Image description', { help: 'Read aloud to people who use a screen reader.' })],
  },
  contact: {
    label: 'Contact details',
    fields: [{ name: 'phones', label: 'Phone numbers', type: 'lines', rows: 3, help: 'One per line. The first is used for the Call button.' },
      t('email', 'Email', { required: true }), { name: 'hours', label: 'Opening hours', type: 'lines', rows: 3, help: 'One line each.' },
      { name: 'locations', label: 'Locations', type: 'group', one: 'location', fields: [t('label', 'Label'), t('address', 'Address', { required: true })] },
      t('success_message', 'Message shown after the contact form is sent', { required: true })],
  },
  headings: {
    label: 'Section headings',
    fields: [t('services_title', 'Services heading', { required: true }), area('services_intro', 'Services intro'),
      t('pricing_title', 'Pricing heading', { required: true }), area('pricing_intro', 'Pricing intro'),
      t('products_title', 'Products heading', { required: true }), area('products_intro', 'Products intro'),
      t('values_title', 'Values heading', { required: true }), area('values_intro', 'Values intro'),
      t('resume_title', 'Resume comparison heading', { required: true }), area('resume_intro', 'Resume comparison intro'),
      t('steps_title', 'How it works heading', { required: true }), area('steps_intro', 'How it works intro'),
      t('practice_title', 'Interview practice heading', { required: true }), area('practice_intro', 'Interview practice intro'),
      t('band_title', 'Closing banner heading', { required: true }), { name: 'band_image_url', label: 'Closing banner photo', type: 'image' },
      t('faq_title', 'FAQ heading', { required: true }), t('team_title', 'Team heading', { required: true }),
      t('contact_title', 'Contact heading', { required: true }), area('contact_intro', 'Contact intro')],
  },
  site: {
    label: 'Brand and announcement',
    fields: [t('name', 'Business name', { required: true }), t('tagline', 'Tagline'), { name: 'logo_url', label: 'Logo', type: 'image' },
      { name: 'currency', label: 'Currency', type: 'select', options: ['USD', 'INR', 'EUR', 'GBP', 'CAD', 'AUD'], help: 'Changes the symbol only. Prices are not converted.' },
      t('announcement', 'Announcement bar', { help: 'Shown at the top of every page. Leave empty to hide it.' }), t('announcement_link', 'Announcement link')],
  },
  seo: { label: 'Search engine listing', fields: [t('title', 'Home page title', { required: true }), area('description', 'Description', { help: 'Aim for under 160 characters.' })] },
}
