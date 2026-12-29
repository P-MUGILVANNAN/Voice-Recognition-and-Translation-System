import { createClient } from 'https://esm.sh/@supabase/supabase-js@2.49.1'

const SUPPORTED_LANG_CODES = new Set([
  'en', 'ta', 'hi', 'te', 'ml', 'kn', 'bn',
  'fr', 'de', 'es', 'ja', 'ko', 'ar', 'ru',
  'zh-CN', 'it', 'pt',
])

const MAX_CHUNK_CHARS = 450
const MAX_TOTAL_CHARS = 2000
const MYMEMORY_ENDPOINT = 'https://api.mymemory.translated.net/get'
const REQUEST_TIMEOUT_MS = 10000

// In-memory per-instance rate limiter (IP / user key -> timestamps)
const rateLimitMap = new Map<string, number[]>()
const RATE_LIMIT_WINDOW_MS = 60_000
const RATE_LIMIT_MAX_REQUESTS = 20

function getCorsHeaders(origin: string | null): Record<string, string> {
  const allowedOriginsEnv = Deno.env.get('ALLOWED_ORIGINS') ?? ''
  const allowedOrigins = allowedOriginsEnv
    .split(',')
    .map((o) => o.trim())
    .filter(Boolean)

  let allowOrigin = '*'
  if (allowedOrigins.length > 0) {
    allowOrigin = origin && allowedOrigins.includes(origin) ? origin : allowedOrigins[0]
  } else if (origin) {
    allowOrigin = origin
  }

  return {
    'Access-Control-Allow-Origin': allowOrigin,
    'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
    'Access-Control-Allow-Methods': 'POST, OPTIONS',
    'Vary': 'Origin',
  }
}

function checkRateLimit(key: string): boolean {
  const now = Date.now()
  const timestamps = (rateLimitMap.get(key) ?? []).filter((t) => now - t < RATE_LIMIT_WINDOW_MS)
  if (timestamps.length >= RATE_LIMIT_MAX_REQUESTS) {
    rateLimitMap.set(key, timestamps)
    return false
  }
  timestamps.push(now)
  rateLimitMap.set(key, timestamps)
  return true
}

function splitTextIntoChunks(text: string, maxLen: number): string[] {
  const trimmed = text.trim()
  if (trimmed.length <= maxLen) return [trimmed]

  const chunks: string[] = []
  let remaining = trimmed

  while (remaining.length > maxLen) {
    let splitIdx = -1
    // Prefer sentence or clause boundary
    const sentenceMatch = remaining.slice(0, maxLen).match(/.*[.!?।]\s/s)
    if (sentenceMatch) {
      splitIdx = sentenceMatch[0].length
    } else {
      const spaceIdx = remaining.lastIndexOf(' ', maxLen)
      splitIdx = spaceIdx > 0 ? spaceIdx + 1 : maxLen
    }

    chunks.push(remaining.slice(0, splitIdx).trim())
    remaining = remaining.slice(splitIdx).trim()
  }

  if (remaining.length > 0) {
    chunks.push(remaining)
  }

  return chunks
}

async function translateChunk(
  chunk: string,
  sourceLang: string,
  targetLang: string,
  contactEmail?: string
): Promise<string> {
  const params = new URLSearchParams({
    q: chunk,
    langpair: `${sourceLang}|${targetLang}`,
  })
  if (contactEmail) {
    params.set('de', contactEmail)
  }

  const controller = new AbortController()
  const timeout = setTimeout(() => controller.abort(), REQUEST_TIMEOUT_MS)

  try {
    const response = await fetch(`${MYMEMORY_ENDPOINT}?${params.toString()}`, {
      method: 'GET',
      signal: controller.signal,
    })

    if (!response.ok) {
      throw new Error(`Translation provider returned HTTP ${response.status}`)
    }

    const data = await response.json()

    if (data?.responseStatus === 429 || data?.quotaFinished === true) {
      const quotaErr = new Error('Provider daily translation quota exceeded.')
      ;(quotaErr as Error & { code?: string }).code = 'PROVIDER_QUOTA_EXCEEDED'
      throw quotaErr
    }

    if (data?.responseStatus && Number(data.responseStatus) !== 200) {
      throw new Error(data?.responseDetails || 'Translation provider error.')
    }

    const rawTranslated = data?.responseData?.translatedText
    const fallbackMatch = Array.isArray(data?.matches)
      ? data.matches.find((m: { translation?: string }) => typeof m?.translation === 'string' && m.translation.trim())?.translation
      : ''
    const translated =
      typeof rawTranslated === 'string' && rawTranslated.trim()
        ? rawTranslated
        : fallbackMatch

    if (typeof translated !== 'string' || !translated.trim()) {
      const emptyErr = new Error(
        'No translation could be generated for this input. Please check that the text matches the selected source language.'
      )
      ;(emptyErr as Error & { code?: string }).code = 'EMPTY_TRANSLATION'
      throw emptyErr
    }

    return translated.trim()
  } finally {
    clearTimeout(timeout)
  }
}

