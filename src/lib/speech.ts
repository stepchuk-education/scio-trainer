/* Pronunciation with the device's own voices (Web Speech API): free, works offline on most phones.
   British English when the device has it. */

export const canSpeak = () => typeof window !== 'undefined' && 'speechSynthesis' in window

/** The most natural English voice the device has: “Premium/Enhanced/Neural/Natural” voices first
 *  (iPhone downloads them in Settings → Accessibility → Spoken Content → Voices), British before American. */
export function pickVoice(): SpeechSynthesisVoice | undefined {
  const vs = window.speechSynthesis.getVoices().filter((v) => /^en/i.test(v.lang))
  const score = (v: SpeechSynthesisVoice) =>
    (/(premium|enhanced|neural|natural)/i.test(v.name) ? 100 : 0)
    + (/en[-_]GB/i.test(v.lang) ? 20 : /en[-_](US|AU|IE)/i.test(v.lang) ? 10 : 0)
    + (/(Serena|Kate|Daniel|Martha|Arthur|Stephanie|Google UK English Female|Google UK English Male|Sonia|Libby|Ryan)/i.test(v.name) ? 15 : 0)
    + (/(Fred|Albert|Bad News|Bells|Boing|Bubbles|Cellos|Good News|Jester|Organ|Superstar|Trinoids|Whisper|Wobble|Zarvox|Junior|Ralph)/i.test(v.name) ? -200 : 0) // novelty voices
    + (v.localService ? 2 : 0)
  return vs.sort((a, b) => score(b) - score(a))[0]
}
if (canSpeak()) window.speechSynthesis.onvoiceschanged = () => { /* voices load late on some browsers */ }

/** “threaten → threatening” is read as “threaten, threatening”; notes in brackets are skipped. */
export const spoken = (en: string) => en.replace(/\([^)]*\)/g, '').replace(/\s*→\s*/g, ', ').replace(/\s+/g, ' ').trim()

/** Separate pieces of a card: “threaten → threatening” → [threaten, threatening]; “although / even though” → two. */
export const spokenParts = (en: string) =>
  en.replace(/\([^)]*\)/g, '').replace(/\bsth\b/g, 'something').replace(/\bsb\b/g, 'somebody')
    .split(/\s*(?:→|\/|;)\s*/).map((x) => x.replace(/\s+/g, ' ').trim()).filter(Boolean)

/** Read the pieces one by one with a short pause, so two words never run together. */
export function speakParts(parts: string[], rate = 0.9, pauseMs = 450) {
  if (!canSpeak() || !parts.length) return
  const s = window.speechSynthesis
  s.cancel()
  const v = pickVoice()
  let k = 0
  const next = () => {
    if (k >= parts.length) return
    const u = new SpeechSynthesisUtterance(parts[k++])
    if (v) u.voice = v
    u.lang = v?.lang ?? 'en-GB'
    u.rate = rate
    u.onend = () => { if (k < parts.length) setTimeout(next, pauseMs) }
    s.speak(u)
  }
  next()
}

export function speak(text: string, rate = 0.9) {
  if (!canSpeak() || !text.trim()) return
  const s = window.speechSynthesis
  s.cancel()
  const u = new SpeechSynthesisUtterance(text)
  const v = pickVoice()
  if (v) u.voice = v
  u.lang = v?.lang ?? 'en-GB'
  u.rate = rate
  s.speak(u)
}

const AUTO = 'scio.autoSpeak'
export const autoSpeak = () => localStorage.getItem(AUTO) !== '0'
export const setAutoSpeak = (on: boolean) => localStorage.setItem(AUTO, on ? '1' : '0')
