import { useState } from 'react'
import { Link } from 'react-router-dom'
import {
  Mic,
  Languages,
  Volume2,
  MessagesSquare,
  ShieldCheck,
  History,
  ArrowRight,
  ChevronDown,
  Sparkles,
} from 'lucide-react'
import { PublicNavbar } from '../../components/layout/PublicNavbar'
import { Footer } from '../../components/layout/Footer'
import { TranslatorWorkspace } from '../../components/translator/TranslatorWorkspace'
import { SUPPORTED_LANGUAGES } from '../../constants/languages'

const FEATURES = [
  {
    icon: Mic,
    title: 'Real-Time Speech Recognition',
    description:
      'Speak naturally into your microphone with live interim transcripts and automatic punctuation.',
  },
  {
    icon: Languages,
    title: '17+ Global & Indian Languages',
    description:
      'Translate seamlessly across English, Tamil, Hindi, Telugu, French, Spanish, Japanese, Arabic, and more.',
  },
  {
    icon: Volume2,
    title: 'Natural Voice Output',
    description:
      'Listen to translated results with adjustable speed, pitch, volume, and language-matched voices.',
  },
  {
    icon: MessagesSquare,
    title: 'Two-Way Conversation Mode',
    description:
      'Hold live bilingual conversations with separate speaker panels and automatic audio echo prevention.',
  },
  {
    icon: History,
    title: 'Cloud History & Favourites',
    description:
      'Search, filter, export, and bookmark your translations securely in your personal Supabase workspace.',
  },
  {
    icon: ShieldCheck,
    title: 'Privacy & Row-Level Security',
    description:
      'Your translation history and preferences are isolated by PostgreSQL Row Level Security policies.',
  },
]

const HOW_IT_WORKS = [
  {
    step: '01',
    title: 'Speak or Type',
    description: 'Grant microphone access and speak in your source language, or type text directly.',
  },
  {
    step: '02',
    title: 'Instant Translation',
    description: 'Your text is validated and translated via our Supabase Edge Function and MyMemory API.',
  },
  {
    step: '03',
    title: 'Listen & Save',
    description: 'Play the translated speech aloud, copy or download it, and manage it in your history.',
  },
]

const FAQS = [
  {
    q: 'Do I need a paid API key or subscription to use VoiceBridge AI?',
    a: 'No. VoiceBridge AI operates entirely on free-tier services: browser Web Speech API, Speech Synthesis API, MyMemory free translation API, and Supabase.',
  },
  {
    q: 'Can I try translation without creating an account?',
    a: 'Yes! Guests can test live speech-to-text, translation, and text-to-speech directly on the landing page or Translator page with a daily preview limit.',
  },
  {
    q: 'Is my microphone audio stored on the server?',
    a: 'No. Raw microphone audio is never recorded or stored by VoiceBridge AI. Speech recognition runs through your browser, and only text is sent for translation.',
  },
  {
    q: 'Why is voice output unavailable for some languages on my device?',
    a: 'Text-to-speech relies on voices installed in your operating system and browser. If a compatible voice is missing, VoiceBridge AI notifies you clearly while still providing written translation.',
  },
]