Deno.serve(async (req: Request) => {
  const origin = req.headers.get('origin')
  const corsHeaders = getCorsHeaders(origin)

  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders })
  }

  if (req.method !== 'POST') {
    return new Response(JSON.stringify({ error: 'Method not allowed' }), {
      status: 405,
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    })
  }

  try {
    const supabaseUrl = Deno.env.get('SUPABASE_URL')
    const serviceRoleKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')
    const anonKey = Deno.env.get('SUPABASE_ANON_KEY')
    const contactEmail = Deno.env.get('MYMEMORY_CONTACT_EMAIL')?.trim() || undefined
    const configuredLimit = Number(Deno.env.get('TRANSLATION_DAILY_CHARACTER_LIMIT') ?? '5000')
    const dailyLimit = Number.isFinite(configuredLimit) && configuredLimit > 0 ? configuredLimit : 5000

    if (!supabaseUrl || !serviceRoleKey) {
      return new Response(JSON.stringify({ error: 'Server configuration error.' }), {
        status: 500,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      })
    }

    const body = await req.json().catch(() => null)
    if (!body || typeof body !== 'object') {
      return new Response(JSON.stringify({ error: 'Invalid JSON request body.' }), {
        status: 400,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      })
    }

    const text = typeof body.text === 'string' ? body.text.trim() : ''
    const sourceLanguage = typeof body.sourceLanguage === 'string' ? body.sourceLanguage.trim() : ''
    const targetLanguage = typeof body.targetLanguage === 'string' ? body.targetLanguage.trim() : ''
    const inputType = body.inputType === 'voice' ? 'voice' : 'text'
    const saveHistory = Boolean(body.saveHistory)

    if (!text) {
      return new Response(JSON.stringify({ error: 'Input text cannot be empty.' }), {
        status: 400,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      })
    }

    if (text.length > MAX_TOTAL_CHARS) {
      return new Response(
        JSON.stringify({ error: `Text exceeds maximum length of ${MAX_TOTAL_CHARS} characters.` }),
        { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      )
    }

    if (!SUPPORTED_LANG_CODES.has(sourceLanguage) || !SUPPORTED_LANG_CODES.has(targetLanguage)) {
      return new Response(JSON.stringify({ error: 'Unsupported source or target language.' }), {
        status: 400,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      })
    }

    if (sourceLanguage === targetLanguage) {
      return new Response(
        JSON.stringify({ error: 'Source and target languages must be different.' }),
        { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      )
    }

    // Verify authenticated user if Authorization header is present (with a user JWT)
    const adminClient = createClient(supabaseUrl, serviceRoleKey)
    let userId: string | null = null
    const authHeader = req.headers.get('authorization')
    if (authHeader && authHeader.startsWith('Bearer ')) {
      const token = authHeader.slice(7).trim()
      if (token && token !== anonKey) {
        const { data: userData, error: userError } = await adminClient.auth.getUser(token)
        if (!userError && userData?.user) {
          userId = userData.user.id
        }
      }
    }

    // Rate limit per user or client IP
    const clientIp = req.headers.get('x-forwarded-for')?.split(',')[0]?.trim() || 'anonymous'
    const rateKey = userId ? `user:${userId}` : `ip:${clientIp}`
    if (!checkRateLimit(rateKey)) {
      return new Response(
        JSON.stringify({ error: 'Too many translation requests. Please wait a moment and try again.' }),
        { status: 429, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      )
    }

    // Atomic server-side quota enforcement
    const { data: quotaRows, error: quotaError } = await adminClient.rpc('consume_translation_quota', {
      p_chars: text.length,
      p_daily_limit: dailyLimit,
    })

    if (quotaError) {
      console.error('Quota RPC error:', quotaError)
      return new Response(JSON.stringify({ error: 'Unable to verify translation quota.' }), {
        status: 500,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      })
    }

    const quota = Array.isArray(quotaRows) ? quotaRows[0] : quotaRows
    if (!quota?.allowed) {
      return new Response(
        JSON.stringify({
          error: 'Daily shared translation character limit has been reached. Please try again tomorrow.',
          quota: {
            used: quota?.used_characters ?? dailyLimit,
            remaining: quota?.remaining_characters ?? 0,
            limit: quota?.daily_limit ?? dailyLimit,
          },
        }),
        { status: 429, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      )
    }

    // Split text safely for MyMemory's per-request limit and translate
    const chunks = splitTextIntoChunks(text, MAX_CHUNK_CHARS)
    const translatedChunks: string[] = []
    for (const chunk of chunks) {
      const result = await translateChunk(chunk, sourceLanguage, targetLanguage, contactEmail)
      translatedChunks.push(result)
    }
    const translatedText = translatedChunks.join(' ')

    // Save to history if user is authenticated and requested saving
    let savedRecord = null
    if (userId && saveHistory) {
      const { data: inserted, error: insertError } = await adminClient
        .from('translations')
        .insert({
          user_id: userId,
          source_language: sourceLanguage,
          target_language: targetLanguage,
          original_text: text,
          translated_text: translatedText,
          input_type: inputType,
          character_count: text.length,
        })
        .select()
        .single()

      if (insertError) {
        console.error('Failed to save translation history:', insertError)
      } else {
        savedRecord = inserted
      }
    }

    return new Response(
      JSON.stringify({
        translatedText,
        sourceLanguage,
        targetLanguage,
        characterCount: text.length,
        savedRecord,
        quota: {
          used: quota.used_characters,
          remaining: quota.remaining_characters,
          limit: quota.daily_limit,
        },
      }),
      { status: 200, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    )
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Unexpected translation error.'
    const isAbort = err instanceof Error && err.name === 'AbortError'
    const errCode = (err as Error & { code?: string })?.code
    const isQuota = errCode === 'PROVIDER_QUOTA_EXCEEDED'
    const isEmpty = errCode === 'EMPTY_TRANSLATION'
    return new Response(
      JSON.stringify({
        error: isAbort
          ? 'Translation request timed out. Please try again.'
          : message,
      }),
      {
        status: isQuota ? 429 : isAbort ? 504 : isEmpty ? 422 : 502,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      }
    )
  }
})
