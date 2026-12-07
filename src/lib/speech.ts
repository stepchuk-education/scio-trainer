/* Pronunciation with the device's own voices (Web Speech API): free, works offline on most phones.
   British English when the device has it. */

export const canSpeak = () => typeof window !== 'undefined' && 'speechSynthesis' in window

export function pickVoice(): SpeechSynthesisVoice | undefined {
  const vs = window.speechSynthesis.getVoices()
  const gb = vs.filter((v) => /en[-_]GB/i.test(v.lang))
  return gb.find((v) => /(Serena|Kate|Martha|Daniel|Google UK|Natural)/i.test(v.name)) ?? gb[0] ?? vs.find((v) => /^en/i.test(v.lang))
}
if (canSpeak()) window.speechSynthesis.onvoiceschanged = () => { /* voices load late on some browsers */ }

/** “threaten → threatening” is read as “threaten, threatening”; notes in brackets are skipped. */
export const spoken = (en: string) => en.replace(/\([^)]*\)/g, '').replace(/\s*→\s*/g, ', ').replace(/\s+/g, ' ').trim()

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
