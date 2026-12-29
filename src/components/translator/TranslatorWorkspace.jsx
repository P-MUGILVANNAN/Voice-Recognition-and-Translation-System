import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import {
  ArrowLeftRight,
  Mic,
  MicOff,
  Volume2,
  Pause,
  Play,
  Square,
  Copy,
  Download,
  Star,
  RotateCcw,
  Trash2,
  Sparkles,
  AlertCircle,
  SlidersHorizontal,
  Info,
} from 'lucide-react'
import { Link } from 'react-router-dom'
import { LanguageSelector } from './LanguageSelector'
import { WaveformIndicator } from './WaveformIndicator'
import { useAuth } from '../../hooks/useAuth'
import { useToast } from '../../context/ToastContext'
import { useSpeechRecognition } from '../../hooks/useSpeechRecognition'
import { useSpeechSynthesis } from '../../hooks/useSpeechSynthesis'
import { useTranslation } from '../../hooks/useTranslation'
import { toggleFavouriteTranslation } from '../../services/historyService'
import {
  getLanguageByCode,
  MAX_TRANSLATION_CHARACTERS,
} from '../../constants/languages'
import { copyToClipboard, downloadTextFile } from '../../utils/download'
import { addRecentLanguage, getRecentLanguages } from '../../utils/storage'

