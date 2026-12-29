import { supabase, isSupabaseConfigured } from '../lib/supabase'

function ensureSupabase() {
  if (!isSupabaseConfigured || !supabase) {
    throw new Error('Supabase is not configured.')
  }
}

export async function createConversation({ userId, title, personALanguage, personBLanguage }) {
  ensureSupabase()
  const { data, error } = await supabase
    .from('conversations')
    .insert({
      user_id: userId,
      title: title || 'Conversation Session',
      person_a_language: personALanguage,
      person_b_language: personBLanguage,
    })
    .select()
    .single()

  if (error) throw error
  return data
}

export async function addConversationMessage({
  conversationId,
  speaker,
  originalText,
  translatedText,
  sourceLanguage,
  targetLanguage,
}) {
  ensureSupabase()
  const { data, error } = await supabase
    .from('conversation_messages')
    .insert({
      conversation_id: conversationId,
      speaker,
      original_text: originalText,
      translated_text: translatedText,
      source_language: sourceLanguage,
      target_language: targetLanguage,
    })
    .select()
    .single()

  if (error) throw error
  return data
}

export async function fetchUserConversations(userId) {
  ensureSupabase()
  const { data, error } = await supabase
    .from('conversations')
    .select('*')
    .eq('user_id', userId)
    .order('created_at', { ascending: false })
    .limit(20)

  if (error) throw error
  return data || []
}

export async function fetchConversationMessages(conversationId) {
  ensureSupabase()
  const { data, error } = await supabase
    .from('conversation_messages')
    .select('*')
    .eq('conversation_id', conversationId)
    .order('created_at', { ascending: true })

  if (error) throw error
  return data || []
}

export async function deleteConversation(conversationId) {
  ensureSupabase()
  const { error } = await supabase
    .from('conversations')
    .delete()
    .eq('id', conversationId)

  if (error) throw error
}
