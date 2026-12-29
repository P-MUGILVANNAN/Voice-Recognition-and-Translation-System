import { useCallback, useEffect, useRef, useState } from 'react'
import {
  Mic,
  MicOff,
  Volume2,
  Download,
  Trash2,
  Save,
  MessagesSquare,
  Send,
  AlertCircle,
} from 'lucide-react'
import { DashboardLayout } from '../../components/layout/DashboardLayout'
import { LanguageSelector } from '../../components/translator/LanguageSelector'
import { WaveformIndicator } from '../../components/translator/WaveformIndicator'
import { ConfirmDialog } from '../../components/common/ConfirmDialog'
import { useAuth } from '../../hooks/useAuth'
import { useToast } from '../../context/ToastContext'
import { useSpeechRecognition } from '../../hooks/useSpeechRecognition'
import { useSpeechSynthesis } from '../../hooks/useSpeechSynthesis'
import { translateText } from '../../services/translationService'
import {
  addConversationMessage,
  createConversation,
  fetchConversationMessages,
  fetchUserConversations,
} from '../../services/conversationService'
import { getLanguageByCode, getLanguageName } from '../../constants/languages'
import { downloadTextFile, formatDateTime } from '../../utils/download'
import { getFriendlyErrorMessage } from '../../utils/errorHandling'

