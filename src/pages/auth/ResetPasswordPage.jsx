import { useEffect, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { Lock, AlertCircle, ArrowLeft } from 'lucide-react'
import { BrandLogo } from '../../components/common/BrandLogo'
import { updateUserPassword } from '../../services/authService'
import { useToast } from '../../context/ToastContext'
import { getFriendlyErrorMessage } from '../../utils/errorHandling'

export default function ResetPasswordPage() {
  const navigate = useNavigate()
  const toast = useToast()

  const [password, setPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState('')
  const [linkExpired, setLinkExpired] = useState(false)

  useEffect(() => {
    const hashParams = new URLSearchParams(window.location.hash.replace(/^#/, ''))
    const queryParams = new URLSearchParams(window.location.search)
    const errCode = hashParams.get('error_code') || queryParams.get('error_code')
    const errDesc = hashParams.get('error_description') || queryParams.get('error_description')
    const err = hashParams.get('error') || queryParams.get('error')

    if (err || errCode) {
      setLinkExpired(true)
      setError(
        errCode === 'otp_expired'
          ? 'This password reset link has expired or was already used. Please request a new one.'
          : errDesc?.replace(/\+/g, ' ') || 'This password reset link is invalid or has expired.'
      )
    }
  }, [])

  const handleSubmit = async (e) => {
    e.preventDefault()
    setError('')

    if (password.length < 6) {
      setError('Password must be at least 6 characters long.')
      return
    }
    if (password !== confirmPassword) {
      setError('Passwords do not match.')
      return
    }

    setSubmitting(true)
    try {
      await updateUserPassword(password)
      toast.success('Your password has been updated.')
      navigate('/dashboard', { replace: true })
    } catch (err) {
      setError(getFriendlyErrorMessage(err, 'Unable to reset password.'))
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <div className="min-h-screen flex flex-col items-center justify-center bg-[#F8FAFC] px-4 py-12">
      <div className="mb-6">
        <BrandLogo />
      </div>

      <div className="w-full max-w-md rounded-2xl border border-slate-200 bg-white p-6 sm:p-8 shadow-sm">
        <h1 className="text-xl font-bold text-[#0F172A]">Set a new password</h1>
        <p className="mt-1 text-sm text-slate-600">
          Choose a strong password for your VoiceBridge AI account.
        </p>

        {error && (
          <div className="mt-4 flex items-start gap-2 rounded-xl border border-red-200 bg-red-50 p-3 text-sm text-[#DC2626]">
            <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" />
            <span>{error}</span>
          </div>
        )}

        {linkExpired ? (
          <div className="mt-6 space-y-3">
            <Link
              to="/forgot-password"
              className="flex w-full items-center justify-center rounded-xl bg-[#4F46E5] px-4 py-2.5 text-sm font-semibold text-white hover:bg-indigo-700"
            >
              Request New Reset Link
            </Link>
            <Link
              to="/login"
              className="flex w-full items-center justify-center gap-1.5 text-sm font-medium text-slate-600 hover:text-[#4F46E5]"
            >
              <ArrowLeft className="h-4 w-4" />
              Back to Sign In
            </Link>
          </div>
        ) : (
        <form onSubmit={handleSubmit} className="mt-6 space-y-4">
          <div>
            <label htmlFor="new-password" className="block text-sm font-medium text-slate-700 mb-1">
              New password
            </label>
            <div className="relative">
              <Lock className="absolute left-3.5 top-3 h-4 w-4 text-slate-400" />
              <input
                id="new-password"
                type="password"
                required
                minLength={6}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="At least 6 characters"
                className="w-full rounded-xl border border-slate-200 pl-10 pr-3.5 py-2.5 text-sm text-[#0F172A] focus:border-[#4F46E5] focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
              />
            </div>
          </div>

          <div>
            <label htmlFor="confirm-new-password" className="block text-sm font-medium text-slate-700 mb-1">
              Confirm new password
            </label>
            <div className="relative">
              <Lock className="absolute left-3.5 top-3 h-4 w-4 text-slate-400" />
              <input
                id="confirm-new-password"
                type="password"
                required
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                placeholder="Repeat new password"
                className="w-full rounded-xl border border-slate-200 pl-10 pr-3.5 py-2.5 text-sm text-[#0F172A] focus:border-[#4F46E5] focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
              />
            </div>
          </div>

          <button
            type="submit"
            disabled={submitting}
            className="w-full rounded-xl bg-[#4F46E5] px-4 py-2.5 text-sm font-semibold text-white hover:bg-indigo-700 disabled:opacity-50"
          >
            {submitting ? 'Updating...' : 'Update Password'}
          </button>
        </form>
        )}
      </div>
    </div>
  )
}
