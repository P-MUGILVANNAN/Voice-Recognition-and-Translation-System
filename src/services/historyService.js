import { supabase, isSupabaseConfigured } from '../lib/supabase'

function ensureSupabase() {
  if (!isSupabaseConfigured || !supabase) {
    throw new Error('Supabase is not configured.')
  }
}

export async function fetchTranslations({
  userId,
  page = 1,
  pageSize = 10,
  search = '',
  sourceLanguage = '',
  targetLanguage = '',
  inputType = '',
  dateFrom = '',
  dateTo = '',
  sortOrder = 'newest',
  favouritesOnly = false,
}) {
  ensureSupabase()

  let query = supabase
    .from('translations')
    .select('*', { count: 'exact' })
    .eq('user_id', userId)

  if (favouritesOnly) {
    query = query.eq('is_favourite', true)
  }

  if (sourceLanguage) {
    query = query.eq('source_language', sourceLanguage)
  }

  if (targetLanguage) {
    query = query.eq('target_language', targetLanguage)
  }

  if (inputType) {
    query = query.eq('input_type', inputType)
  }

  if (dateFrom) {
    query = query.gte('created_at', `${dateFrom}T00:00:00.000Z`)
  }

  if (dateTo) {
    query = query.lte('created_at', `${dateTo}T23:59:59.999Z`)
  }

  if (search.trim()) {
    const escaped = search.trim().replace(/[%_]/g, '\\$&')
    query = query.or(`original_text.ilike.%${escaped}%,translated_text.ilike.%${escaped}%`)
  }

  query = query.order('created_at', { ascending: sortOrder === 'oldest' })

  const from = (page - 1) * pageSize
  const to = from + pageSize - 1
  query = query.range(from, to)

  const { data, error, count } = await query
  if (error) throw error

  return {
    items: data || [],
    totalCount: count || 0,
    totalPages: Math.max(1, Math.ceil((count || 0) / pageSize)),
  }
}

export async function saveTranslationRecord({
  userId,
  sourceLanguage,
  targetLanguage,
  originalText,
  translatedText,
  inputType = 'text',
  characterCount,
}) {
  ensureSupabase()
  const { data, error } = await supabase
    .from('translations')
    .insert({
      user_id: userId,
      source_language: sourceLanguage,
      target_language: targetLanguage,
      original_text: originalText,
      translated_text: translatedText,
      input_type: inputType,
      character_count: characterCount ?? originalText.length,
    })
    .select()
    .single()

  if (error) throw error
  return data
}

export async function toggleFavouriteTranslation(id, isFavourite) {
  ensureSupabase()
  const { data, error } = await supabase
    .from('translations')
    .update({ is_favourite: isFavourite })
    .eq('id', id)
    .select()
    .single()

  if (error) throw error
  return data
}

export async function deleteTranslation(id) {
  ensureSupabase()
  const { error } = await supabase
    .from('translations')
    .delete()
    .eq('id', id)

  if (error) throw error
}

export async function clearAllTranslations(userId) {
  ensureSupabase()
  const { error } = await supabase
    .from('translations')
    .delete()
    .eq('user_id', userId)

  if (error) throw error
}

export async function fetchAllTranslationsForExport(userId, favouritesOnly = false) {
  ensureSupabase()
  let query = supabase
    .from('translations')
    .select('*')
    .eq('user_id', userId)
    .order('created_at', { ascending: false })

  if (favouritesOnly) {
    query = query.eq('is_favourite', true)
  }

  const { data, error } = await query
  if (error) throw error
  return data || []
}

export async function fetchDashboardAnalytics(userId) {
  ensureSupabase()
  const { data, error } = await supabase
    .from('translations')
    .select('id, source_language, target_language, original_text, translated_text, input_type, is_favourite, character_count, created_at')
    .eq('user_id', userId)
    .order('created_at', { ascending: false })

  if (error) throw error
  const rows = data || []

  const totalTranslations = rows.length
  const voiceTranslations = rows.filter((r) => r.input_type === 'voice').length
  const textTranslations = rows.filter((r) => r.input_type === 'text').length
  const favouriteTranslations = rows.filter((r) => r.is_favourite).length

  const languageSet = new Set()
  const languageCounts = {}
  const dailyMap = new Map()

  // Initialize last 7 days for activity chart
  for (let i = 6; i >= 0; i -= 1) {
    const d = new Date()
    d.setDate(d.getDate() - i)
    const key = d.toISOString().slice(0, 10)
    const label = d.toLocaleDateString(undefined, { weekday: 'short', month: 'short', day: 'numeric' })
    dailyMap.set(key, { date: key, label, voice: 0, text: 0, total: 0 })
  }

  for (const row of rows) {
    languageSet.add(row.source_language)
    languageSet.add(row.target_language)

    languageCounts[row.target_language] = (languageCounts[row.target_language] || 0) + 1

    const dayKey = row.created_at?.slice(0, 10)
    if (dayKey && dailyMap.has(dayKey)) {
      const entry = dailyMap.get(dayKey)
      entry.total += 1
      if (row.input_type === 'voice') entry.voice += 1
      else entry.text += 1
    }
  }

  const topLanguages = Object.entries(languageCounts)
    .sort((a, b) => b[1] - a[1])
    .slice(0, 6)
    .map(([code, count]) => ({ code, count }))

  return {
    kpis: {
      totalTranslations,
      voiceTranslations,
      textTranslations,
      favouriteTranslations,
      languagesUsed: languageSet.size,
    },
    activityData: Array.from(dailyMap.values()),
    inputDistribution: [
      { name: 'Voice', value: voiceTranslations, color: '#4F46E5' },
      { name: 'Text', value: textTranslations, color: '#7C3AED' },
    ],
    topLanguages,
    recentTranslations: rows.slice(0, 5),
    favouritePreview: rows.filter((r) => r.is_favourite).slice(0, 4),
  }
}