export default function ConversationPage() {
  const { user, preferences } = useAuth()
  const toast = useToast()

  const [personALang, setPersonALang] = useState(preferences?.default_source_language || 'en')
  const [personBLang, setPersonBLang] = useState(preferences?.default_target_language || 'ta')
  const [activeSpeaker, setActiveSpeaker] = useState(null) // 'person_a' | 'person_b' | null
  const [messages, setMessages] = useState([])
  const [manualTextA, setManualTextA] = useState('')
  const [manualTextB, setManualTextB] = useState('')
  const [translating, setTranslating] = useState(false)
  const [error, setError] = useState('')
  const [confirmClearOpen, setConfirmClearOpen] = useState(false)
  const [currentConversationId, setCurrentConversationId] = useState(null)
  const [savedSessions, setSavedSessions] = useState([])

  const activeSpeakerRef = useRef(activeSpeaker)
  useEffect(() => {
    activeSpeakerRef.current = activeSpeaker
  }, [activeSpeaker])

  const {
    isSupported: ttsSupported,
    voices,
    status: ttsStatus,
    activeId: ttsActiveId,
    error: ttsError,
    getVoicesForLanguage,
    speak,
    stop: stopSpeech,
  } = useSpeechSynthesis()

  const currentRecognitionLang =
    activeSpeaker === 'person_b'
      ? getLanguageByCode(personBLang).speechRecognitionLang
      : getLanguageByCode(personALang).speechRecognitionLang

  const {
    isSupported: sttSupported,
    isListening,
    interimTranscript,
    error: sttError,
    startListening,
    stopListening,
    abortListening,
  } = useSpeechRecognition({
    lang: currentRecognitionLang,
    onRecognitionEnd: async (transcript) => {
      const speaker = activeSpeakerRef.current
      setActiveSpeaker(null)
      if (transcript?.trim() && speaker) {
        await handleTranslateTurn(speaker, transcript.trim())
      }
    },
  })

  useEffect(() => {
    if (!user) return
    fetchUserConversations(user.id)
      .then(setSavedSessions)
      .catch(() => {})
  }, [user])

  const speakTranslatedTurn = useCallback(
    (text, targetCode, messageId) => {
      if (!ttsSupported || !text) return
      const targetLangObj = getLanguageByCode(targetCode)
      const compatible = getVoicesForLanguage(targetLangObj.speechSynthesisLang)
      if (voices.length > 0 && compatible.length === 0) {
        toast.info(`No voice available for ${targetLangObj.name} on this browser.`)
        return
      }
      // Pause/stop any active speech recognition before TTS plays so mic doesn't capture its own output
      if (isListening) {
        abortListening()
        setActiveSpeaker(null)
      }
      speak({
        text,
        lang: targetLangObj.speechSynthesisLang,
        rate: preferences?.speech_rate ?? 1.0,
        pitch: preferences?.speech_pitch ?? 1.0,
        volume: preferences?.speech_volume ?? 1.0,
        id: messageId,
      })
    },
    [
      ttsSupported,
      getVoicesForLanguage,
      voices.length,
      isListening,
      abortListening,
      speak,
      preferences,
      toast,
    ]
  )

  const handleTranslateTurn = async (speaker, text) => {
    const trimmed = text?.trim()
    if (!trimmed) return

    const sourceLanguage = speaker === 'person_a' ? personALang : personBLang
    const targetLanguage = speaker === 'person_a' ? personBLang : personALang

    if (sourceLanguage === targetLanguage) {
      setError('Person A and Person B must use different languages.')
      return
    }

    setError('')
    setTranslating(true)
    try {
      const res = await translateText({
        text: trimmed,
        sourceLanguage,
        targetLanguage,
        inputType: 'voice',
        saveHistory: false,
        userId: user?.id || null,
      })

      const newMsg = {
        id: `${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        speaker,
        original_text: trimmed,
        translated_text: res.translatedText,
        source_language: sourceLanguage,
        target_language: targetLanguage,
        created_at: new Date().toISOString(),
      }

      setMessages((prev) => [...prev, newMsg])

      // Persist to active saved conversation if one is open
      if (currentConversationId) {
        addConversationMessage({
          conversationId: currentConversationId,
          speaker,
          originalText: trimmed,
          translatedText: res.translatedText,
          sourceLanguage,
          targetLanguage,
        }).catch(() => {})
      }

      speakTranslatedTurn(res.translatedText, targetLanguage, newMsg.id)
    } catch (err) {
      setError(getFriendlyErrorMessage(err, 'Failed to translate conversation message.'))
    } finally {
      setTranslating(false)
    }
  }

  const handleSpeakerMic = async (speaker) => {
    setError('')
    // Only one microphone session active at a time
    if (isListening && activeSpeaker === speaker) {
      stopListening()
      return
    }

    if (isListening) {
      abortListening()
    }
    stopSpeech()
    setActiveSpeaker(speaker)
    const speakerLangCode = speaker === 'person_a' ? personALang : personBLang
    const recognitionLocale = getLanguageByCode(speakerLangCode).speechRecognitionLang
    await startListening(recognitionLocale)
  }

  const handleSaveSession = async () => {
    if (!user || messages.length === 0) {
      toast.info('Have at least one translated message before saving.')
      return
    }

    try {
      const title = `${getLanguageName(personALang)} ↔ ${getLanguageName(personBLang)} (${new Date().toLocaleDateString()})`
      const conv = await createConversation({
        userId: user.id,
        title,
        personALanguage: personALang,
        personBLanguage: personBLang,
      })

      for (const msg of messages) {
        await addConversationMessage({
          conversationId: conv.id,
          speaker: msg.speaker,
          originalText: msg.original_text,
          translatedText: msg.translated_text,
          sourceLanguage: msg.source_language,
          targetLanguage: msg.target_language,
        })
      }

      setCurrentConversationId(conv.id)
      setSavedSessions((prev) => [conv, ...prev])
      toast.success('Conversation session saved.')
    } catch (err) {
      toast.error(getFriendlyErrorMessage(err, 'Could not save conversation.'))
    }
  }

  const handleLoadSession = async (conv) => {
    try {
      const msgs = await fetchConversationMessages(conv.id)
      setPersonALang(conv.person_a_language)
      setPersonBLang(conv.person_b_language)
      setMessages(msgs)
      setCurrentConversationId(conv.id)
      toast.success('Loaded saved conversation.')
    } catch (err) {
      toast.error(getFriendlyErrorMessage(err, 'Could not load conversation.'))
    }
  }

  const handleDownloadConversation = () => {
    if (messages.length === 0) return
    const lines = [
      'VoiceBridge AI – Conversation Transcript',
      `Person A: ${getLanguageName(personALang)} | Person B: ${getLanguageName(personBLang)}`,
      '',
      ...messages.map((m) => {
        const who = m.speaker === 'person_a' ? 'Person A' : 'Person B'
        return `[${formatDateTime(m.created_at)}] ${who} (${getLanguageName(
          m.source_language
        )} -> ${getLanguageName(m.target_language)}):\n  Original: ${
          m.original_text
        }\n  Translated: ${m.translated_text}\n`
      }),
    ]
    downloadTextFile(`conversation-${Date.now()}.txt`, lines.join('\n'))
    toast.success('Conversation downloaded.')
  }

  return (
    <DashboardLayout
      title="Conversation Mode"
      subtitle="Two-way real-time voice translation between two speakers"
      actions={
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={handleSaveSession}
            disabled={messages.length === 0}
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-40"
          >
            <Save className="h-3.5 w-3.5" />
            <span className="hidden sm:inline">Save Session</span>
          </button>
          <button
            type="button"
            onClick={handleDownloadConversation}
            disabled={messages.length === 0}
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-40"
          >
            <Download className="h-3.5 w-3.5" />
            <span className="hidden sm:inline">Export</span>
          </button>
          <button
            type="button"
            onClick={() => setConfirmClearOpen(true)}
            disabled={messages.length === 0}
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-medium text-[#DC2626] hover:bg-red-50 disabled:opacity-40"
          >
            <Trash2 className="h-3.5 w-3.5" />
            <span className="hidden sm:inline">Clear</span>
          </button>
        </div>
      }
    >
      {(error || sttError || ttsError) && (
        <div className="mb-4 flex items-center gap-2 rounded-xl border border-red-200 bg-red-50 p-3 text-sm text-[#DC2626]">
          <AlertCircle className="h-4 w-4 shrink-0" />
          <span>{error || sttError || ttsError}</span>
        </div>
      )}

      {/* Speaker Panels */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {/* Person A */}
        <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-2xs space-y-3">
          <div className="flex items-center justify-between">
            <span className="inline-flex items-center gap-2 text-sm font-semibold text-[#4F46E5]">
              Person A
            </span>
            <WaveformIndicator active={isListening && activeSpeaker === 'person_a'} />
          </div>
          <LanguageSelector
            id="person-a-lang"
            value={personALang}
            onChange={setPersonALang}
            disabled={isListening}
          />
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => handleSpeakerMic('person_a')}
              disabled={!sttSupported || translating}
              className={`inline-flex items-center gap-2 rounded-xl px-4 py-2 text-sm font-medium transition-colors disabled:opacity-50 ${
                isListening && activeSpeaker === 'person_a'
                  ? 'bg-[#DC2626] text-white'
                  : 'bg-[#4F46E5] text-white hover:bg-indigo-700'
              }`}
            >
              {isListening && activeSpeaker === 'person_a' ? (
                <>
                  <MicOff className="h-4 w-4" />
                  Stop
                </>
              ) : (
                <>
                  <Mic className="h-4 w-4" />
                  Speak ({getLanguageName(personALang)})
                </>
              )}
            </button>
          </div>
          {isListening && activeSpeaker === 'person_a' && interimTranscript && (
            <p className="rounded-lg bg-indigo-50 px-3 py-1.5 text-xs italic text-[#4F46E5]">
              {interimTranscript}...
            </p>
          )}
          <form
            onSubmit={(e) => {
              e.preventDefault()
              if (manualTextA.trim()) {
                handleTranslateTurn('person_a', manualTextA)
                setManualTextA('')
              }
            }}
            className="flex gap-2"
          >
            <input
              type="text"
              value={manualTextA}
              onChange={(e) => {
                setManualTextA(e.target.value)
                if (error) setError('')
              }}
              placeholder={`Or type as Person A (${getLanguageName(personALang)})...`}
              className="flex-1 rounded-xl border border-slate-200 px-3 py-2 text-sm focus:border-[#4F46E5] focus:outline-none"
            />
            <button
              type="submit"
              disabled={!manualTextA.trim() || translating}
              className="rounded-xl bg-slate-100 px-3 py-2 text-slate-700 hover:bg-slate-200 disabled:opacity-40"
              aria-label="Send Person A message"
            >
              <Send className="h-4 w-4" />
            </button>
          </form>
        </div>

        {/* Person B */}
        <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-2xs space-y-3">
          <div className="flex items-center justify-between">
            <span className="inline-flex items-center gap-2 text-sm font-semibold text-[#7C3AED]">
              Person B
            </span>
            <WaveformIndicator active={isListening && activeSpeaker === 'person_b'} />
          </div>
          <LanguageSelector
            id="person-b-lang"
            value={personBLang}
            onChange={setPersonBLang}
            disabled={isListening}
          />
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => handleSpeakerMic('person_b')}
              disabled={!sttSupported || translating}
              className={`inline-flex items-center gap-2 rounded-xl px-4 py-2 text-sm font-medium transition-colors disabled:opacity-50 ${
                isListening && activeSpeaker === 'person_b'
                  ? 'bg-[#DC2626] text-white'
                  : 'bg-[#7C3AED] text-white hover:bg-violet-700'
              }`}
            >
              {isListening && activeSpeaker === 'person_b' ? (
                <>
                  <MicOff className="h-4 w-4" />
                  Stop
                </>
              ) : (
                <>
                  <Mic className="h-4 w-4" />
                  Speak ({getLanguageName(personBLang)})
                </>
              )}
            </button>
          </div>
          {isListening && activeSpeaker === 'person_b' && interimTranscript && (
            <p className="rounded-lg bg-violet-50 px-3 py-1.5 text-xs italic text-[#7C3AED]">
              {interimTranscript}...
            </p>
          )}
          <form
            onSubmit={(e) => {
              e.preventDefault()
              if (manualTextB.trim()) {
                handleTranslateTurn('person_b', manualTextB)
                setManualTextB('')
              }
            }}
            className="flex gap-2"
          >
            <input
              type="text"
              value={manualTextB}
              onChange={(e) => {
                setManualTextB(e.target.value)
                if (error) setError('')
              }}
              placeholder={`Or type as Person B (${getLanguageName(personBLang)})...`}
              className="flex-1 rounded-xl border border-slate-200 px-3 py-2 text-sm focus:border-[#7C3AED] focus:outline-none"
            />
            <button
              type="submit"
              disabled={!manualTextB.trim() || translating}
              className="rounded-xl bg-slate-100 px-3 py-2 text-slate-700 hover:bg-slate-200 disabled:opacity-40"
              aria-label="Send Person B message"
            >
              <Send className="h-4 w-4" />
            </button>
          </form>
        </div>
      </div>

      {/* Conversation Feed + Saved Sessions */}
      <div className="mt-6 grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 rounded-2xl border border-slate-200 bg-white p-5 shadow-2xs min-h-[320px] flex flex-col">
          <h2 className="text-base font-semibold text-[#0F172A] pb-3 border-b border-slate-100">
            Live Conversation Transcript
          </h2>
          <div className="flex-1 py-4 space-y-3 overflow-y-auto max-h-[460px]">
            {messages.length === 0 ? (
              <div className="flex flex-col items-center justify-center py-12 text-center text-slate-400">
                <MessagesSquare className="h-8 w-8 mb-2 opacity-60" />
                <p className="text-sm">
                  Press Speak for Person A or Person B to start a bilingual conversation.
                </p>
              </div>
            ) : (
              messages.map((msg) => {
                const isA = msg.speaker === 'person_a'
                return (
                  <div
                    key={msg.id}
                    className={`flex flex-col max-w-[85%] rounded-2xl p-3.5 text-sm ${
                      isA
                        ? 'mr-auto bg-indigo-50/70 border border-indigo-100'
                        : 'ml-auto bg-violet-50/70 border border-violet-100'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-4 text-[11px] font-medium text-slate-500 mb-1">
                      <span className={isA ? 'text-[#4F46E5]' : 'text-[#7C3AED]'}>
                        {isA ? 'Person A' : 'Person B'} ({getLanguageName(msg.source_language)} &rarr;{' '}
                        {getLanguageName(msg.target_language)})
                      </span>
                      <span>{formatDateTime(msg.created_at)}</span>
                    </div>
                    <p className="text-slate-600 text-xs">{msg.original_text}</p>
                    <p className="mt-1 font-medium text-[#0F172A]">{msg.translated_text}</p>
                    <div className="mt-2 flex justify-end">
                      <button
                        type="button"
                        onClick={() => {
                          if (ttsActiveId === msg.id && ttsStatus === 'speaking') {
                            stopSpeech()
                          } else {
                            speakTranslatedTurn(msg.translated_text, msg.target_language, msg.id)
                          }
                        }}
                        className="inline-flex items-center gap-1 rounded-lg bg-white px-2.5 py-1 text-xs font-medium text-slate-700 border border-slate-200 hover:bg-slate-50"
                      >
                        <Volume2 className="h-3.5 w-3.5" />
                        {ttsActiveId === msg.id && ttsStatus === 'speaking' ? 'Stop' : 'Listen'}
                      </button>
                    </div>
                  </div>
                )
              })
            )}
          </div>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-2xs">
          <h2 className="text-base font-semibold text-[#0F172A] pb-3 border-b border-slate-100">
            Saved Sessions
          </h2>
          <div className="mt-3 space-y-2 max-h-[420px] overflow-y-auto">
            {savedSessions.length === 0 ? (
              <p className="text-xs text-slate-400 py-4">No saved conversation sessions yet.</p>
            ) : (
              savedSessions.map((sess) => (
                <button
                  key={sess.id}
                  type="button"
                  onClick={() => handleLoadSession(sess)}
                  className={`w-full text-left rounded-xl border p-3 text-xs transition-colors ${
                    currentConversationId === sess.id
                      ? 'border-[#4F46E5] bg-indigo-50/50'
                      : 'border-slate-100 hover:bg-slate-50'
                  }`}
                >
                  <p className="font-semibold text-[#0F172A] truncate">{sess.title}</p>
                  <p className="text-slate-500 mt-0.5">{formatDateTime(sess.created_at)}</p>
                </button>
              ))
            )}
          </div>
        </div>
      </div>

      <ConfirmDialog
        open={confirmClearOpen}
        title="Clear current conversation?"
        description="This will remove all messages from the current view. Saved sessions in your history are not affected."
        confirmLabel="Clear Conversation"
        onConfirm={() => {
          setMessages([])
          setCurrentConversationId(null)
          setConfirmClearOpen(false)
        }}
        onCancel={() => setConfirmClearOpen(false)}
      />
    </DashboardLayout>
  )
}