export function TranslatorWorkspace({
  initialSourceText = '',
  initialSourceLang,
  initialTargetLang,
  compact = false,
}) {
  const { user, preferences } = useAuth()
  const toast = useToast()

  const [sourceLang, setSourceLang] = useState(
    initialSourceLang || preferences?.default_source_language || 'en'
  )
  const [targetLang, setTargetLang] = useState(
    initialTargetLang || preferences?.default_target_language || 'ta'
  )
  const [sourceText, setSourceText] = useState(initialSourceText)
  const [translatedText, setTranslatedText] = useState('')
  const [inputType, setInputType] = useState('text')
  const [autoTranslate, setAutoTranslate] = useState(preferences?.auto_translate ?? true)
  const [recentLangs, setRecentLangs] = useState(() => getRecentLanguages())
  const [savedTranslation, setSavedTranslation] = useState(null)
  const [showSpeechSettings, setShowSpeechSettings] = useState(false)

  // Local speech synthesis controls
  const [speechRate, setSpeechRate] = useState(preferences?.speech_rate ?? 1.0)
  const [speechPitch, setSpeechPitch] = useState(preferences?.speech_pitch ?? 1.0)
  const [speechVolume, setSpeechVolume] = useState(preferences?.speech_volume ?? 1.0)
  const [selectedVoiceURI, setSelectedVoiceURI] = useState('')

  const sourceLangObj = useMemo(() => getLanguageByCode(sourceLang), [sourceLang])
  const targetLangObj = useMemo(() => getLanguageByCode(targetLang), [targetLang])

  const {
    translate,
    loading: translating,
    error: translationError,
    clearError: clearTranslationError,
    quotaInfo,
    guestRemaining,
  } = useTranslation()

  const {
    isSupported: ttsSupported,
    voices,
    status: ttsStatus,
    activeId: ttsActiveId,
    error: ttsError,
    clearError: clearTtsError,
    getVoicesForLanguage,
    speak,
    pause,
    resume,
    stop: stopSpeech,
  } = useSpeechSynthesis()

  const compatibleTargetVoices = useMemo(
    () => getVoicesForLanguage(targetLangObj.speechSynthesisLang),
    [getVoicesForLanguage, targetLangObj.speechSynthesisLang]
  )

  const compatibleSourceVoices = useMemo(
    () => getVoicesForLanguage(sourceLangObj.speechSynthesisLang),
    [getVoicesForLanguage, sourceLangObj.speechSynthesisLang]
  )

  const autoTranslateRef = useRef(autoTranslate)
  useEffect(() => {
    autoTranslateRef.current = autoTranslate
  }, [autoTranslate])

  const latestSourceTextRef = useRef(sourceText)
  useEffect(() => {
    latestSourceTextRef.current = sourceText
  }, [sourceText])

  const performTranslation = useCallback(
    async (textOverride, modeOverride) => {
      const textToTranslate = (textOverride ?? latestSourceTextRef.current).trim()
      if (!textToTranslate) {
        toast.error('Please enter or speak some text first.')
        return
      }
      try {
        const res = await translate({
          text: textToTranslate,
          sourceLanguage: sourceLang,
          targetLanguage: targetLang,
          inputType: modeOverride || inputType,
        })
        if (res) {
          setTranslatedText(res.translatedText)
          setSavedTranslation(res.savedRecord || null)
        }
      } catch {
        // Error state is handled and displayed via translationError
      }
    },
    [translate, sourceLang, targetLang, inputType, toast]
  )

  const {
    isSupported: sttSupported,
    status: sttStatus,
    isListening,
    interimTranscript,
    error: sttError,
    clearError: clearSttError,
    startListening,
    stopListening,
  } = useSpeechRecognition({
    lang: sourceLangObj.speechRecognitionLang,
    onFinalResult: (segment) => {
      setInputType('voice')
      setSourceText((prev) => {
        const combined = prev.trim() ? `${prev.trim()} ${segment}` : segment
        return combined.slice(0, MAX_TRANSLATION_CHARACTERS)
      })
    },
    onRecognitionEnd: (sessionTranscript) => {
      if (autoTranslateRef.current && sessionTranscript?.trim()) {
        const fullText = latestSourceTextRef.current.trim()
        if (fullText) {
          performTranslation(fullText, 'voice')
        }
      }
    },
  })

  useEffect(() => {
    setSelectedVoiceURI('')
  }, [targetLang])

  const handleSourceLangChange = (code) => {
    if (code === targetLang) {
      setTargetLang(sourceLang)
    }
    setSourceLang(code)
    setRecentLangs(addRecentLanguage(code))
    clearTranslationError()
  }

  const handleTargetLangChange = (code) => {
    if (code === sourceLang) {
      setSourceLang(targetLang)
    }
    setTargetLang(code)
    setRecentLangs(addRecentLanguage(code))
    clearTranslationError()
  }

  const handleSwapLanguages = () => {
    stopSpeech()
    if (isListening) stopListening()
    setSourceLang(targetLang)
    setTargetLang(sourceLang)
    if (translatedText) {
      setSourceText(translatedText)
      setTranslatedText(sourceText)
    }
    clearTranslationError()
  }

  const handleToggleMic = async () => {
    clearSttError()
    clearTranslationError()
    if (isListening) {
      stopListening()
    } else {
      stopSpeech()
      await startListening()
    }
  }

  const handleClear = () => {
    if (isListening) stopListening()
    stopSpeech()
    setSourceText('')
    setTranslatedText('')
    setSavedTranslation(null)
    setInputType('text')
    clearTranslationError()
    clearSttError()
    clearTtsError()
  }

  const handleCopy = async (text, label) => {
    try {
      const ok = await copyToClipboard(text)
      if (ok) toast.success(`${label} copied to clipboard.`)
    } catch {
      toast.error('Unable to copy text.')
    }
  }

  const handleDownload = () => {
    if (!translatedText) return
    const content = [
      'VoiceBridge AI Translation Export',
      `Date: ${new Date().toLocaleString()}`,
      `Source (${sourceLangObj.name}):`,
      sourceText,
      '',
      `Translation (${targetLangObj.name}):`,
      translatedText,
    ].join('\n')
    downloadTextFile(`translation-${sourceLang}-to-${targetLang}.txt`, content)
    toast.success('Translation downloaded.')
  }

  const handleToggleFavourite = async () => {
    if (!user) {
      toast.info('Sign in to save favourite translations.')
      return
    }
    if (!savedTranslation?.id) {
      toast.info('Enable "Save History" in Settings to bookmark translations.')
      return
    }
    try {
      const updated = await toggleFavouriteTranslation(
        savedTranslation.id,
        !savedTranslation.is_favourite
      )
      setSavedTranslation(updated)
      toast.success(
        updated.is_favourite ? 'Added to favourites.' : 'Removed from favourites.'
      )
    } catch {
      toast.error('Could not update favourite status.')
    }
  }

  const handleSpeakSource = () => {
    if (ttsActiveId === 'source' && ttsStatus === 'speaking') {
      pause()
      return
    }
    if (ttsActiveId === 'source' && ttsStatus === 'paused') {
      resume()
      return
    }
    speak({
      text: sourceText,
      lang: sourceLangObj.speechSynthesisLang,
      rate: speechRate,
      pitch: speechPitch,
      volume: speechVolume,
      id: 'source',
    })
  }

  const handleSpeakTarget = () => {
    if (ttsActiveId === 'target' && ttsStatus === 'speaking') {
      pause()
      return
    }
    if (ttsActiveId === 'target' && ttsStatus === 'paused') {
      resume()
      return
    }
    speak({
      text: translatedText,
      lang: targetLangObj.speechSynthesisLang,
      voiceURI: selectedVoiceURI,
      rate: speechRate,
      pitch: speechPitch,
      volume: speechVolume,
      id: 'target',
    })
  }

  const charCount = sourceText.length
  const sameLanguage = sourceLang === targetLang

  return (
    <div className="space-y-4">
      {/* Guest & Quota Banner */}
      {!compact && (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-slate-200 bg-white px-4 py-3 text-xs text-slate-600 shadow-2xs">
          <div className="flex items-center gap-2">
            <Info className="h-4 w-4 text-[#4F46E5] shrink-0" />
            <span>
              Browser speech recognition &amp; MyMemory translation may process audio/text remotely.
              Raw microphone audio is never stored.
            </span>
          </div>
          <div className="flex items-center gap-3 font-medium">
            {guestRemaining !== null && (
              <span className="rounded-full bg-indigo-50 px-2.5 py-1 text-[#4F46E5]">
                Guest preview: {guestRemaining} left today{' '}
                <Link to="/register" className="underline ml-1">
                  Sign up
                </Link>
              </span>
            )}
            {quotaInfo && (
              <span className="rounded-full bg-slate-100 px-2.5 py-1 text-slate-700">
                Daily shared quota: {quotaInfo.remaining.toLocaleString()} /{' '}
                {quotaInfo.limit.toLocaleString()} chars left
              </span>
            )}
          </div>
        </div>
      )}

      {/* Language Selection Bar */}
      <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-xs">
        <div className="grid grid-cols-1 md:grid-cols-[1fr_auto_1fr] items-end gap-3">
          <LanguageSelector
            id="source-language-select"
            label="Source Language"
            value={sourceLang}
            onChange={handleSourceLangChange}
            recentLanguages={recentLangs}
            disabled={isListening || translating}
          />

          <div className="flex justify-center">
            <button
              type="button"
              onClick={handleSwapLanguages}
              disabled={translating}
              className="inline-flex h-10 w-10 items-center justify-center rounded-xl border border-slate-200 bg-slate-50 text-slate-700 hover:bg-indigo-50 hover:text-[#4F46E5] hover:border-indigo-200 transition-colors disabled:opacity-50"
              aria-label="Swap source and target languages"
              title="Swap Languages"
            >
              <ArrowLeftRight className="h-4 w-4" />
            </button>
          </div>

          <LanguageSelector
            id="target-language-select"
            label="Target Language"
            value={targetLang}
            onChange={handleTargetLangChange}
            recentLanguages={recentLangs}
            disabled={translating}
          />
        </div>
      </div>

      {/* Main Translator Panels */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        {/* Source Panel */}
        <div className="flex flex-col rounded-2xl border border-slate-200 bg-white p-4 sm:p-5 shadow-xs">
          <div className="flex items-center justify-between gap-2 pb-3 border-b border-slate-100">
            <div className="flex items-center gap-2">
              <span className="text-sm font-semibold text-[#0F172A]">
                {sourceLangObj.name}
              </span>
              {isListening && (
                <span className="inline-flex items-center gap-1.5 rounded-full bg-red-50 px-2.5 py-0.5 text-xs font-medium text-[#DC2626]">
                  <span className="h-2 w-2 rounded-full bg-[#DC2626] animate-pulse" />
                  Listening
                </span>
              )}
              {sttStatus === 'processing' && (
                <span className="inline-flex items-center rounded-full bg-amber-50 px-2.5 py-0.5 text-xs font-medium text-amber-700">
                  Starting mic...
                </span>
              )}
            </div>
            <WaveformIndicator active={isListening} />
          </div>

          <div className="relative flex-1 py-3">
            <textarea
              value={sourceText}
              onChange={(e) => {
                setSourceText(e.target.value.slice(0, MAX_TRANSLATION_CHARACTERS))
                setInputType('text')
                clearTranslationError()
              }}
              dir={sourceLangObj.rtl ? 'rtl' : 'ltr'}
              rows={compact ? 4 : 6}
              placeholder={
                sttSupported
                  ? 'Speak using the microphone or type text here...'
                  : 'Type text here to translate (speech recognition is unsupported in this browser)...'
              }
              className="w-full resize-none bg-transparent text-base text-[#0F172A] placeholder:text-slate-400 focus:outline-none leading-relaxed"
              aria-label="Source text input"
            />
            {interimTranscript && (
              <p className="mt-2 rounded-lg bg-indigo-50/70 px-3 py-1.5 text-sm italic text-[#4F46E5]">
                {interimTranscript}...
              </p>
            )}
          </div>

          {/* Speech Recognition Error / Browser Support Notice */}
          {!sttSupported && (
            <div className="mb-3 rounded-xl border border-amber-200 bg-amber-50 px-3 py-2 text-xs text-amber-800">
              Web Speech Recognition is not supported in this browser. Please use Chrome or Edge for
              microphone input, or type your text manually above.
            </div>
          )}

          {sttError && (
            <div className="mb-3 flex items-start gap-2 rounded-xl border border-red-200 bg-red-50 px-3 py-2 text-xs text-[#DC2626]">
              <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" />
              <span>{sttError}</span>
            </div>
          )}

          {/* Source Controls */}
          <div className="flex flex-wrap items-center justify-between gap-2 pt-3 border-t border-slate-100">
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={handleToggleMic}
                disabled={!sttSupported}
                className={`inline-flex items-center gap-2 rounded-xl px-3.5 py-2 text-sm font-medium transition-colors disabled:opacity-50 ${
                  isListening
                    ? 'bg-[#DC2626] text-white hover:bg-red-700'
                    : 'bg-indigo-50 text-[#4F46E5] hover:bg-indigo-100'
                }`}
              >
                {isListening ? (
                  <>
                    <MicOff className="h-4 w-4" />
                    Stop Mic
                  </>
                ) : (
                  <>
                    <Mic className="h-4 w-4" />
                    Speak
                  </>
                )}
              </button>

              <button
                type="button"
                onClick={handleSpeakSource}
                disabled={!sourceText.trim() || !ttsSupported || compatibleSourceVoices.length === 0}
                title={
                  compatibleSourceVoices.length === 0 && voices.length > 0
                    ? `No voice available for ${sourceLangObj.name}`
                    : 'Listen to original text'
                }
                className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 px-3 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-40"
                aria-label="Listen to original text"
              >
                {ttsActiveId === 'source' && ttsStatus === 'speaking' ? (
                  <Pause className="h-4 w-4" />
                ) : (
                  <Volume2 className="h-4 w-4" />
                )}
              </button>

              {sourceText && (
                <button
                  type="button"
                  onClick={handleClear}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 px-3 py-2 text-sm font-medium text-slate-600 hover:bg-slate-50"
                  aria-label="Clear text"
                  title="Clear"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              )}
            </div>

            <div className="flex items-center gap-3">
              <span
                className={`text-xs font-medium ${
                  charCount > MAX_TRANSLATION_CHARACTERS * 0.9 ? 'text-[#DC2626]' : 'text-slate-400'
                }`}
              >
                {charCount} / {MAX_TRANSLATION_CHARACTERS}
              </span>

              <button
                type="button"
                onClick={() => performTranslation()}
                disabled={translating || !sourceText.trim() || sameLanguage}
                className="inline-flex items-center gap-2 rounded-xl bg-[#4F46E5] px-4 py-2 text-sm font-medium text-white shadow-xs hover:bg-indigo-700 disabled:opacity-50 transition-colors"
              >
                <Sparkles className="h-4 w-4" />
                {translating ? 'Translating...' : 'Translate'}
              </button>
            </div>
          </div>

          <div className="mt-2.5 flex items-center justify-between text-xs text-slate-500">
            <label className="inline-flex items-center gap-2 cursor-pointer select-none">
              <input
                type="checkbox"
                checked={autoTranslate}
                onChange={(e) => setAutoTranslate(e.target.checked)}
                className="rounded border-slate-300 text-[#4F46E5] focus:ring-[#4F46E5]"
              />
              Auto-translate when voice stops
            </label>
          </div>
        </div>

        {/* Target Output Panel */}
        <div className="flex flex-col rounded-2xl border border-slate-200 bg-white p-4 sm:p-5 shadow-xs">
          <div className="flex items-center justify-between gap-2 pb-3 border-b border-slate-100">
            <span className="text-sm font-semibold text-[#0F172A]">
              {targetLangObj.name}
            </span>
            <button
              type="button"
              onClick={() => setShowSpeechSettings((s) => !s)}
              className="inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1 text-xs font-medium text-slate-600 hover:bg-slate-100"
            >
              <SlidersHorizontal className="h-3.5 w-3.5" />
              Voice Settings
            </button>
          </div>

          {showSpeechSettings && (
            <div className="mt-3 rounded-xl border border-slate-100 bg-slate-50 p-3 space-y-2.5 text-xs">
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <label className="block">
                  <span className="text-slate-600 font-medium">Speed: {speechRate}x</span>
                  <input
                    type="range"
                    min="0.5"
                    max="2"
                    step="0.1"
                    value={speechRate}
                    onChange={(e) => setSpeechRate(Number(e.target.value))}
                    className="w-full accent-[#4F46E5]"
                  />
                </label>
                <label className="block">
                  <span className="text-slate-600 font-medium">Pitch: {speechPitch}</span>
                  <input
                    type="range"
                    min="0.5"
                    max="2"
                    step="0.1"
                    value={speechPitch}
                    onChange={(e) => setSpeechPitch(Number(e.target.value))}
                    className="w-full accent-[#4F46E5]"
                  />
                </label>
                <label className="block">
                  <span className="text-slate-600 font-medium">
                    Volume: {Math.round(speechVolume * 100)}%
                  </span>
                  <input
                    type="range"
                    min="0"
                    max="1"
                    step="0.1"
                    value={speechVolume}
                    onChange={(e) => setSpeechVolume(Number(e.target.value))}
                    className="w-full accent-[#4F46E5]"
                  />
                </label>
              </div>
              {compatibleTargetVoices.length > 0 && (
                <label className="block">
                  <span className="text-slate-600 font-medium">Available Voice</span>
                  <select
                    value={selectedVoiceURI}
                    onChange={(e) => setSelectedVoiceURI(e.target.value)}
                    className="mt-1 w-full rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs text-slate-700"
                  >
                    <option value="">Default ({compatibleTargetVoices[0]?.name})</option>
                    {compatibleTargetVoices.map((v) => (
                      <option key={v.voiceURI} value={v.voiceURI}>
                        {v.name} ({v.lang})
                      </option>
                    ))}
                  </select>
                </label>
              )}
            </div>
          )}

          <div className="flex-1 py-3 min-h-[140px]">
            {translating ? (
              <div className="animate-pulse space-y-2.5 pt-1">
                <div className="h-4 w-3/4 rounded bg-slate-200" />
                <div className="h-4 w-1/2 rounded bg-slate-200" />
              </div>
            ) : translationError ? (
              <div className="rounded-xl border border-red-200 bg-red-50 p-3.5 text-sm text-[#DC2626] space-y-2">
                <div className="flex items-start gap-2">
                  <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" />
                  <span>{translationError}</span>
                </div>
                <button
                  type="button"
                  onClick={() => performTranslation()}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-white px-3 py-1.5 text-xs font-medium text-[#DC2626] border border-red-200 hover:bg-red-50"
                >
                  <RotateCcw className="h-3.5 w-3.5" />
                  Retry Translation
                </button>
              </div>
            ) : translatedText ? (
              <p
                dir={targetLangObj.rtl ? 'rtl' : 'ltr'}
                className="text-base text-[#0F172A] leading-relaxed whitespace-pre-wrap"
              >
                {translatedText}
              </p>
            ) : (
              <p className="text-base text-slate-400">
                Translated output will appear here...
              </p>
            )}
          </div>

          {voices.length > 0 && compatibleTargetVoices.length === 0 && (
            <div className="mb-3 rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs text-slate-600">
              No compatible text-to-speech voice is installed on this browser for{' '}
              <strong>{targetLangObj.name}</strong>. Written translation still works normally.
            </div>
          )}

          {ttsError && (
            <div className="mb-3 rounded-xl border border-red-200 bg-red-50 px-3 py-2 text-xs text-[#DC2626]">
              {ttsError}
            </div>
          )}

          {/* Output Controls */}
          <div className="flex flex-wrap items-center justify-between gap-2 pt-3 border-t border-slate-100">
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={handleSpeakTarget}
                disabled={
                  !translatedText ||
                  !ttsSupported ||
                  (voices.length > 0 && compatibleTargetVoices.length === 0)
                }
                className="inline-flex items-center gap-1.5 rounded-xl bg-indigo-50 px-3.5 py-2 text-sm font-medium text-[#4F46E5] hover:bg-indigo-100 disabled:opacity-40"
              >
                {ttsActiveId === 'target' && ttsStatus === 'speaking' ? (
                  <>
                    <Pause className="h-4 w-4" />
                    Pause
                  </>
                ) : ttsActiveId === 'target' && ttsStatus === 'paused' ? (
                  <>
                    <Play className="h-4 w-4" />
                    Resume
                  </>
                ) : (
                  <>
                    <Volume2 className="h-4 w-4" />
                    Listen
                  </>
                )}
              </button>

              {(ttsStatus === 'speaking' || ttsStatus === 'paused') && (
                <button
                  type="button"
                  onClick={stopSpeech}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 px-3 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
                  aria-label="Stop speech playback"
                >
                  <Square className="h-3.5 w-3.5" />
                  Stop
                </button>
              )}
            </div>

            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => handleCopy(translatedText, 'Translation')}
                disabled={!translatedText}
                className="rounded-xl border border-slate-200 p-2 text-slate-600 hover:bg-slate-50 disabled:opacity-40"
                title="Copy translated text"
                aria-label="Copy translated text"
              >
                <Copy className="h-4 w-4" />
              </button>
              <button
                type="button"
                onClick={handleDownload}
                disabled={!translatedText}
                className="rounded-xl border border-slate-200 p-2 text-slate-600 hover:bg-slate-50 disabled:opacity-40"
                title="Download translation"
                aria-label="Download translation"
              >
                <Download className="h-4 w-4" />
              </button>
              <button
                type="button"
                onClick={handleToggleFavourite}
                disabled={!translatedText}
                className={`rounded-xl border p-2 transition-colors disabled:opacity-40 ${
                  savedTranslation?.is_favourite
                    ? 'border-amber-200 bg-amber-50 text-amber-500'
                    : 'border-slate-200 text-slate-600 hover:bg-slate-50'
                }`}
                title="Save to favourites"
                aria-label="Save to favourites"
              >
                <Star
                  className="h-4 w-4"
                  fill={savedTranslation?.is_favourite ? 'currentColor' : 'none'}
                />
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
