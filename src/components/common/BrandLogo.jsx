import { Languages } from 'lucide-react'
import { Link } from 'react-router-dom'

export function BrandLogo({ to = '/', compact = false }) {
  return (
    <Link to={to} className="inline-flex items-center gap-2.5 group focus:outline-none">
      <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#4F46E5] text-white shadow-sm group-hover:bg-[#4338CA] transition-colors">
        <Languages className="h-5 w-5" />
      </div>
      {!compact && (
        <div className="flex flex-col">
          <span className="text-base font-bold tracking-tight text-[#0F172A] leading-none">
            VoiceBridge <span className="text-[#4F46E5]">AI</span>
          </span>
          <span className="text-[11px] font-medium text-slate-500 leading-tight mt-0.5">
            Voice &amp; Translation
          </span>
        </div>
      )}
    </Link>
  )
}
