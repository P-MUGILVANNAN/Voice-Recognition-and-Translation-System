import { supabase, isSupabaseConfigured } from '../lib/supabase'

function ensureSupabase() {
  if (!isSupabaseConfigured || !supabase) {
    throw new Error('Supabase is not configured. Please check your environment variables.')
  }
}

export async function signUpWithEmail({ fullName, email, password }) {
  ensureSupabase()
  const redirectTo = `${window.location.origin}/login`
  const { data, error } = await supabase.auth.signUp({
    email: email.trim(),
    password,
    options: {
      emailRedirectTo: redirectTo,
      data: {
        full_name: fullName.trim(),
      },
    },
  })
  if (error) throw error
  return data
}

export async function signInWithEmail({ email, password }) {
  ensureSupabase()
  const { data, error } = await supabase.auth.signInWithPassword({
    email: email.trim(),
    password,
  })
  if (error) throw error
  return data
}

export async function signOutUser() {
  ensureSupabase()
  const { error } = await supabase.auth.signOut()
  if (error) throw error
}

export async function sendPasswordResetEmail(email) {
  ensureSupabase()
  const redirectTo = `${window.location.origin}/reset-password`
  const { data, error } = await supabase.auth.resetPasswordForEmail(email.trim(), {
    redirectTo,
  })
  if (error) throw error
  return data
}

export async function updateUserPassword(newPassword) {
  ensureSupabase()
  const { data, error } = await supabase.auth.updateUser({
    password: newPassword,
  })
  if (error) throw error
  return data
}
