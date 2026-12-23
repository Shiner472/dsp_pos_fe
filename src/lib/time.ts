const pad = (value: number) => String(value).padStart(2, '0')
const toDate = (value: Date | string) => (typeof value === 'string' ? new Date(value) : value)

/** "2026-12-22", theo giờ của máy */
export function dateKey(value: Date | string = new Date()) {
  const d = toDate(value)
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`
}

/** "261222" */
export const shortDateKey = (value: Date | string = new Date()) =>
  dateKey(value).slice(2).replace(/-/g, '')

/** "08:05" */
export function formatTime(value: Date | string) {
  const d = toDate(value)
  return `${pad(d.getHours())}:${pad(d.getMinutes())}`
}

/** "22/12/2026" */
export const formatDate = (value: Date | string) => dateKey(value).split('-').reverse().join('/')

export const formatDateTime = (value: Date | string) => `${formatTime(value)} ${formatDate(value)}`
