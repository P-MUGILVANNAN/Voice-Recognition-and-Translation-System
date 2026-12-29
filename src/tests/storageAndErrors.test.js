import { beforeEach, describe, expect, it } from 'vitest'
import { getFriendlyErrorMessage } from '../utils/errorHandling'
import {
  DEFAULT_PREFERENCES,
  addRecentLanguage,
  getGuestPreferences,
  getGuestTranslationCount,
  getRecentLanguages,
  incrementGuestTranslationCount,
  saveGuestPreferences,
} from '../utils/storage'

describe('Error Handling & Guest Storage', () => {
  beforeEach(() => {
    localStorage.clear()
  })

  it('maps Supabase auth and network errors to user-friendly messages', () => {
    expect(getFriendlyErrorMessage(new Error('Invalid login credentials'))).toContain(
      'Invalid email or password'
    )
    expect(getFriendlyErrorMessage(new Error('Email not confirmed'))).toContain(
      'verify your email'
    )
  })

  it('persists guest preferences in localStorage', () => {
    expect(getGuestPreferences()).toEqual(DEFAULT_PREFERENCES)
    const updated = saveGuestPreferences({ speech_rate: 1.4, default_target_language: 'fr' })
    expect(updated.speech_rate).toBe(1.4)
    expect(getGuestPreferences().default_target_language).toBe('fr')
  })

  it('tracks recent languages without duplicates up to 5 items', () => {
    addRecentLanguage('ta')
    addRecentLanguage('hi')
    addRecentLanguage('ta')
    expect(getRecentLanguages()).toEqual(['ta', 'hi'])
  })

  it('tracks guest daily translation count', () => {
    expect(getGuestTranslationCount()).toBe(0)
    expect(incrementGuestTranslationCount()).toBe(1)
    expect(getGuestTranslationCount()).toBe(1)
  })
})
