import { useCallback, useEffect, useMemo, useState } from 'react'

export function useSpeechSynthesis() {
  const isSupported = typeof window !== 'undefined' && 'speechSynthesis' in window
  const [voices, setVoices] = useState([])
  const [status, setStatus] = useState('idle') // 'idle' | 'speaking' | 'paused'
  const [activeId, setActiveId] = useState(null)
  const [error, setError] = useState('')

  useEffect(() => {
    if (!isSupported) return

    const loadVoices = () => {
      const available = window.speechSynthesis.getVoices() || []
      setVoices(available)
    }

    loadVoices()
    window.speechSynthesis.addEventListener?.('voiceschanged', loadVoices)
    return () => {
      window.speechSynthesis.removeEventListener?.('voiceschanged', loadVoices)
      window.speechSynthesis.cancel()
    }
  }, [isSupported])

  const getVoicesForLanguage = useCallback(
    (langLocale) => {
      if (!langLocale || voices.length === 0) return []
      const normalized = langLocale.toLowerCase()
      const base = normalized.split('-')[0]

      const exactMatches = voices.filter((v) => v.lang?.toLowerCase() === normalized)
      const baseMatches = voices.filter(
        (v) => v.lang?.toLowerCase() !== normalized && v.lang?.toLowerCase().startsWith(`${base}-`) || v.lang?.toLowerCase() === base
      )
      return [...exactMatches, ...baseMatches]
    },
    [voices]
  )

  const stop = useCallback(() => {
    if (!isSupported) return
    window.speechSynthesis.cancel()
    setStatus('idle')
    setActiveId(null)
  }, [isSupported])

  const pause = useCallback(() => {
    if (!isSupported) return
    if (window.speechSynthesis.speaking && !window.speechSynthesis.paused) {
      window.speechSynthesis.pause()
      setStatus('paused')
    }
  }, [isSupported])

  const resume = useCallback(() => {
    if (!isSupported) return
    if (window.speechSynthesis.paused) {
      window.speechSynthesis.resume()
      setStatus('speaking')
    }
  }, [isSupported])

  const speak = useCallback(
    ({
      text,
      lang = 'en-US',
      voiceURI = '',
      rate = 1.0,
      pitch = 1.0,
      volume = 1.0,
      id = 'default',
      onEnd,
    }) => {
      setError('')

      if (!isSupported) {
        setError('Text-to-speech is not supported in this browser.')
        return false
      }

      const trimmed = text?.trim()
      if (!trimmed) {
        setError('There is no text to read aloud.')
        return false
      }

      const compatibleVoices = getVoicesForLanguage(lang)
      if (voices.length > 0 && compatibleVoices.length === 0) {
        setError(
          `No compatible speech synthesis voice is installed for "${lang}" on this device/browser.`
        )
        return false
      }

      // Prevent multiple simultaneous speech outputs
      window.speechSynthesis.cancel()
      if (window.speechSynthesis.paused) {
        window.speechSynthesis.resume()
      }

      const utterance = new SpeechSynthesisUtterance(trimmed)
      utterance.lang = lang
      utterance.rate = Math.min(2, Math.max(0.5, Number(rate) || 1))
      utterance.pitch = Math.min(2, Math.max(0.5, Number(pitch) || 1))
      const parsedVolume = Number(volume)
      utterance.volume = Number.isFinite(parsedVolume)
        ? Math.min(1, Math.max(0, parsedVolume))
        : 1

      if (voiceURI) {
        const chosen = compatibleVoices.find((v) => v.voiceURI === voiceURI)
        if (chosen) utterance.voice = chosen
      } else if (compatibleVoices.length > 0) {
        utterance.voice = compatibleVoices[0]
      }

      utterance.onstart = () => {
        setStatus('speaking')
        setActiveId(id)
      }

      utterance.onend = () => {
        setStatus('idle')
        setActiveId(null)
        onEnd?.()
      }

      utterance.onerror = (event) => {
        setStatus('idle')
        setActiveId(null)
        if (event.error !== 'interrupted' && event.error !== 'canceled') {
          setError('Unable to play speech output in this browser.')
        }
        onEnd?.()
      }

      window.speechSynthesis.speak(utterance)
      return true
    },
    [isSupported, voices.length, getVoicesForLanguage]
  )

  return useMemo(
    () => ({
      isSupported,
      voices,
      status,
      isSpeaking: status === 'speaking',
      isPaused: status === 'paused',
      activeId,
      error,
      clearError: () => setError(''),
      getVoicesForLanguage,
      speak,
      pause,
      resume,
      stop,
    }),
    [
      isSupported,
      voices,
      status,
      activeId,
      error,
      getVoicesForLanguage,
      speak,
      pause,
      resume,
      stop,
    ]
  )
}
