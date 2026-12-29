const GUEST_PREFS_KEY = 'voicebridge_guest_preferences'
const RECENT_LANGS_KEY = 'voicebridge_recent_languages'
const GUEST_USAGE_KEY = 'voicebridge_guest_translation_count'

export const DEFAULT_PREFERENCES = {
  default_source_language: 'en',
  default_target_language: 'ta',
  speech_rate: 1.0,
  speech_pitch: 1.0,
  speech_volume: 1.0,
  auto_translate: true,
  save_history: true,
}

export function getGuestPreferences() {
  try {
    const raw = localStorage.getItem(GUEST_PREFS_KEY)
    if (!raw) return { ...DEFAULT_PREFERENCES }
    return { ...DEFAULT_PREFERENCES, ...JSON.parse(raw) }
  } catch {
    return { ...DEFAULT_PREFERENCES }
  }
}

export function saveGuestPreferences(prefs) {
  try {
    const next = { ...getGuestPreferences(), ...prefs }
    localStorage.setItem(GUEST_PREFS_KEY, JSON.stringify(next))
    return next
  } catch {
    return prefs
  }
}

export function getRecentLanguages() {
  try {
    const raw = localStorage.getItem(RECENT_LANGS_KEY)
    const parsed = raw ? JSON.parse(raw) : []
    return Array.isArray(parsed) ? parsed : []
  } catch {
    return []
  }
}

export function addRecentLanguage(langCode) {
  if (!langCode) return []
  try {
    const current = getRecentLanguages().filter((code) => code !== langCode)
    const updated = [langCode, ...current].slice(0, 5)
    localStorage.setItem(RECENT_LANGS_KEY, JSON.stringify(updated))
    return updated
  } catch {
    return [langCode]
  }
}

export function getGuestTranslationCount() {
  try {
    const today = new Date().toISOString().slice(0, 10)
    const raw = localStorage.getItem(GUEST_USAGE_KEY)
    if (!raw) return 0
    const parsed = JSON.parse(raw)
    if (parsed.date !== today) return 0
    return Number(parsed.count) || 0
  } catch {
    return 0
  }
}

export function incrementGuestTranslationCount() {
  try {
    const today = new Date().toISOString().slice(0, 10)
    const nextCount = getGuestTranslationCount() + 1
    localStorage.setItem(GUEST_USAGE_KEY, JSON.stringify({ date: today, count: nextCount }))
    return nextCount
  } catch {
    return 1
  }
}
