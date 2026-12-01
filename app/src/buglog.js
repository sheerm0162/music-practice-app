// What a bug report needs (#110): the last pages + the last errors. Kept in memory only, sent only with a report.
const errors = []
const pages = []
export const APP_VERSION = '0.11'

function add(list, item, max) {
  list.push(item)
  if (list.length > max) list.shift()
}
const now = () => new Date().toISOString().slice(11, 19)
const text = (e) => String(e?.stack || e?.message || e).slice(0, 600)

window.addEventListener('error', (e) => add(errors, `${now()} ${text(e.error || e.message)}`, 8))
window.addEventListener('unhandledrejection', (e) => add(errors, `${now()} ${text(e.reason)}`, 8))

export function logPage(page) {
  if (pages.at(-1)?.split(' ')[1] !== page) add(pages, `${now()} ${page}`, 10)
}

export function bugInfo() {
  return {
    version: APP_VERSION,
    pages,
    errors,
    device: navigator.userAgent,
    screen: `${innerWidth}x${innerHeight}`,
    dark: matchMedia('(prefers-color-scheme: dark)').matches,
    homeScreen: matchMedia('(display-mode: standalone)').matches || navigator.standalone === true,
    online: navigator.onLine,
  }
}
