import { Link } from 'react-router-dom'
import { BrandLogo } from '../common/BrandLogo'

export function Footer() {
  return (
    <footer className="border-t border-slate-200 bg-white">
      <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 gap-8 md:grid-cols-4">
          <div className="md:col-span-2 space-y-3">
            <BrandLogo />
            <p className="max-w-md text-sm text-slate-600 leading-relaxed">
              VoiceBridge AI combines browser speech recognition, real-time language translation,
              and natural text-to-speech output so you can communicate across 17+ languages.
            </p>
            <p className="text-xs text-slate-500">
              Note: Browser speech recognition and translation services may process your spoken or
              written text remotely. Raw microphone audio is never stored by VoiceBridge AI.
            </p>
          </div>

          <div>
            <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-500">
              Product
            </h3>
            <ul className="mt-3 space-y-2 text-sm">
              <li>
                <Link to="/translate" className="text-slate-600 hover:text-[#4F46E5]">
                  Live Translator
                </Link>
              </li>
              <li>
                <Link to="/conversation" className="text-slate-600 hover:text-[#4F46E5]">
                  Conversation Mode
                </Link>
              </li>
              <li>
                <Link to="/dashboard" className="text-slate-600 hover:text-[#4F46E5]">
                  Analytics Dashboard
                </Link>
              </li>
            </ul>
          </div>

          <div>
            <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-500">
              Resources
            </h3>
            <ul className="mt-3 space-y-2 text-sm">
              <li>
                <Link to="/about" className="text-slate-600 hover:text-[#4F46E5]">
                  About System
                </Link>
              </li>
              <li>
                <Link to="/privacy" className="text-slate-600 hover:text-[#4F46E5]">
                  Privacy &amp; Security
                </Link>
              </li>
              <li>
                <Link to="/register" className="text-slate-600 hover:text-[#4F46E5]">
                  Create Account
                </Link>
              </li>
            </ul>
          </div>
        </div>

        <div className="mt-8 border-t border-slate-100 pt-6 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-slate-500">
          <p>&copy; {new Date().getFullYear()} VoiceBridge AI. Built with React, Vite &amp; Supabase.</p>
          <p>Free-tier Web Speech API &amp; MyMemory Translation Integration</p>
        </div>
      </div>
    </footer>
  )
}
