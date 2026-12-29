import { PublicNavbar } from '../../components/layout/PublicNavbar'
import { Footer } from '../../components/layout/Footer'

export default function PrivacyPage() {
  return (
    <div className="min-h-screen flex flex-col bg-[#F8FAFC]">
      <PublicNavbar />
      <main className="flex-1 mx-auto w-full max-w-4xl px-4 py-12 sm:px-6 lg:px-8 space-y-6">
        <h1 className="text-3xl font-bold text-[#0F172A]">Privacy &amp; Data Handling</h1>

        <div className="rounded-2xl border border-slate-200 bg-white p-6 space-y-4 text-sm text-slate-600 leading-relaxed">
          <section>
            <h2 className="text-base font-semibold text-[#0F172A]">1. Microphone &amp; Audio Data</h2>
            <p className="mt-1">
              VoiceBridge AI does not record, store, or upload raw microphone audio files. Speech
              recognition is handled by your browser&apos;s Web Speech API, which may stream audio to
              your browser vendor&apos;s speech recognition service according to their privacy policy.
            </p>
          </section>

          <section>
            <h2 className="text-base font-semibold text-[#0F172A]">2. Translation Processing</h2>
            <p className="mt-1">
              Text submitted for translation is sent through our Supabase Edge Function to the
              MyMemory Translation API. Please avoid submitting sensitive personal, financial, or
              confidential information.
            </p>
          </section>

          <section>
            <h2 className="text-base font-semibold text-[#0F172A]">3. Stored User Data</h2>
            <p className="mt-1">
              For registered users, your profile, preferences, saved translations, and conversation
              transcripts are stored in Supabase PostgreSQL and protected by Row Level Security
              (RLS) so only you can access or delete your records.
            </p>
          </section>

          <section>
            <h2 className="text-base font-semibold text-[#0F172A]">4. Local Storage</h2>
            <p className="mt-1">
              Browser Local Storage is used solely for non-sensitive guest preferences (such as
              selected languages and speech rate) and never stores passwords or private tokens.
            </p>
          </section>
        </div>
      </main>
      <Footer />
    </div>
  )
}
