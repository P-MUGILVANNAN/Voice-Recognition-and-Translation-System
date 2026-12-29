export const SUPPORTED_LANGUAGES = [
  {
    code: 'en',
    name: 'English',
    nativeName: 'English',
    speechRecognitionLang: 'en-US',
    speechSynthesisLang: 'en-US',
    rtl: false,
  },
  {
    code: 'ta',
    name: 'Tamil',
    nativeName: 'தமிழ்',
    speechRecognitionLang: 'ta-IN',
    speechSynthesisLang: 'ta-IN',
    rtl: false,
  },
  {
    code: 'hi',
    name: 'Hindi',
    nativeName: 'हिन्दी',
    speechRecognitionLang: 'hi-IN',
    speechSynthesisLang: 'hi-IN',
    rtl: false,
  },
  {
    code: 'te',
    name: 'Telugu',
    nativeName: 'తెలుగు',
    speechRecognitionLang: 'te-IN',
    speechSynthesisLang: 'te-IN',
    rtl: false,
  },
  {
    code: 'ml',
    name: 'Malayalam',
    nativeName: 'മലയാളം',
    speechRecognitionLang: 'ml-IN',
    speechSynthesisLang: 'ml-IN',
    rtl: false,
  },
  {
    code: 'kn',
    name: 'Kannada',
    nativeName: 'ಕನ್ನಡ',
    speechRecognitionLang: 'kn-IN',
    speechSynthesisLang: 'kn-IN',
    rtl: false,
  },
  {
    code: 'bn',
    name: 'Bengali',
    nativeName: 'বাংলা',
    speechRecognitionLang: 'bn-IN',
    speechSynthesisLang: 'bn-IN',
    rtl: false,
  },
  {
    code: 'fr',
    name: 'French',
    nativeName: 'Français',
    speechRecognitionLang: 'fr-FR',
    speechSynthesisLang: 'fr-FR',
    rtl: false,
  },
  {
    code: 'de',
    name: 'German',
    nativeName: 'Deutsch',
    speechRecognitionLang: 'de-DE',
    speechSynthesisLang: 'de-DE',
    rtl: false,
  },
  {
    code: 'es',
    name: 'Spanish',
    nativeName: 'Español',
    speechRecognitionLang: 'es-ES',
    speechSynthesisLang: 'es-ES',
    rtl: false,
  },
  {
    code: 'ja',
    name: 'Japanese',
    nativeName: '日本語',
    speechRecognitionLang: 'ja-JP',
    speechSynthesisLang: 'ja-JP',
    rtl: false,
  },
  {
    code: 'ko',
    name: 'Korean',
    nativeName: '한국어',
    speechRecognitionLang: 'ko-KR',
    speechSynthesisLang: 'ko-KR',
    rtl: false,
  },
  {
    code: 'ar',
    name: 'Arabic',
    nativeName: 'العربية',
    speechRecognitionLang: 'ar-SA',
    speechSynthesisLang: 'ar-SA',
    rtl: true,
  },
  {
    code: 'ru',
    name: 'Russian',
    nativeName: 'Русский',
    speechRecognitionLang: 'ru-RU',
    speechSynthesisLang: 'ru-RU',
    rtl: false,
  },
  {
    code: 'zh-CN',
    name: 'Chinese',
    nativeName: '中文 (简体)',
    speechRecognitionLang: 'zh-CN',
    speechSynthesisLang: 'zh-CN',
    rtl: false,
  },
  {
    code: 'it',
    name: 'Italian',
    nativeName: 'Italiano',
    speechRecognitionLang: 'it-IT',
    speechSynthesisLang: 'it-IT',
    rtl: false,
  },
  {
    code: 'pt',
    name: 'Portuguese',
    nativeName: 'Português',
    speechRecognitionLang: 'pt-PT',
    speechSynthesisLang: 'pt-PT',
    rtl: false,
  },
]

export const LANGUAGE_BY_CODE = Object.fromEntries(
  SUPPORTED_LANGUAGES.map((lang) => [lang.code, lang])
)

export function getLanguageByCode(code) {
  return LANGUAGE_BY_CODE[code] || {
    code,
    name: code?.toUpperCase() || 'Unknown',
    nativeName: code || '',
    speechRecognitionLang: code || 'en-US',
    speechSynthesisLang: code || 'en-US',
    rtl: false,
  }
}

export function getLanguageName(code) {
  return getLanguageByCode(code).name
}

export const MAX_TRANSLATION_CHARACTERS = 2000
export const GUEST_SESSION_TRANSLATION_LIMIT = 15
