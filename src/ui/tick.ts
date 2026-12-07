/* A very short, quiet “tick” for hovering list rows (Web Audio, no files). Desktop only, can be muted. */
let ctx: AudioContext | null = null
let last = 0
const KEY = 'scio.uiSound'
export const uiSoundOn = () => localStorage.getItem(KEY) !== '0'
export const setUiSound = (on: boolean) => localStorage.setItem(KEY, on ? '1' : '0')

export function tick(pitch = 880) {
  if (!uiSoundOn() || typeof window === 'undefined' || !window.matchMedia?.('(hover: hover)').matches) return
  const now = performance.now()
  if (now - last < 60) return
  last = now
  try {
    ctx ??= new AudioContext()
    if (ctx.state === 'suspended') void ctx.resume()
    const o = ctx.createOscillator(), g = ctx.createGain()
    o.type = 'sine'; o.frequency.value = pitch
    g.gain.setValueAtTime(0.0001, ctx.currentTime)
    g.gain.exponentialRampToValueAtTime(0.05, ctx.currentTime + 0.005)
    g.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + 0.06)
    o.connect(g).connect(ctx.destination)
    o.start(); o.stop(ctx.currentTime + 0.07)
  } catch { /* audio not available */ }
}
