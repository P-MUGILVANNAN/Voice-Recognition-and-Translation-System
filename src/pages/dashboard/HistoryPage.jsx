import { useCallback, useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import {
  Search,
  Star,
  Trash2,
  Copy,
  Volume2,
  RotateCcw,
  Download,
  ChevronLeft,
  ChevronRight,
  Mic,
  Type,
  History as HistoryIcon,
} from 'lucide-react'
import { DashboardLayout } from '../../components/layout/DashboardLayout'
import { ConfirmDialog } from '../../components/common/ConfirmDialog'
import { EmptyState } from '../../components/common/EmptyState'
import { LoadingSkeleton } from '../../components/common/LoadingSkeleton'
import { useAuth } from '../../hooks/useAuth'
import { useToast } from '../../context/ToastContext'
import { useSpeechSynthesis } from '../../hooks/useSpeechSynthesis'
import {
  clearAllTranslations,
  deleteTranslation,
  fetchAllTranslationsForExport,
  fetchTranslations,
  toggleFavouriteTranslation,
} from '../../services/historyService'
import {
  SUPPORTED_LANGUAGES,
  getLanguageByCode,
  getLanguageName,
} from '../../constants/languages'
import { copyToClipboard, downloadTextFile, formatDateTime } from '../../utils/download'
import { getFriendlyErrorMessage } from '../../utils/errorHandling'

const PAGE_SIZE = 10

export default function HistoryPage() {
  const { user, preferences } = useAuth()
  const toast = useToast()
  const navigate = useNavigate()
  const { speak } = useSpeechSynthesis()

  const [items, setItems] = useState([])
  const [totalCount, setTotalCount] = useState(0)
  const [totalPages, setTotalPages] = useState(1)
  const [page, setPage] = useState(1)
  const [loading, setLoading] = useState(true)

  const [searchInput, setSearchInput] = useState('')
  const [debouncedSearch, setDebouncedSearch] = useState('')
  const [targetLanguage, setTargetLanguage] = useState('')
  const [inputType, setInputType] = useState('')
  const [dateFrom, setDateFrom] = useState('')
  const [sortOrder, setSortOrder] = useState('newest')

  const [deleteTarget, setDeleteTarget] = useState(null)
  const [confirmClearAll, setConfirmClearAll] = useState(false)
  const [actionLoading, setActionLoading] = useState(false)

  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedSearch(searchInput)
      setPage(1)
    }, 350)
    return () => clearTimeout(timer)
  }, [searchInput])

  const loadHistory = useCallback(async () => {
    if (!user) return
    setLoading(true)
    try {
      const res = await fetchTranslations({
        userId: user.id,
        page,
        pageSize: PAGE_SIZE,
        search: debouncedSearch,
        targetLanguage,
        inputType,
        dateFrom,
        sortOrder,
      })
      setItems(res.items)
      setTotalCount(res.totalCount)
      setTotalPages(res.totalPages)
    } catch (err) {
      toast.error(getFriendlyErrorMessage(err, 'Failed to load translation history.'))
    } finally {
      setLoading(false)
    }
  }, [user, page, debouncedSearch, targetLanguage, inputType, dateFrom, sortOrder, toast])

  useEffect(() => {
    loadHistory()
  }, [loadHistory])

  const handleToggleFavourite = async (item) => {
    try {
      const updated = await toggleFavouriteTranslation(item.id, !item.is_favourite)
      setItems((prev) => prev.map((row) => (row.id === item.id ? updated : row)))
      toast.success(updated.is_favourite ? 'Added to favourites.' : 'Removed from favourites.')
    } catch (err) {
      toast.error(getFriendlyErrorMessage(err, 'Could not update favourite.'))
    }
  }

  const handleDeleteOne = async () => {
    if (!deleteTarget) return
    setActionLoading(true)
    try {
      await deleteTranslation(deleteTarget.id)
      toast.success('Translation deleted.')
      setDeleteTarget(null)
      loadHistory()
    } catch (err) {
      toast.error(getFriendlyErrorMessage(err, 'Could not delete translation.'))
    } finally {
      setActionLoading(false)
    }
  }

  const handleClearAll = async () => {
    if (!user) return
    setActionLoading(true)
    try {
      await clearAllTranslations(user.id)
      toast.success('All translation history cleared.')
      setConfirmClearAll(false)
      setPage(1)
      loadHistory()
    } catch (err) {
      toast.error(getFriendlyErrorMessage(err, 'Could not clear history.'))
    } finally {
      setActionLoading(false)
    }
  }

  const handleExportAll = async () => {
    if (!user) return
    try {
      const all = await fetchAllTranslationsForExport(user.id, false)
      if (!all.length) {
        toast.info('No history records to export.')
        return
      }
      const text = all
        .map(
          (r) =>
            `[${formatDateTime(r.created_at)}] (${r.input_type.toUpperCase()}) ${getLanguageName(
              r.source_language
            )} -> ${getLanguageName(r.target_language)}\nOriginal: ${
              r.original_text
            }\nTranslated: ${r.translated_text}\n`
        )
        .join('\n---\n\n')
      downloadTextFile(`voicebridge-history-${new Date().toISOString().slice(0, 10)}.txt`, text)
      toast.success('Translation history downloaded.')
    } catch (err) {
      toast.error(getFriendlyErrorMessage(err, 'Export failed.'))
    }
  }

  const handleListen = (item) => {
    const langObj = getLanguageByCode(item.target_language)
    const ok = speak({
      text: item.translated_text,
      lang: langObj.speechSynthesisLang,
      rate: preferences?.speech_rate ?? 1.0,
      pitch: preferences?.speech_pitch ?? 1.0,
      volume: preferences?.speech_volume ?? 1.0,
      id: item.id,
    })
    if (!ok) {
      toast.info(`No compatible voice installed for ${langObj.name}.`)
    }
  }

  return (
    <DashboardLayout
      title="Translation History"
      subtitle={`${totalCount} total saved translations`}
      actions={
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={handleExportAll}
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50"
          >
            <Download className="h-3.5 w-3.5" />
            <span className="hidden sm:inline">Download</span>
          </button>
          <button
            type="button"
            onClick={() => setConfirmClearAll(true)}
            disabled={totalCount === 0}
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-medium text-[#DC2626] hover:bg-red-50 disabled:opacity-40"
          >
            <Trash2 className="h-3.5 w-3.5" />
            <span className="hidden sm:inline">Clear All</span>
          </button>
        </div>
      }
    >
      {/* Filters */}
      <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-2xs mb-6">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
          <div className="relative lg:col-span-2">
            <Search className="absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
            <input
              type="text"
              value={searchInput}
              onChange={(e) => setSearchInput(e.target.value)}
              placeholder="Search original or translated text..."
              className="w-full rounded-xl border border-slate-200 pl-9 pr-3 py-2 text-sm focus:border-[#4F46E5] focus:outline-none"
            />
          </div>

          <select
            value={targetLanguage}
            onChange={(e) => {
              setTargetLanguage(e.target.value)
              setPage(1)
            }}
            className="rounded-xl border border-slate-200 px-3 py-2 text-sm text-slate-700 focus:border-[#4F46E5] focus:outline-none"
            aria-label="Filter by target language"
          >
            <option value="">All target languages</option>
            {SUPPORTED_LANGUAGES.map((l) => (
              <option key={l.code} value={l.code}>
                {l.name}
              </option>
            ))}
          </select>

          <select
            value={inputType}
            onChange={(e) => {
              setInputType(e.target.value)
              setPage(1)
            }}
            className="rounded-xl border border-slate-200 px-3 py-2 text-sm text-slate-700 focus:border-[#4F46E5] focus:outline-none"
            aria-label="Filter by input type"
          >
            <option value="">All input types</option>
            <option value="voice">Voice only</option>
            <option value="text">Text only</option>
          </select>

          <div className="flex gap-2">
            <input
              type="date"
              value={dateFrom}
              onChange={(e) => {
                setDateFrom(e.target.value)
                setPage(1)
              }}
              className="w-full rounded-xl border border-slate-200 px-2.5 py-2 text-xs text-slate-700 focus:border-[#4F46E5] focus:outline-none"
              aria-label="Filter from date"
            />
            <select
              value={sortOrder}
              onChange={(e) => {
                setSortOrder(e.target.value)
                setPage(1)
              }}
              className="rounded-xl border border-slate-200 px-2.5 py-2 text-xs text-slate-700 focus:border-[#4F46E5] focus:outline-none"
              aria-label="Sort order"
            >
              <option value="newest">Newest</option>
              <option value="oldest">Oldest</option>
            </select>
          </div>
        </div>
      </div>

      {/* List */}
      {loading ? (
        <div className="space-y-3">
          {Array.from({ length: 4 }).map((_, i) => (
            <div key={i} className="rounded-2xl border border-slate-200 bg-white p-5">
              <LoadingSkeleton lines={3} />
            </div>
          ))}
        </div>
      ) : items.length === 0 ? (
        <EmptyState
          icon={HistoryIcon}
          title="No translations found"
          description="Try adjusting your search or filters, or create a new translation."
        />
      ) : (
        <div className="space-y-3">
          {items.map((item) => (
            <div
              key={item.id}
              className="rounded-2xl border border-slate-200 bg-white p-4 sm:p-5 shadow-2xs"
            >
              <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-500 pb-3 border-b border-slate-100">
                <div className="flex items-center gap-2">
                  <span className="inline-flex items-center gap-1 rounded-full bg-indigo-50 px-2.5 py-0.5 font-medium text-[#4F46E5]">
                    {item.input_type === 'voice' ? (
                      <Mic className="h-3 w-3" />
                    ) : (
                      <Type className="h-3 w-3" />
                    )}
                    {item.input_type}
                  </span>
                  <span className="font-semibold text-[#0F172A]">
                    {getLanguageName(item.source_language)} &rarr;{' '}
                    {getLanguageName(item.target_language)}
                  </span>
                </div>
                <span>{formatDateTime(item.created_at)}</span>
              </div>

              <div className="mt-3 grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <p className="text-[11px] font-medium uppercase tracking-wider text-slate-400">
                    Original
                  </p>
                  <p className="mt-1 text-sm text-slate-700 whitespace-pre-wrap">
                    {item.original_text}
                  </p>
                </div>
                <div>
                  <p className="text-[11px] font-medium uppercase tracking-wider text-slate-400">
                    Translated
                  </p>
                  <p className="mt-1 text-sm font-medium text-[#0F172A] whitespace-pre-wrap">
                    {item.translated_text}
                  </p>
                </div>
              </div>

              <div className="mt-4 flex flex-wrap items-center justify-end gap-2 pt-3 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => handleListen(item)}
                  className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-2.5 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50"
                >
                  <Volume2 className="h-3.5 w-3.5" />
                  Listen
                </button>
                <button
                  type="button"
                  onClick={async () => {
                    await copyToClipboard(item.original_text)
                    toast.success('Original text copied.')
                  }}
                  className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-2.5 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50"
                >
                  <Copy className="h-3.5 w-3.5" />
                  Copy Original
                </button>
                <button
                  type="button"
                  onClick={async () => {
                    await copyToClipboard(item.translated_text)
                    toast.success('Translated text copied.')
                  }}
                  className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-2.5 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50"
                >
                  <Copy className="h-3.5 w-3.5" />
                  Copy Translated
                </button>
                <button
                  type="button"
                  onClick={() => navigate('/translate', { state: { reuse: item } })}
                  className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-2.5 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50"
                >
                  <RotateCcw className="h-3.5 w-3.5" />
                  Reuse
                </button>
                <button
                  type="button"
                  onClick={() => handleToggleFavourite(item)}
                  className={`inline-flex items-center gap-1 rounded-lg border px-2.5 py-1.5 text-xs font-medium ${
                    item.is_favourite
                      ? 'border-amber-200 bg-amber-50 text-amber-600'
                      : 'border-slate-200 text-slate-700 hover:bg-slate-50'
                  }`}
                >
                  <Star
                    className="h-3.5 w-3.5"
                    fill={item.is_favourite ? 'currentColor' : 'none'}
                  />
                  {item.is_favourite ? 'Favourited' : 'Favourite'}
                </button>
                <button
                  type="button"
                  onClick={() => setDeleteTarget(item)}
                  className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-2.5 py-1.5 text-xs font-medium text-[#DC2626] hover:bg-red-50"
                  aria-label="Delete translation"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Pagination */}
      {totalPages > 1 && (
        <div className="mt-6 flex items-center justify-between">
          <p className="text-xs text-slate-500">
            Page {page} of {totalPages}
          </p>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setPage((p) => Math.max(1, p - 1))}
              disabled={page <= 1}
              className="inline-flex items-center gap-1 rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-40"
            >
              <ChevronLeft className="h-4 w-4" />
              Previous
            </button>
            <button
              type="button"
              onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
              disabled={page >= totalPages}
              className="inline-flex items-center gap-1 rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-40"
            >
              Next
              <ChevronRight className="h-4 w-4" />
            </button>
          </div>
        </div>
      )}

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title="Delete this translation?"
        description="This action cannot be undone."
        confirmLabel="Delete"
        loading={actionLoading}
        onConfirm={handleDeleteOne}
        onCancel={() => setDeleteTarget(null)}
      />

      <ConfirmDialog
        open={confirmClearAll}
        title="Clear all translation history?"
        description="This will permanently delete all your saved translations and favourites."
        confirmLabel="Clear All"
        loading={actionLoading}
        onConfirm={handleClearAll}
        onCancel={() => setConfirmClearAll(false)}
      />
    </DashboardLayout>
  )
}
