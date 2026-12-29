import { useCallback, useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import {
  Search,
  Star,
  Copy,
  Volume2,
  RotateCcw,
  Download,
} from 'lucide-react'
import { DashboardLayout } from '../../components/layout/DashboardLayout'
import { EmptyState } from '../../components/common/EmptyState'
import { LoadingSkeleton } from '../../components/common/LoadingSkeleton'
import { useAuth } from '../../hooks/useAuth'
import { useToast } from '../../context/ToastContext'
import { useSpeechSynthesis } from '../../hooks/useSpeechSynthesis'
import {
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

export default function FavouritesPage() {
  const { user, preferences } = useAuth()
  const toast = useToast()
  const navigate = useNavigate()
  const { speak } = useSpeechSynthesis()

  const [items, setItems] = useState([])
  const [loading, setLoading] = useState(true)
  const [searchInput, setSearchInput] = useState('')
  const [debouncedSearch, setDebouncedSearch] = useState('')
  const [targetLanguage, setTargetLanguage] = useState('')

  useEffect(() => {
    const timer = setTimeout(() => setDebouncedSearch(searchInput), 350)
    return () => clearTimeout(timer)
  }, [searchInput])

  const loadFavourites = useCallback(async () => {
    if (!user) return
    setLoading(true)
    try {
      const res = await fetchTranslations({
        userId: user.id,
        page: 1,
        pageSize: 50,
        search: debouncedSearch,
        targetLanguage,
        favouritesOnly: true,
      })
      setItems(res.items)
    } catch (err) {
      toast.error(getFriendlyErrorMessage(err, 'Failed to load favourites.'))
    } finally {
      setLoading(false)
    }
  }, [user, debouncedSearch, targetLanguage, toast])

  useEffect(() => {
    loadFavourites()
  }, [loadFavourites])

  const handleRemoveFavourite = async (item) => {
    try {
      await toggleFavouriteTranslation(item.id, false)
      setItems((prev) => prev.filter((r) => r.id !== item.id))
      toast.success('Removed from favourites.')
    } catch (err) {
      toast.error(getFriendlyErrorMessage(err, 'Could not remove favourite.'))
    }
  }

  const handleExportFavourites = async () => {
    if (!user) return
    try {
      const favs = await fetchAllTranslationsForExport(user.id, true)
      if (!favs.length) {
        toast.info('No favourite translations to download.')
        return
      }
      const text = favs
        .map(
          (r) =>
            `${getLanguageName(r.source_language)} -> ${getLanguageName(
              r.target_language
            )}\nOriginal: ${r.original_text}\nTranslated: ${r.translated_text}\n`
        )
        .join('\n---\n\n')
      downloadTextFile(`voicebridge-favourites-${new Date().toISOString().slice(0, 10)}.txt`, text)
      toast.success('Favourites downloaded.')
    } catch (err) {
      toast.error(getFriendlyErrorMessage(err, 'Failed to download favourites.'))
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
      title="Favourite Translations"
      subtitle="Quick access to your bookmarked phrases and translations"
      actions={
        <button
          type="button"
          onClick={handleExportFavourites}
          className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50"
        >
          <Download className="h-3.5 w-3.5" />
          Download
        </button>
      }
    >
      <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-2xs mb-6 grid grid-cols-1 sm:grid-cols-2 gap-3">
        <div className="relative">
          <Search className="absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
          <input
            type="text"
            value={searchInput}
            onChange={(e) => setSearchInput(e.target.value)}
            placeholder="Search favourites..."
            className="w-full rounded-xl border border-slate-200 pl-9 pr-3 py-2 text-sm focus:border-[#4F46E5] focus:outline-none"
          />
        </div>
        <select
          value={targetLanguage}
          onChange={(e) => setTargetLanguage(e.target.value)}
          className="rounded-xl border border-slate-200 px-3 py-2 text-sm text-slate-700 focus:border-[#4F46E5] focus:outline-none"
          aria-label="Filter favourites by language"
        >
          <option value="">All target languages</option>
          {SUPPORTED_LANGUAGES.map((l) => (
            <option key={l.code} value={l.code}>
              {l.name}
            </option>
          ))}
        </select>
      </div>

      {loading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {Array.from({ length: 4 }).map((_, i) => (
            <div key={i} className="rounded-2xl border border-slate-200 bg-white p-5">
              <LoadingSkeleton lines={3} />
            </div>
          ))}
        </div>
      ) : items.length === 0 ? (
        <EmptyState
          icon={Star}
          title="No favourite translations yet"
          description="Star any translation in the Translator or History page to save it here."
        />
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {items.map((item) => (
            <div
              key={item.id}
              className="rounded-2xl border border-slate-200 bg-white p-5 shadow-2xs flex flex-col justify-between"
            >
              <div>
                <div className="flex items-center justify-between text-xs text-slate-500 mb-2">
                  <span className="font-semibold text-[#4F46E5]">
                    {getLanguageName(item.source_language)} &rarr;{' '}
                    {getLanguageName(item.target_language)}
                  </span>
                  <span>{formatDateTime(item.created_at)}</span>
                </div>
                <p className="text-sm text-slate-600">{item.original_text}</p>
                <p className="mt-2 text-base font-semibold text-[#0F172A]">
                  {item.translated_text}
                </p>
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
                    await copyToClipboard(item.translated_text)
                    toast.success('Copied to clipboard.')
                  }}
                  className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-2.5 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50"
                >
                  <Copy className="h-3.5 w-3.5" />
                  Copy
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
                  onClick={() => handleRemoveFavourite(item)}
                  className="inline-flex items-center gap-1 rounded-lg border border-amber-200 bg-amber-50 px-2.5 py-1.5 text-xs font-medium text-amber-700 hover:bg-amber-100"
                >
                  <Star className="h-3.5 w-3.5" fill="currentColor" />
                  Remove
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </DashboardLayout>
  )
}
