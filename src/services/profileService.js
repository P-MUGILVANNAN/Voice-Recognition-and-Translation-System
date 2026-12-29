import { supabase, isSupabaseConfigured } from '../lib/supabase'
import { DEFAULT_PREFERENCES } from '../utils/storage'

function ensureSupabase() {
  if (!isSupabaseConfigured || !supabase) {
    throw new Error('Supabase is not configured.')
  }
}

export async function fetchUserProfile(userId) {
  ensureSupabase()
  const { data, error } = await supabase
    .from('profiles')
    .select('*')
    .eq('id', userId)
    .maybeSingle()

  if (error) throw error
  return data
}

export async function updateUserProfile(userId, { full_name, avatar_url }) {
  ensureSupabase()
  const { data, error } = await supabase
    .from('profiles')
    .upsert({
      id: userId,
      full_name: full_name?.trim() ?? '',
      avatar_url: avatar_url?.trim() || null,
    })
    .select()
    .single()

  if (error) throw error
  return data
}

export async function fetchUserPreferences(userId) {
  ensureSupabase()
  const { data, error } = await supabase
    .from('user_preferences')
    .select('*')
    .eq('user_id', userId)
    .maybeSingle()

  if (error) throw error
  return data ? { ...DEFAULT_PREFERENCES, ...data } : { ...DEFAULT_PREFERENCES }
}

export async function updateUserPreferences(userId, preferences) {
  ensureSupabase()
  const payload = {
    user_id: userId,
    default_source_language: preferences.default_source_language,
    default_target_language: preferences.default_target_language,
    speech_rate: Number(preferences.speech_rate),
    speech_pitch: Number(preferences.speech_pitch),
    speech_volume: Number(preferences.speech_volume),
    auto_translate: Boolean(preferences.auto_translate),
    save_history: Boolean(preferences.save_history),
  }

  const { data, error } = await supabase
    .from('user_preferences')
    .upsert(payload)
    .select()
    .single()

  if (error) throw error
  return data
}
