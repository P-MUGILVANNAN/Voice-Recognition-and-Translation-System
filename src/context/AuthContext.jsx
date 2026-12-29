import { createContext, useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { supabase, isSupabaseConfigured } from '../lib/supabase'
import {
  fetchUserPreferences,
  fetchUserProfile,
  updateUserPreferences as updateUserPreferencesApi,
  updateUserProfile as updateUserProfileApi,
} from '../services/profileService'
import { signOutUser } from '../services/authService'
import { clearTranslationCache } from '../services/translationService'
import { DEFAULT_PREFERENCES, getGuestPreferences, saveGuestPreferences } from '../utils/storage'

export const AuthContext = createContext(null)

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null)
  const [session, setSession] = useState(null)
  const [profile, setProfile] = useState(null)
  const [preferences, setPreferences] = useState(() => getGuestPreferences())
  const [loading, setLoading] = useState(true)
  const loadedUserIdRef = useRef(null)

  const loadUserContext = useCallback(async (currentUser, force = false) => {
    if (!currentUser) {
      loadedUserIdRef.current = null
      setProfile(null)
      setPreferences(getGuestPreferences())
      return
    }
    if (!force && loadedUserIdRef.current === currentUser.id) {
      return
    }
    loadedUserIdRef.current = currentUser.id
    try {
      const [prof, prefs] = await Promise.all([
        fetchUserProfile(currentUser.id).catch(() => null),
        fetchUserPreferences(currentUser.id).catch(() => DEFAULT_PREFERENCES),
      ])
      setProfile(
        prof || {
          id: currentUser.id,
          full_name: currentUser.user_metadata?.full_name || '',
          avatar_url: currentUser.user_metadata?.avatar_url || null,
          created_at: currentUser.created_at,
        }
      )
      setPreferences(prefs || DEFAULT_PREFERENCES)
    } catch {
      setPreferences(DEFAULT_PREFERENCES)
    }
  }, [])

  useEffect(() => {
    if (!isSupabaseConfigured || !supabase) {
      setLoading(false)
      return
    }

    let active = true

    supabase.auth
      .getSession()
      .then(async ({ data }) => {
        if (!active) return
        const currentSession = data?.session || null
        setSession(currentSession)
        setUser(currentSession?.user || null)
        await loadUserContext(currentSession?.user || null)
        if (active) setLoading(false)
      })
      .catch(() => {
        if (active) setLoading(false)
      })

    const { data: authListener } = supabase.auth.onAuthStateChange(
      async (event, nextSession) => {
        if (!active) return
        if (event === 'INITIAL_SESSION') return
        setSession(nextSession)
        setUser(nextSession?.user || null)
        if (event === 'SIGNED_OUT') {
          clearTranslationCache()
        }
        await loadUserContext(nextSession?.user || null, event === 'USER_UPDATED')
        setLoading(false)
      }
    )

    return () => {
      active = false
      authListener?.subscription?.unsubscribe()
    }
  }, [loadUserContext])

  const updateProfile = useCallback(
    async (updates) => {
      if (!user) throw new Error('You must be signed in to update your profile.')
      const updated = await updateUserProfileApi(user.id, updates)
      setProfile(updated)
      return updated
    },
    [user]
  )

  const updatePreferences = useCallback(
    async (nextPrefs) => {
      if (!user) {
        const saved = saveGuestPreferences(nextPrefs)
        setPreferences(saved)
        return saved
      }
      const merged = { ...preferences, ...nextPrefs }
      const updated = await updateUserPreferencesApi(user.id, merged)
      setPreferences(updated)
      return updated
    },
    [user, preferences]
  )

  const logout = useCallback(async () => {
    clearTranslationCache()
    if (isSupabaseConfigured && supabase) {
      await signOutUser()
    }
    setUser(null)
    setSession(null)
    setProfile(null)
    setPreferences(getGuestPreferences())
  }, [])

  const refreshUserContext = useCallback(() => loadUserContext(user, true), [loadUserContext, user])

  const value = useMemo(
    () => ({
      user,
      session,
      profile,
      preferences,
      loading,
      isAuthenticated: Boolean(user),
      isSupabaseConfigured,
      updateProfile,
      updatePreferences,
      refreshUserContext,
      logout,
    }),
    [
      user,
      session,
      profile,
      preferences,
      loading,
      updateProfile,
      updatePreferences,
      refreshUserContext,
      logout,
    ]
  )

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}
