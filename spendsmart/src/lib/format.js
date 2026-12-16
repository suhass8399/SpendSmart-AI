export const fmt = n => (n < 0 ? '-' : '') + '₹' + Math.round(Math.abs(n)).toLocaleString('en-IN')
export const short = n => Math.abs(n) >= 1000 ? '₹' + (n / 1000).toFixed(0) + 'k' : '₹' + n
export const dateLabel = iso => new Date(iso + 'T00:00').toLocaleDateString('en-IN', { day: 'numeric', month: 'short' })
// Local-time date helpers (toISOString() is UTC and shifts the date/month for users in IST)
export const ymd = (d = new Date()) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
export const isoToday = () => ymd(new Date())
