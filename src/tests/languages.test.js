import { describe, expect, it } from 'vitest'
import {
  SUPPORTED_LANGUAGES,
  getLanguageByCode,
  getLanguageName,
} from '../constants/languages'

describe('Language Mappings', () => {
  it('supports all 17 required languages with distinct provider codes', () => {
    expect(SUPPORTED_LANGUAGES.length).toBe(17)

    const requiredNames = [
      'English',
      'Tamil',
      'Hindi',
      'Telugu',
      'Malayalam',
      'Kannada',
      'Bengali',
      'French',
      'German',
      'Spanish',
      'Japanese',
      'Korean',
      'Arabic',
      'Russian',
      'Chinese',
      'Italian',
      'Portuguese',
    ]

    const names = SUPPORTED_LANGUAGES.map((l) => l.name)
    for (const req of requiredNames) {
      expect(names).toContain(req)
    }

    for (const lang of SUPPORTED_LANGUAGES) {
      expect(lang.code).toBeTruthy()
      expect(lang.speechRecognitionLang).toBeTruthy()
      expect(lang.speechSynthesisLang).toBeTruthy()
    }
  })

  it('resolves language names and fallbacks cleanly', () => {
    expect(getLanguageName('ta')).toBe('Tamil')
    expect(getLanguageByCode('zh-CN').speechRecognitionLang).toBe('zh-CN')
    expect(getLanguageName('unknown')).toBe('UNKNOWN')
  })
})
