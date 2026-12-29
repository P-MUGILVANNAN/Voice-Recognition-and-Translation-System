import { supabase, isSupabaseConfigured } from '../lib/supabase'

const sessionCache = new Map()
const inFlightRequests = new Map()

export function clearTranslationCache() {
  sessionCache.clear()
}

export async function translateText({
  text,
  sourceLanguage,
  targetLanguage,
  inputType = 'text',
  saveHistory = false,
  userId = null,
  signal,
}) {
  const trimmed = text?.trim() || ''
  if (!trimmed) {
    throw new Error('Please enter or speak some text to translate.')
  }

  if (sourceLanguage === targetLanguage) {
    throw new Error('Source and target languages cannot be the same.')
  }

  if (!isSupabaseConfigured || !supabase) {
    throw new Error('Translation service is unavailable because Supabase is not configured.')
  }

  const cacheKey = `${userId || 'guest'}:${sourceLanguage}:${targetLanguage}:${trimmed}`
  if (sessionCache.has(cacheKey) && !saveHistory) {
    return { ...sessionCache.get(cacheKey), cached: true }
  }

  if (inFlightRequests.has(cacheKey)) {
    return inFlightRequests.get(cacheKey)
  }

  const requestPromise = (async () => {
    const supabaseUrl = import.meta.env.VITE_SUPABASE_URL?.trim().replace(/\/+$/, '')
    const anonKey = import.meta.env.VITE_SUPABASE_ANON_KEY?.trim()
    const functionName =
      import.meta.env.VITE_TRANSLATE_FUNCTION_NAME?.trim() || 'translate-text'

    const { data: sessionData } = await supabase.auth.getSession()
    const accessToken = sessionData?.session?.access_token || anonKey

    const controller = new AbortController()
    const timeoutId = setTimeout(() => controller.abort(), 15000)

    const onExternalAbort = () => controller.abort()
    if (signal) {
      if (signal.aborted) controller.abort()
      else signal.addEventListener('abort', onExternalAbort, { once: true })
    }

    try {
      const response = await fetch(`${supabaseUrl}/functions/v1/${functionName}`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          apikey: anonKey,
          Authorization: `Bearer ${accessToken}`,
        },
        body: JSON.stringify({
          text: trimmed,
          sourceLanguage,
          targetLanguage,
          inputType,
          saveHistory: Boolean(userId && saveHistory),
        }),
        signal: controller.signal,
      })

      const payload = await response.json().catch(() => ({}))

      if (!response.ok) {
        const err = new Error(payload?.error || `Translation failed (HTTP ${response.status}).`)
        err.status = response.status
        err.quota = payload?.quota
        throw err
      }

      sessionCache.set(cacheKey, payload)
      return payload
    } catch (err) {
      if (err.name === 'AbortError') {
        if (signal?.aborted) {
          throw err
        }
        throw new Error('Translation request timed out. Please try again.')
      }
      throw err
    } finally {
      clearTimeout(timeoutId)
      if (signal) {
        signal.removeEventListener('abort', onExternalAbort)
      }
      inFlightRequests.delete(cacheKey)
    }
  })()

  inFlightRequests.set(cacheKey, requestPromise)
  return requestPromise
}
