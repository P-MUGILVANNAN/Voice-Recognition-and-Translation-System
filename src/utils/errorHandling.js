export function getFriendlyErrorMessage(error, fallback = 'Something went wrong. Please try again.') {
  if (!error) return fallback

  if (typeof error === 'string') return error

  const message = error.message || error.error_description || error.msg || ''
  const lower = message.toLowerCase()

  if (!navigator.onLine || lower.includes('failed to fetch') || lower.includes('networkerror')) {
    return 'Unable to reach the server. Please check your internet connection and try again.'
  }

  if (lower.includes('invalid login credentials')) {
    return 'Invalid email or password. Please check your credentials and try again.'
  }

  if (lower.includes('email not confirmed')) {
    return 'Please verify your email address before signing in. Check your inbox for the confirmation link.'
  }

  if (lower.includes('user already registered')) {
    return 'An account with this email already exists. Try signing in instead.'
  }

  if (lower.includes('auth session missing')) {
    return 'Your password reset link has expired or is invalid. Please request a new reset link.'
  }

  if (lower.includes('jwt expired') || lower.includes('session_not_found') || lower.includes('refresh_token_not_found')) {
    return 'Your session has expired. Please sign in again.'
  }

  if (lower.includes('rate limit') || lower.includes('too many requests')) {
    return 'Too many requests in a short time. Please wait a moment and try again.'
  }

  if (lower.includes('quota')) {
    return message
  }

  if (message) return message
  return fallback
}
