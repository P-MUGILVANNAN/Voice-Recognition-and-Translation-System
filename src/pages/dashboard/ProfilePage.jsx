import { useEffect, useState } from 'react'
import { User, Mail, Calendar, Lock, Save } from 'lucide-react'
import { DashboardLayout } from '../../components/layout/DashboardLayout'
import { useAuth } from '../../hooks/useAuth'
import { useToast } from '../../context/ToastContext'
import { updateUserPassword } from '../../services/authService'
import { formatDateTime } from '../../utils/download'
import { getFriendlyErrorMessage } from '../../utils/errorHandling'

export default function ProfilePage() {
  const { user, profile, updateProfile } = useAuth()
  const toast = useToast()

  const [fullName, setFullName] = useState(profile?.full_name || '')
  const [avatarUrl, setAvatarUrl] = useState(profile?.avatar_url || '')
  const [savingProfile, setSavingProfile] = useState(false)

  const [newPassword, setNewPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [savingPassword, setSavingPassword] = useState(false)

  useEffect(() => {
    setFullName(profile?.full_name || user?.user_metadata?.full_name || '')
    setAvatarUrl(profile?.avatar_url || '')
  }, [profile, user])

  const handleSaveProfile = async (e) => {
    e.preventDefault()
    if (fullName.trim().length < 2) {
      toast.error('Full name must be at least 2 characters.')
      return
    }
    setSavingProfile(true)
    try {
      await updateProfile({ full_name: fullName, avatar_url: avatarUrl })
      toast.success('Profile updated successfully.')
    } catch (err) {
      toast.error(getFriendlyErrorMessage(err, 'Failed to update profile.'))
    } finally {
      setSavingProfile(false)
    }
  }

  const handleChangePassword = async (e) => {
    e.preventDefault()
    if (newPassword.length < 6) {
      toast.error('New password must be at least 6 characters.')
      return
    }
    if (newPassword !== confirmPassword) {
      toast.error('Passwords do not match.')
      return
    }
    setSavingPassword(true)
    try {
      await updateUserPassword(newPassword)
      setNewPassword('')
      setConfirmPassword('')
      toast.success('Password changed successfully.')
    } catch (err) {
      toast.error(getFriendlyErrorMessage(err, 'Failed to change password.'))
    } finally {
      setSavingPassword(false)
    }
  }

  return (
    <DashboardLayout title="User Profile" subtitle="Manage your personal information and security">
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Profile Details */}
        <form
          onSubmit={handleSaveProfile}
          className="rounded-2xl border border-slate-200 bg-white p-6 shadow-2xs space-y-5"
        >
          <div className="flex items-center gap-4">
            {avatarUrl ? (
              <img
                src={avatarUrl}
                alt="Profile avatar"
                className="h-14 w-14 rounded-full object-cover border border-slate-200"
              />
            ) : (
              <div className="flex h-14 w-14 items-center justify-center rounded-full bg-indigo-100 text-lg font-bold text-[#4F46E5]">
                {(fullName || user?.email || 'U').slice(0, 2).toUpperCase()}
              </div>
            )}
            <div>
              <h2 className="text-base font-semibold text-[#0F172A]">
                {fullName || 'VoiceBridge User'}
              </h2>
              <p className="text-xs text-slate-500 flex items-center gap-1 mt-0.5">
                <Calendar className="h-3.5 w-3.5" />
                Joined {formatDateTime(profile?.created_at || user?.created_at)}
              </p>
            </div>
          </div>

          <div>
            <label htmlFor="profile-name" className="block text-sm font-medium text-slate-700 mb-1">
              Full Name
            </label>
            <div className="relative">
              <User className="absolute left-3.5 top-3 h-4 w-4 text-slate-400" />
              <input
                id="profile-name"
                type="text"
                required
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                className="w-full rounded-xl border border-slate-200 pl-10 pr-3.5 py-2.5 text-sm focus:border-[#4F46E5] focus:outline-none"
              />
            </div>
          </div>

          <div>
            <label htmlFor="profile-email" className="block text-sm font-medium text-slate-700 mb-1">
              Email Address
            </label>
            <div className="relative">
              <Mail className="absolute left-3.5 top-3 h-4 w-4 text-slate-400" />
              <input
                id="profile-email"
                type="email"
                disabled
                value={user?.email || ''}
                className="w-full rounded-xl border border-slate-200 bg-slate-50 pl-10 pr-3.5 py-2.5 text-sm text-slate-500"
              />
            </div>
          </div>

          <div>
            <label htmlFor="profile-avatar" className="block text-sm font-medium text-slate-700 mb-1">
              Avatar Image URL (optional)
            </label>
            <input
              id="profile-avatar"
              type="url"
              value={avatarUrl}
              onChange={(e) => setAvatarUrl(e.target.value)}
              placeholder="https://example.com/avatar.png"
              className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm focus:border-[#4F46E5] focus:outline-none"
            />
          </div>

          <button
            type="submit"
            disabled={savingProfile}
            className="inline-flex items-center gap-2 rounded-xl bg-[#4F46E5] px-5 py-2.5 text-sm font-semibold text-white hover:bg-indigo-700 disabled:opacity-50"
          >
            <Save className="h-4 w-4" />
            {savingProfile ? 'Saving...' : 'Save Profile'}
          </button>
        </form>

        {/* Change Password */}
        <form
          onSubmit={handleChangePassword}
          className="rounded-2xl border border-slate-200 bg-white p-6 shadow-2xs space-y-5 h-fit"
        >
          <div>
            <h2 className="text-base font-semibold text-[#0F172A]">Change Password</h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Update your account password to keep your workspace secure.
            </p>
          </div>

          <div>
            <label htmlFor="change-pw" className="block text-sm font-medium text-slate-700 mb-1">
              New Password
            </label>
            <div className="relative">
              <Lock className="absolute left-3.5 top-3 h-4 w-4 text-slate-400" />
              <input
                id="change-pw"
                type="password"
                required
                minLength={6}
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                placeholder="At least 6 characters"
                className="w-full rounded-xl border border-slate-200 pl-10 pr-3.5 py-2.5 text-sm focus:border-[#4F46E5] focus:outline-none"
              />
            </div>
          </div>

          <div>
            <label htmlFor="confirm-pw" className="block text-sm font-medium text-slate-700 mb-1">
              Confirm New Password
            </label>
            <div className="relative">
              <Lock className="absolute left-3.5 top-3 h-4 w-4 text-slate-400" />
              <input
                id="confirm-pw"
                type="password"
                required
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                placeholder="Repeat new password"
                className="w-full rounded-xl border border-slate-200 pl-10 pr-3.5 py-2.5 text-sm focus:border-[#4F46E5] focus:outline-none"
              />
            </div>
          </div>

          <button
            type="submit"
            disabled={savingPassword}
            className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-5 py-2.5 text-sm font-semibold text-[#0F172A] hover:bg-slate-50 disabled:opacity-50"
          >
            {savingPassword ? 'Updating...' : 'Update Password'}
          </button>
        </form>
      </div>
    </DashboardLayout>
  )
}
