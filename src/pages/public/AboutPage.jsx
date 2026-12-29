import { PublicNavbar } from '../../components/layout/PublicNavbar'
import { Footer } from '../../components/layout/Footer'
import { Cpu, Globe, Shield, Mic } from 'lucide-react'

export default function AboutPage() {
  return (
    <div className="min-h-screen flex flex-col bg-[#F8FAFC]">
      <PublicNavbar />
      <main className="flex-1 mx-auto w-full max-w-4xl px-4 py-12 sm:px-6 lg:px-8 space-y-8">
        <div>
          <h1 className="text-3xl font-bold text-[#0F172A]">About VoiceBridge AI</h1>
          <p className="mt-3 text-base text-slate-600 leading-relaxed">
            VoiceBridge AI is a modern, serverless web application built with React, Tailwind CSS,
            Supabase, and Web Speech APIs to make cross-language communication accessible without
            paid AI subscriptions.
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
          <div className="rounded-2xl border border-slate-200 bg-white p-6">
            <Mic className="h-6 w-6 text-[#4F46E5]" />
            <h2 className="mt-3 text-base font-semibold text-[#0F172A]">Browser Speech APIs</h2>
            <p className="mt-1.5 text-sm text-slate-600">
              Uses the Web Speech Recognition API for live speech-to-text and the Speech Synthesis
              API for adjustable text-to-speech playback.
            </p>
          </div>

          <div className="rounded-2xl border border-slate-200 bg-white p-6">
            <Globe className="h-6 w-6 text-[#4F46E5]" />
            <h2 className="mt-3 text-base font-semibold text-[#0F172A]">MyMemory Translation</h2>
            <p className="mt-1.5 text-sm text-slate-600">
              All translations are routed through a Supabase Edge Function to the MyMemory
              Translation API with server-side quota enforcement.
            </p>
          </div>

          <div className="rounded-2xl border border-slate-200 bg-white p-6">
            <Cpu className="h-6 w-6 text-[#4F46E5]" />
            <h2 className="mt-3 text-base font-semibold text-[#0F172A]">Serverless Architecture</h2>
            <p className="mt-1.5 text-sm text-slate-600">
              Powered by Supabase PostgreSQL, Auth, Edge Functions, and React 19 + Vite deployed
              on Vercel.
            </p>
          </div>

          <div className="rounded-2xl border border-slate-200 bg-white p-6">
            <Shield className="h-6 w-6 text-[#4F46E5]" />
            <h2 className="mt-3 text-base font-semibold text-[#0F172A]">Row Level Security</h2>
            <p className="mt-1.5 text-sm text-slate-600">
              Every user&apos;s profile, translation history, preferences, and conversations are
              strictly protected by PostgreSQL RLS policies.
            </p>
          </div>
        </div>
      </main>
      <Footer />
    </div>
  )
}
