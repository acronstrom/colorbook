import { useSyncExternalStore } from 'react'
import { guideById } from '../guides'
import { useBoard } from '../store'

/**
 * Reads the drawing guides aloud with the device's own Swedish voice (works offline
 * on iPad). iOS blocks speech until it has once been started inside a tap handler, so
 * the taps that open a guide or turn the sound on call `speak` directly.
 */
const synth: SpeechSynthesis | undefined = window.speechSynthesis

const isSwedish = (v: SpeechSynthesisVoice) => /^sv\b/i.test(v.lang.replace('_', '-'))

/** Safari can drop the end callback (and the sound) if the utterance is garbage collected. */
let current: SpeechSynthesisUtterance | null = null
let startedAt = 0

/** Same text again this soon = the tap handler and the panel's effect asking for the same thing. */
const REPEAT_MS = 500

export function speak(text: string) {
  if (!synth || !available()) return
  if (current?.text === text && performance.now() - startedAt < REPEAT_MS) return
  stopSpeaking()
  startedAt = performance.now()
  current = new SpeechSynthesisUtterance(text)
  current.lang = 'sv-SE'
  current.voice = synth.getVoices().find(isSwedish) ?? null
  current.rate = 0.9 // a little slower, for children
  synth.speak(current)
}

/** Speak a guide step from within a tap (see above), unless the sound is off. */
export function speakStep(guideId: string, step: number) {
  const say = guideById(guideId)?.steps[step].say
  if (say && useBoard.getState().guideSound) speak(say)
}

export function stopSpeaking() {
  if (synth && (synth.speaking || synth.pending)) synth.cancel()
  current = null
}

/**
 * False when the device has no Swedish voice: another language reading Swedish is
 * gibberish. The list may load late; until then we assume there is one.
 */
const available = () => {
  if (!synth) return false
  const voices = synth.getVoices()
  return voices.length === 0 || voices.some(isSwedish)
}
const subscribe = (fn: () => void) => {
  synth?.addEventListener?.('voiceschanged', fn)
  return () => synth?.removeEventListener?.('voiceschanged', fn)
}
export const useSpeechAvailable = () => useSyncExternalStore(subscribe, available)
