import { useEffect, useMemo, useRef, useState } from 'react'
import { ChevronDown, Search, Check, Clock } from 'lucide-react'
import { SUPPORTED_LANGUAGES, getLanguageByCode } from '../../constants/languages'

export function LanguageSelector({
  label,
  value,
  onChange,
  recentLanguages = [],
  disabled = false,
  id,
}) {
  const [open, setOpen] = useState(false)
  const [query, setQuery] = useState('')
  const containerRef = useRef(null)
  const searchInputRef = useRef(null)

  const selected = getLanguageByCode(value)

  useEffect(() => {
    const handleClickOutside = (e) => {
      if (containerRef.current && !containerRef.current.contains(e.target)) {
        setOpen(false)
      }
    }
    document.addEventListener('mousedown', handleClickOutside)
    return () => document.removeEventListener('mousedown', handleClickOutside)
  }, [])

  useEffect(() => {
    if (open) {
      setQuery('')
      setTimeout(() => searchInputRef.current?.focus(), 20)
    }
  }, [open])

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase()
    if (!q) return SUPPORTED_LANGUAGES
    return SUPPORTED_LANGUAGES.filter(
      (lang) =>
        lang.name.toLowerCase().includes(q) ||
        lang.nativeName.toLowerCase().includes(q) ||
        lang.code.toLowerCase().includes(q)
    )
  }, [query])

  const recentItems = useMemo(() => {
    if (query.trim()) return []
    return recentLanguages
      .map((code) => SUPPORTED_LANGUAGES.find((l) => l.code === code))
      .filter(Boolean)
  }, [recentLanguages, query])

  const handleSelect = (code) => {
    onChange(code)
    setOpen(false)
  }

  return (
    <div ref={containerRef} className="relative w-full">
      {label && (
        <label htmlFor={id} className="block text-xs font-medium text-slate-500 mb-1">
          {label}
        </label>
      )}
      <button
        id={id}
        type="button"
        disabled={disabled}
        onClick={() => setOpen((prev) => !prev)}
        className="flex w-full items-center justify-between gap-2 rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-left text-sm font-medium text-[#0F172A] shadow-2xs hover:border-slate-300 focus:border-[#4F46E5] focus:outline-none focus:ring-2 focus:ring-indigo-500/20 disabled:opacity-60"
        aria-haspopup="listbox"
        aria-expanded={open}
      >
        <span className="truncate">
          {selected.name}{' '}
          <span className="text-slate-400 font-normal">({selected.nativeName})</span>
        </span>
        <ChevronDown className={`h-4 w-4 shrink-0 text-slate-400 transition-transform ${open ? 'rotate-180' : ''}`} />
      </button>

      {open && (
        <div className="absolute left-0 right-0 z-40 mt-1.5 rounded-xl border border-slate-200 bg-white shadow-xl overflow-hidden">
          <div className="flex items-center gap-2 border-b border-slate-100 px-3 py-2">
            <Search className="h-4 w-4 text-slate-400 shrink-0" />
            <input
              ref={searchInputRef}
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search language..."
              className="w-full text-sm text-[#0F172A] placeholder:text-slate-400 focus:outline-none"
            />
          </div>

          <div className="max-h-64 overflow-y-auto p-1.5" role="listbox">
            {recentItems.length > 0 && (
              <div className="mb-1.5">
                <div className="flex items-center gap-1.5 px-2.5 py-1 text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                  <Clock className="h-3 w-3" />
                  Recently Used
                </div>
                {recentItems.map((lang) => (
                  <button
                    key={`recent-${lang.code}`}
                    type="button"
                    onClick={() => handleSelect(lang.code)}
                    className={`flex w-full items-center justify-between rounded-lg px-2.5 py-2 text-left text-sm transition-colors ${
                      lang.code === value
                        ? 'bg-indigo-50 text-[#4F46E5] font-medium'
                        : 'text-slate-700 hover:bg-slate-50'
                    }`}
                  >
                    <span>
                      {lang.name}{' '}
                      <span className="text-xs text-slate-400">{lang.nativeName}</span>
                    </span>
                    {lang.code === value && <Check className="h-4 w-4 text-[#4F46E5]" />}
                  </button>
                ))}
                <div className="my-1.5 border-t border-slate-100" />
              </div>
            )}

            {filtered.length === 0 ? (
              <p className="px-3 py-4 text-center text-sm text-slate-500">
                No matching languages found.
              </p>
            ) : (
              filtered.map((lang) => (
                <button
                  key={lang.code}
                  type="button"
                  role="option"
                  aria-selected={lang.code === value}
                  onClick={() => handleSelect(lang.code)}
                  className={`flex w-full items-center justify-between rounded-lg px-2.5 py-2 text-left text-sm transition-colors ${
                    lang.code === value
                      ? 'bg-indigo-50 text-[#4F46E5] font-medium'
                      : 'text-slate-700 hover:bg-slate-50'
                  }`}
                >
                  <span>
                    {lang.name}{' '}
                    <span className="text-xs text-slate-400">{lang.nativeName}</span>
                  </span>
                  {lang.code === value && <Check className="h-4 w-4 text-[#4F46E5]" />}
                </button>
              ))
            )}
          </div>
        </div>
      )}
    </div>
  )
}
