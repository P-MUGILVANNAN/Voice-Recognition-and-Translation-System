import { useEffect, useState } from 'react'
import { Save } from 'lucide-react'
import { DashboardLayout } from '../../components/layout/DashboardLayout'
import { LanguageSelector } from '../../components/translator/LanguageSelector'
import { useAuth } from '../../hooks/useAuth'
import { useToast } from '../../context/ToastContext'
import { getFriendlyErrorMessage } from '../../utils/errorHandling'

export default function SettingsPage() {
  const { preferences, updatePreferences } = useAuth()
  const toast = useToast()

  const [form, setForm] = useState(preferences)
  const [saving, setSaving] = useState(false)

  useEffect(() => {
    setForm(preferences)
  }, [preferences])

  const handleSubmit = async (e) => {
    e.preventDefault()
    if (form.default_source_language === form.default_target_language) {
      toast.error('Default source and target languages should be different.')
      return
    }
    setSaving(true)
    try {
      await updatePreferences(form)
      toast.success('Application preferences saved.')
    } catch (err) {
      toast.error(getFriendlyErrorMessage(err, 'Failed to save preferences.'))
    } finally {
      setSaving(false)
    }
  }

  return (
    <DashboardLayout
      title="Application Settings"
      subtitle="Customize default languages, speech output, and history preferences"
    >
      <form
        onSubmit={handleSubmit}
        className="max-w-2xl rounded-2xl border border-slate-200 bg-white p-6 shadow-2xs space-y-6"
      >
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <LanguageSelector
            id="pref-source-lang"
            label="Default Source Language"
            value={form.default_source_language}
            onChange={(val) => setForm((f) => ({ ...f, default_source_language: val }))}
          />
          <LanguageSelector
            id="pref-target-lang"
            label="Default Target Language"
            value={form.default_target_language}
            onChange={(val) => setForm((f) => ({ ...f, default_target_language: val }))}
          />
        </div>

        <div className="space-y-4 pt-2 border-t border-slate-100">
          <h2 className="text-sm font-semibold text-[#0F172A]">Speech Synthesis Defaults</h2>

          <label className="block">
            <div className="flex justify-between text-sm text-slate-700 mb-1">
              <span>Speech Speed</span>
              <span className="font-medium text-[#4F46E5]">{form.speech_rate}x</span>
            </div>
            <input
              type="range"
              min="0.5"
              max="2.0"
              step="0.1"
              value={form.speech_rate}
              onChange={(e) => setForm((f) => ({ ...f, speech_rate: Number(e.target.value) }))}
              className="w-full accent-[#4F46E5]"
            />
          </label>

          <label className="block">
            <div className="flex justify-between text-sm text-slate-700 mb-1">
              <span>Speech Pitch</span>
              <span className="font-medium text-[#4F46E5]">{form.speech_pitch}</span>
            </div>
            <input
              type="range"
              min="0.5"
              max="2.0"
              step="0.1"
              value={form.speech_pitch}
              onChange={(e) => setForm((f) => ({ ...f, speech_pitch: Number(e.target.value) }))}
              className="w-full accent-[#4F46E5]"
            />
          </label>

          <label className="block">
            <div className="flex justify-between text-sm text-slate-700 mb-1">
              <span>Speech Volume</span>
              <span className="font-medium text-[#4F46E5]">
                {Math.round(form.speech_volume * 100)}%
              </span>
            </div>
            <input
              type="range"
              min="0"
              max="1"
              step="0.1"
              value={form.speech_volume}
              onChange={(e) => setForm((f) => ({ ...f, speech_volume: Number(e.target.value) }))}
              className="w-full accent-[#4F46E5]"
            />
          </label>
        </div>

        <div className="space-y-3 pt-2 border-t border-slate-100">
          <h2 className="text-sm font-semibold text-[#0F172A]">Automation &amp; History</h2>

          <label className="flex items-center justify-between gap-4 cursor-pointer">
            <div>
              <p className="text-sm font-medium text-slate-700">Automatic Translation</p>
              <p className="text-xs text-slate-500">
                Automatically translate after voice recognition stops
              </p>
            </div>
            <input
              type="checkbox"
              checked={Boolean(form.auto_translate)}
              onChange={(e) => setForm((f) => ({ ...f, auto_translate: e.target.checked }))}
              className="h-4 w-4 rounded border-slate-300 text-[#4F46E5] focus:ring-[#4F46E5]"
            />
          </label>

          <label className="flex items-center justify-between gap-4 cursor-pointer">
            <div>
              <p className="text-sm font-medium text-slate-700">Save Translation History</p>
              <p className="text-xs text-slate-500">
                Store completed translations in your Supabase history
              </p>
            </div>
            <input
              type="checkbox"
              checked={Boolean(form.save_history)}
              onChange={(e) => setForm((f) => ({ ...f, save_history: e.target.checked }))}
              className="h-4 w-4 rounded border-slate-300 text-[#4F46E5] focus:ring-[#4F46E5]"
            />
          </label>
        </div>

        <button
          type="submit"
          disabled={saving}
          className="inline-flex items-center gap-2 rounded-xl bg-[#4F46E5] px-5 py-2.5 text-sm font-semibold text-white hover:bg-indigo-700 disabled:opacity-50"
        >
          <Save className="h-4 w-4" />
          {saving ? 'Saving...' : 'Save Preferences'}
        </button>
      </form>
    </DashboardLayout>
  )
}
