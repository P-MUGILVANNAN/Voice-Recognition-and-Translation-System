import { useCallback, useEffect, useRef, useState } from 'react'

function getSpeechRecognitionConstructor() {
  if (typeof window === 'undefined') return null
  return window.SpeechRecognition || window.webkitSpeechRecognition || null
}

function mapSpeechError(errorCode) {
  switch (errorCode) {
    case 'not-allowed':
    case 'service-not-allowed':
      return 'Microphone permission was denied. Please allow microphone access in your browser settings.'
    case 'audio-capture':
      return 'No microphone was found or audio capture failed. Please check your microphone connection.'
    case 'no-speech':
      return 'No speech was detected. Please speak clearly into your microphone and try again.'
    case 'network':
      return 'Speech recognition network error. Please check your internet connection.'
    case 'language-not-supported':
      return 'The selected language is not supported for speech recognition by this browser.'
    case 'aborted':
      return ''
    default:
      return 'Speech recognition encountered an error. You can type your text manually instead.'
  }
}

export function useSpeechRecognition({ lang = 'en-US', onFinalResult, onRecognitionEnd } = {}) {
  const SpeechRecognitionCtor = getSpeechRecognitionConstructor()
  const isSupported = Boolean(SpeechRecognitionCtor)

  const [status, setStatus] = useState('stopped') // 'stopped' | 'listening' | 'processing'
  const [interimTranscript, setInterimTranscript] = useState('')
  const [error, setError] = useState('')

  const recognitionRef = useRef(null)
  const onFinalResultRef = useRef(onFinalResult)
  const onRecognitionEndRef = useRef(onRecognitionEnd)
  const lastProcessedSegmentRef = useRef('')
  const accumulatedFinalRef = useRef('')

  useEffect(() => {
    onFinalResultRef.current = onFinalResult
  }, [onFinalResult])

  useEffect(() => {
    onRecognitionEndRef.current = onRecognitionEnd
  }, [onRecognitionEnd])

  const stopListening = useCallback(() => {
    if (recognitionRef.current) {
      try {
        recognitionRef.current.stop()
      } catch {
        // Ignore if already stopped
      }
    }
    setInterimTranscript('')
    setStatus('stopped')
  }, [])

  const abortListening = useCallback(() => {
    if (recognitionRef.current) {
      try {
        recognitionRef.current.abort()
      } catch {
        // Ignore if already aborted
      }
      recognitionRef.current = null
    }
    setInterimTranscript('')
    setStatus('stopped')
  }, [])

  // Stop & clean up automatically when language changes or component unmounts
  useEffect(() => {
    return () => {
      abortListening()
    }
  }, [lang, abortListening])

  const startListening = useCallback(async (langOverride) => {
    setError('')
    const activeLang = typeof langOverride === 'string' && langOverride ? langOverride : lang

    if (!SpeechRecognitionCtor) {
      setError('Speech recognition is not supported in this browser. Please use Chrome, Edge, or type manually.')
      return false
    }

    // Request explicit microphone permission first when mediaDevices is available
    if (navigator.mediaDevices?.getUserMedia) {
      try {
        const stream = await navigator.mediaDevices.getUserMedia({ audio: true })
        stream.getTracks().forEach((track) => track.stop())
      } catch (permErr) {
        const msg =
          permErr?.name === 'NotAllowedError' || permErr?.name === 'PermissionDeniedError'
            ? 'Microphone permission was denied. Please allow microphone access to use voice input.'
            : 'Unable to access your microphone. Please check that a microphone is connected.'
        setError(msg)
        setStatus('stopped')
        return false
      }
    }

    abortListening()
    lastProcessedSegmentRef.current = ''
    accumulatedFinalRef.current = ''

    const recognition = new SpeechRecognitionCtor()
    recognition.lang = activeLang
    recognition.continuous = true
    recognition.interimResults = true
    recognition.maxAlternatives = 1

    recognition.onstart = () => {
      setStatus('listening')
      setError('')
    }

    recognition.onresult = (event) => {
      let interim = ''
      let newFinal = ''

      for (let i = event.resultIndex; i < event.results.length; i += 1) {
        const result = event.results[i]
        const transcript = result[0]?.transcript || ''
        if (result.isFinal) {
          const cleaned = transcript.trim()
          // Prevent duplicate consecutive final segments (common on some mobile browsers)
          if (cleaned && cleaned !== lastProcessedSegmentRef.current) {
            lastProcessedSegmentRef.current = cleaned
            newFinal += (newFinal ? ' ' : '') + cleaned
          }
        } else {
          interim += transcript
        }
      }

      setInterimTranscript(interim.trim())

      if (newFinal) {
        accumulatedFinalRef.current = accumulatedFinalRef.current
          ? `${accumulatedFinalRef.current} ${newFinal}`
          : newFinal
        onFinalResultRef.current?.(newFinal)
      }
    }

    recognition.onerror = (event) => {
      const friendly = mapSpeechError(event.error)
      if (friendly) setError(friendly)
      setInterimTranscript('')
      setStatus('stopped')
    }

    recognition.onend = () => {
      setInterimTranscript('')
      setStatus('stopped')
      recognitionRef.current = null
      onRecognitionEndRef.current?.(accumulatedFinalRef.current)
    }

    recognitionRef.current = recognition
    try {
      setStatus('processing')
      recognition.start()
      return true
    } catch {
      setStatus('stopped')
      setError('Could not start voice recognition. Please try again.')
      return false
    }
  }, [SpeechRecognitionCtor, lang, abortListening])

  return {
    isSupported,
    status,
    isListening: status === 'listening',
    interimTranscript,
    error,
    clearError: () => setError(''),
    startListening,
    stopListening,
    abortListening,
  }
}
