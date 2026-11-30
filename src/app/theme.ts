export type Theme = 'auto' | 'light' | 'dark'
const KEY = 'scio.theme'

export const getTheme = (): Theme => (localStorage.getItem(KEY) as Theme) || 'auto'

export function applyTheme(t: Theme = getTheme()) {
  const dark = t === 'dark' || (t === 'auto' && window.matchMedia('(prefers-color-scheme: dark)').matches)
  document.documentElement.classList.toggle('dark', dark)
  document.querySelector('meta[name="theme-color"]')?.setAttribute('content', dark ? '#141414' : '#F4F3EF')
}

export function setTheme(t: Theme) {
  localStorage.setItem(KEY, t)
  applyTheme(t)
}

window.matchMedia('(prefers-color-scheme: dark)').addEventListener('change', () => applyTheme())
