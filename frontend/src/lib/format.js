export function money(amount, currency = 'USD') {
  return new Intl.NumberFormat('en-US', {
    style: 'currency', currency, minimumFractionDigits: Number.isInteger(amount) ? 0 : 2,
  }).format(amount)
}
export const telHref = (phone) => `tel:${phone.replace(/[^\d+]/g, '')}`
export const plural = (n, word) => `${n} ${word}${n === 1 ? '' : 's'}`
export const paragraphs = (text) => (text || '').split(/\n\s*\n/).filter(Boolean)
