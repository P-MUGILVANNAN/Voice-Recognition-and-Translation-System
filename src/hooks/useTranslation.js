import { useCallback, useEffect, useRef, useState } from 'react'
import { translateText } from '../services/translationService'
import { saveTranslationRecord } from '../services/historyService'
import { getFriendlyErrorMessage } from '../utils/errorHandling'
import { useAuth } from './useAuth'
import {
  GUEST_SESSION_TRANSLATION_LIMIT,
  MAX_TRANSLATION_CHARACTERS,
} from '../constants/languages'
import { getGuestTranslationCount, incrementGuestTranslationCount } from '../utils/storage'

export function useTranslation() {
  const { user, preferences } = useAuth()
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [quotaInfo, setQuotaInfo] = useState(null)
  const [guestCount, setGuestCount] = useState(() => getGuestTranslationCount())
  const abortControllerRef = useRef(null)

  useEffect(() => {
    return () => {
      abortControllerRef.current?.abort()
    }
  }, [])

  const translate = useCallback(
    async ({
      text,
      sourceLanguage,
      targetLanguage,
      inputType = 'text',
      saveHistoryOverride,
    }) => {
      setError('')

      const trimmed = text?.trim() || ''
      if (!trimmed) {
        const msg = 'Please enter or speak some text before translating.'
        setError(msg)
        throw new Error(msg)
      }

      if (trimmed.length > MAX_TRANSLATION_CHARACTERS) {
        const msg = `Input exceeds the ${MAX_TRANSLATION_CHARACTERS}-character limit per translation.`
        setError(msg)
        throw new Error(msg)
      }

      if (sourceLanguage === targetLanguage) {
        const msg = 'Source and target languages must be different.'
        setError(msg)
        throw new Error(msg)
      }

      if (!user && guestCount >= GUEST_SESSION_TRANSLATION_LIMIT) {
        const msg = `Guest daily preview limit (${GUEST_SESSION_TRANSLATION_LIMIT} translations) reached. Sign in for full access.`
        setError(msg)
        throw new Error(msg)
      }

      abortControllerRef.current?.abort()
      const controller = new AbortController()
      abortControllerRef.current = controller

      setLoading(true)
      try {
        const shouldSave =
          typeof saveHistoryOverride === 'boolean'
            ? saveHistoryOverride
            : Boolean(user && (preferences?.save_history ?? true))

        const result = await translateText({
          text: trimmed,
          sourceLanguage,
          targetLanguage,
          inputType,
          saveHistory: shouldSave,
          userId: user?.id || null,
          signal: controller.signal,
        })

        if (result && user && shouldSave && !result.savedRecord) {
          try {
            result.savedRecord = await saveTranslationRecord({
              userId: user.id,
              sourceLanguage,
              targetLanguage,
              originalText: trimmed,
              translatedText: result.translatedText,
              inputType,
              characterCount: trimmed.length,
            })
          } catch (saveErr) {
            console.error('Fallback translation save failed:', saveErr)
          }
        }

        if (result?.quota) {
          setQuotaInfo(result.quota)
        }

        if (!user) {
          const next = incrementGuestTranslationCount()
          setGuestCount(next)
        }

        return result
      } catch (err) {
        if (err.name === 'AbortError') {
          return null
        }
        if (err.quota) {
          setQuotaInfo(err.quota)
        }
        const friendly = getFriendlyErrorMessage(err, 'Translation failed. Please try again.')
        setError(friendly)
        throw new Error(friendly)
      } finally {
        setLoading(false)
      }
    },
    [user, preferences?.save_history, guestCount]
  )

  return {
    translate,
    loading,
    error,
    clearError: () => setError(''),
    quotaInfo,
    guestRemaining: user ? null : Math.max(0, GUEST_SESSION_TRANSLATION_LIMIT - guestCount),
  }
}