export default function LandingPage() {
  const [openFaq, setOpenFaq] = useState(0)

  return (
    <div className="min-h-screen flex flex-col bg-[#F8FAFC]">
      <PublicNavbar />

      <main className="flex-1">
        {/* Hero Section */}
        <section className="relative border-b border-slate-200/80 bg-white">
          <div className="mx-auto max-w-7xl px-4 py-14 sm:px-6 sm:py-20 lg:px-8">
            <div className="mx-auto max-w-3xl text-center">
              <div className="inline-flex items-center gap-2 rounded-full border border-indigo-200 bg-indigo-50 px-3.5 py-1 text-xs font-semibold text-[#4F46E5] mb-5">
                <Sparkles className="h-3.5 w-3.5" />
                Free-Tier Voice Recognition &amp; Real-Time Translation
              </div>
              <h1 className="text-3xl sm:text-5xl font-bold tracking-tight text-[#0F172A] leading-tight">
                Speak Freely. Translate Instantly.{' '}
                <span className="text-[#4F46E5]">Listen Everywhere.</span>
              </h1>
              <p className="mt-4 text-base sm:text-lg text-slate-600 leading-relaxed">
                VoiceBridge AI turns your microphone into a real-time multilingual bridge.
                Recognize speech, translate across 17+ languages, and hear natural voice output
                directly in your browser.
              </p>
              <div className="mt-8 flex flex-wrap items-center justify-center gap-3">
                <Link
                  to="/translate"
                  className="inline-flex items-center gap-2 rounded-xl bg-[#4F46E5] px-6 py-3 text-sm font-semibold text-white shadow-sm hover:bg-indigo-700 transition-colors"
                >
                  Start Translating
                  <ArrowRight className="h-4 w-4" />
                </Link>
                <Link
                  to="/register"
                  className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-6 py-3 text-sm font-semibold text-[#0F172A] hover:bg-slate-50 transition-colors"
                >
                  Create Free Account
                </Link>
              </div>
            </div>

            {/* Interactive Translation Preview */}
            <div className="mt-12 rounded-3xl border border-slate-200 bg-[#F8FAFC] p-4 sm:p-6 shadow-sm">
              <div className="mb-4 flex items-center justify-between">
                <h2 className="text-sm font-semibold text-[#0F172A]">
                  Interactive Translation Preview
                </h2>
                <Link
                  to="/translate"
                  className="text-xs font-medium text-[#4F46E5] hover:underline"
                >
                  Open full translator &rarr;
                </Link>
              </div>
              <TranslatorWorkspace compact />
            </div>
          </div>
        </section>

        {/* How It Works */}
        <section className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8">
          <div className="text-center max-w-2xl mx-auto">
            <h2 className="text-2xl sm:text-3xl font-bold text-[#0F172A]">How It Works</h2>
            <p className="mt-2 text-sm sm:text-base text-slate-600">
              Three simple steps from spoken words to translated audio.
            </p>
          </div>
          <div className="mt-10 grid grid-cols-1 md:grid-cols-3 gap-6">
            {HOW_IT_WORKS.map((item) => (
              <div
                key={item.step}
                className="rounded-2xl border border-slate-200 bg-white p-6 shadow-2xs"
              >
                <span className="inline-flex h-9 w-9 items-center justify-center rounded-xl bg-indigo-50 text-sm font-bold text-[#4F46E5]">
                  {item.step}
                </span>
                <h3 className="mt-4 text-lg font-semibold text-[#0F172A]">{item.title}</h3>
                <p className="mt-2 text-sm text-slate-600 leading-relaxed">{item.description}</p>
              </div>
            ))}
          </div>
        </section>

        {/* Features */}
        <section className="border-y border-slate-200 bg-white">
          <div className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8">
            <div className="text-center max-w-2xl mx-auto">
              <h2 className="text-2xl sm:text-3xl font-bold text-[#0F172A]">
                Built for Real-World Communication
              </h2>
              <p className="mt-2 text-sm sm:text-base text-slate-600">
                Everything you need for voice recognition, translation, analytics, and history.
              </p>
            </div>
            <div className="mt-10 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
              {FEATURES.map((feat) => {
                const Icon = feat.icon
                return (
                  <div
                    key={feat.title}
                    className="rounded-2xl border border-slate-200 bg-[#F8FAFC] p-6"
                  >
                    <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-indigo-50 text-[#4F46E5]">
                      <Icon className="h-5 w-5" />
                    </div>
                    <h3 className="mt-4 text-base font-semibold text-[#0F172A]">{feat.title}</h3>
                    <p className="mt-1.5 text-sm text-slate-600 leading-relaxed">
                      {feat.description}
                    </p>
                  </div>
                )
              })}
            </div>
          </div>
        </section>

        {/* Supported Languages */}
        <section className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8">
          <div className="text-center max-w-2xl mx-auto">
            <h2 className="text-2xl sm:text-3xl font-bold text-[#0F172A]">
              Supported Languages
            </h2>
            <p className="mt-2 text-sm sm:text-base text-slate-600">
              Translate between any pair of our 17 supported languages.
            </p>
          </div>
          <div className="mt-8 flex flex-wrap justify-center gap-2.5">
            {SUPPORTED_LANGUAGES.map((lang) => (
              <span
                key={lang.code}
                className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-sm font-medium text-[#0F172A] shadow-2xs"
              >
                <span>{lang.name}</span>
                <span className="text-xs text-slate-400">{lang.nativeName}</span>
              </span>
            ))}
          </div>
        </section>

        {/* FAQ */}
        <section className="border-t border-slate-200 bg-white">
          <div className="mx-auto max-w-3xl px-4 py-16 sm:px-6 lg:px-8">
            <h2 className="text-center text-2xl sm:text-3xl font-bold text-[#0F172A]">
              Frequently Asked Questions
            </h2>
            <div className="mt-8 space-y-3">
              {FAQS.map((item, idx) => {
                const isOpen = openFaq === idx
                return (
                  <div
                    key={item.q}
                    className="rounded-2xl border border-slate-200 bg-[#F8FAFC] overflow-hidden"
                  >
                    <button
                      type="button"
                      onClick={() => setOpenFaq(isOpen ? -1 : idx)}
                      className="flex w-full items-center justify-between gap-4 px-5 py-4 text-left text-sm font-semibold text-[#0F172A]"
                      aria-expanded={isOpen}
                    >
                      <span>{item.q}</span>
                      <ChevronDown
                        className={`h-4 w-4 shrink-0 text-slate-500 transition-transform ${
                          isOpen ? 'rotate-180' : ''
                        }`}
                      />
                    </button>
                    {isOpen && (
                      <div className="px-5 pb-4 text-sm text-slate-600 leading-relaxed">
                        {item.a}
                      </div>
                    )}
                  </div>
                )
              })}
            </div>
          </div>
        </section>
      </main>

      <Footer />
    </div>
  )
}
