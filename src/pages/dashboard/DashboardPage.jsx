import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import {
  Languages,
  Mic,
  Type,
  Star,
  Globe2,
  Plus,
  ArrowRight,
  AlertCircle,
} from 'lucide-react'
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
  PieChart,
  Pie,
  Cell,
} from 'recharts'
import { DashboardLayout } from '../../components/layout/DashboardLayout'
import { LoadingSkeleton } from '../../components/common/LoadingSkeleton'
import { EmptyState } from '../../components/common/EmptyState'
import { useAuth } from '../../hooks/useAuth'
import { fetchDashboardAnalytics } from '../../services/historyService'
import { getLanguageName } from '../../constants/languages'
import { formatDateTime } from '../../utils/download'
import { getFriendlyErrorMessage } from '../../utils/errorHandling'

export default function DashboardPage() {
  const { user } = useAuth()
  const [data, setData] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  useEffect(() => {
    if (!user) return
    let active = true
    setLoading(true)
    fetchDashboardAnalytics(user.id)
      .then((res) => {
        if (active) setData(res)
      })
      .catch((err) => {
        if (active) setError(getFriendlyErrorMessage(err, 'Failed to load dashboard analytics.'))
      })
      .finally(() => {
        if (active) setLoading(false)
      })
    return () => {
      active = false
    }
  }, [user])

  const kpis = data?.kpis || {
    totalTranslations: 0,
    voiceTranslations: 0,
    textTranslations: 0,
    favouriteTranslations: 0,
    languagesUsed: 0,
  }

  const kpiCards = [
    { label: 'Total Translations', value: kpis.totalTranslations, icon: Languages, color: 'text-[#4F46E5] bg-indigo-50' },
    { label: 'Voice Translations', value: kpis.voiceTranslations, icon: Mic, color: 'text-[#7C3AED] bg-violet-50' },
    { label: 'Text Translations', value: kpis.textTranslations, icon: Type, color: 'text-sky-600 bg-sky-50' },
    { label: 'Favourites', value: kpis.favouriteTranslations, icon: Star, color: 'text-amber-600 bg-amber-50' },
    { label: 'Languages Used', value: kpis.languagesUsed, icon: Globe2, color: 'text-[#16A34A] bg-green-50' },
  ]

  return (
    <DashboardLayout
      title="Dashboard"
      subtitle="Your real-time translation activity and statistics"
      actions={
        <Link
          to="/translate"
          className="inline-flex items-center gap-1.5 rounded-xl bg-[#4F46E5] px-3.5 py-2 text-sm font-medium text-white shadow-xs hover:bg-indigo-700 transition-colors"
        >
          <Plus className="h-4 w-4" />
          <span className="hidden sm:inline">Quick Translate</span>
        </Link>
      }
    >
      {error && (
        <div className="mb-6 flex items-center gap-2 rounded-2xl border border-red-200 bg-red-50 p-4 text-sm text-[#DC2626]">
          <AlertCircle className="h-4 w-4 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {/* KPI Cards */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-4">
        {kpiCards.map((card) => {
          const Icon = card.icon
          return (
            <div
              key={card.label}
              className="rounded-2xl border border-slate-200 bg-white p-4 shadow-2xs"
            >
              <div className="flex items-center justify-between">
                <span className="text-xs font-medium text-slate-500">{card.label}</span>
                <div className={`flex h-8 w-8 items-center justify-center rounded-lg ${card.color}`}>
                  <Icon className="h-4 w-4" />
                </div>
              </div>
              <p className="mt-3 text-2xl font-bold text-[#0F172A]">
                {loading ? '—' : card.value.toLocaleString()}
              </p>
            </div>
          )
        })}
      </div>

      {loading ? (
        <div className="mt-6 grid grid-cols-1 lg:grid-cols-3 gap-6">
          <div className="lg:col-span-2 rounded-2xl border border-slate-200 bg-white p-6">
            <LoadingSkeleton lines={6} />
          </div>
          <div className="rounded-2xl border border-slate-200 bg-white p-6">
            <LoadingSkeleton lines={6} />
          </div>
        </div>
      ) : (
        <>
          {/* Charts Row */}
          <div className="mt-6 grid grid-cols-1 lg:grid-cols-3 gap-6">
            <div className="lg:col-span-2 rounded-2xl border border-slate-200 bg-white p-5 shadow-2xs">
              <h2 className="text-base font-semibold text-[#0F172A]">
                7-Day Translation Activity
              </h2>
              <p className="text-xs text-slate-500 mb-4">
                Voice vs. text translations over the past week
              </p>
              <div className="h-64 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={data?.activityData || []}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" vertical={false} />
                    <XAxis dataKey="label" tick={{ fontSize: 11, fill: '#64748B' }} />
                    <YAxis allowDecimals={false} tick={{ fontSize: 11, fill: '#64748B' }} />
                    <Tooltip
                      contentStyle={{
                        borderRadius: '12px',
                        border: '1px solid #E2E8F0',
                        fontSize: '12px',
                      }}
                    />
                    <Bar dataKey="voice" name="Voice" stackId="a" fill="#4F46E5" radius={[0, 0, 0, 0]} />
                    <Bar dataKey="text" name="Text" stackId="a" fill="#7C3AED" radius={[6, 6, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>

            <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-2xs flex flex-col">
              <h2 className="text-base font-semibold text-[#0F172A]">Input Distribution</h2>
              <p className="text-xs text-slate-500 mb-2">Voice vs. text translations</p>
              {kpis.totalTranslations === 0 ? (
                <div className="flex-1 flex items-center justify-center text-sm text-slate-400">
                  No translations recorded yet
                </div>
              ) : (
                <div className="h-52 w-full">
                  <ResponsiveContainer width="100%" height="100%">
                    <PieChart>
                      <Pie
                        data={data?.inputDistribution || []}
                        dataKey="value"
                        nameKey="name"
                        innerRadius={48}
                        outerRadius={76}
                        paddingAngle={4}
                      >
                        {(data?.inputDistribution || []).map((entry) => (
                          <Cell key={entry.name} fill={entry.color} />
                        ))}
                      </Pie>
                      <Tooltip />
                    </PieChart>
                  </ResponsiveContainer>
                </div>
              )}
              <div className="mt-auto flex items-center justify-center gap-5 text-xs font-medium text-slate-600">
                <span className="flex items-center gap-1.5">
                  <span className="h-2.5 w-2.5 rounded-full bg-[#4F46E5]" />
                  Voice ({kpis.voiceTranslations})
                </span>
                <span className="flex items-center gap-1.5">
                  <span className="h-2.5 w-2.5 rounded-full bg-[#7C3AED]" />
                  Text ({kpis.textTranslations})
                </span>
              </div>
            </div>
          </div>

          {/* Bottom Row: Top Languages, Recent History, Favourites Preview */}
          <div className="mt-6 grid grid-cols-1 lg:grid-cols-3 gap-6">
            {/* Frequently Used Languages */}
            <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-2xs">
              <h2 className="text-base font-semibold text-[#0F172A]">
                Frequently Used Target Languages
              </h2>
              <div className="mt-4 space-y-3">
                {!data?.topLanguages?.length ? (
                  <p className="text-sm text-slate-400">
                    Translate text or speech to see your top languages.
                  </p>
                ) : (
                  data.topLanguages.map((item) => {
                    const pct = Math.round((item.count / kpis.totalTranslations) * 100)
                    return (
                      <div key={item.code}>
                        <div className="flex items-center justify-between text-xs font-medium mb-1">
                          <span className="text-slate-700">{getLanguageName(item.code)}</span>
                          <span className="text-slate-500">
                            {item.count} ({pct}%)
                          </span>
                        </div>
                        <div className="h-2 rounded-full bg-slate-100 overflow-hidden">
                          <div
                            className="h-full rounded-full bg-[#4F46E5]"
                            style={{ width: `${pct}%` }}
                          />
                        </div>
                      </div>
                    )
                  })
                )}
              </div>
            </div>

            {/* Recent Translations */}
            <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-2xs">
              <div className="flex items-center justify-between">
                <h2 className="text-base font-semibold text-[#0F172A]">Recent History</h2>
                <Link
                  to="/history"
                  className="inline-flex items-center gap-1 text-xs font-medium text-[#4F46E5] hover:underline"
                >
                  View all
                  <ArrowRight className="h-3.5 w-3.5" />
                </Link>
              </div>
              <div className="mt-4 space-y-3">
                {!data?.recentTranslations?.length ? (
                  <EmptyState
                    icon={Languages}
                    title="No translations yet"
                    description="Start your first translation to see it here."
                    action={
                      <Link
                        to="/translate"
                        className="inline-flex items-center gap-1.5 rounded-xl bg-[#4F46E5] px-3.5 py-2 text-xs font-medium text-white"
                      >
                        Open Translator
                      </Link>
                    }
                  />
                ) : (
                  data.recentTranslations.map((item) => (
                    <div
                      key={item.id}
                      className="rounded-xl border border-slate-100 bg-[#F8FAFC] p-3 text-xs"
                    >
                      <div className="flex items-center justify-between text-slate-500 mb-1">
                        <span className="font-medium text-[#4F46E5]">
                          {getLanguageName(item.source_language)} &rarr;{' '}
                          {getLanguageName(item.target_language)}
                        </span>
                        <span>{formatDateTime(item.created_at)}</span>
                      </div>
                      <p className="text-[#0F172A] font-medium truncate">{item.original_text}</p>
                      <p className="text-slate-600 truncate mt-0.5">{item.translated_text}</p>
                    </div>
                  ))
                )}
              </div>
            </div>

            {/* Favourites Preview */}
            <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-2xs">
              <div className="flex items-center justify-between">
                <h2 className="text-base font-semibold text-[#0F172A]">Favourite Phrases</h2>
                <Link
                  to="/favourites"
                  className="inline-flex items-center gap-1 text-xs font-medium text-[#4F46E5] hover:underline"
                >
                  Manage
                  <ArrowRight className="h-3.5 w-3.5" />
                </Link>
              </div>
              <div className="mt-4 space-y-3">
                {!data?.favouritePreview?.length ? (
                  <p className="text-sm text-slate-400">
                    Star any translation to keep it in your favourites.
                  </p>
                ) : (
                  data.favouritePreview.map((item) => (
                    <div
                      key={item.id}
                      className="rounded-xl border border-amber-100 bg-amber-50/40 p-3 text-xs"
                    >
                      <div className="flex items-center justify-between text-slate-500 mb-1">
                        <span className="font-medium text-amber-700">
                          {getLanguageName(item.source_language)} &rarr;{' '}
                          {getLanguageName(item.target_language)}
                        </span>
                        <Star className="h-3.5 w-3.5 text-amber-500" fill="currentColor" />
                      </div>
                      <p className="text-[#0F172A] font-medium truncate">{item.original_text}</p>
                      <p className="text-slate-600 truncate mt-0.5">{item.translated_text}</p>
                    </div>
                  ))
                )}
              </div>
            </div>
          </div>
        </>
      )}
    </DashboardLayout>
  )
}
