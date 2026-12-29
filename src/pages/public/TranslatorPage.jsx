import { useLocation } from 'react-router-dom'
import { useAuth } from '../../hooks/useAuth'
import { PublicNavbar } from '../../components/layout/PublicNavbar'
import { Footer } from '../../components/layout/Footer'
import { DashboardLayout } from '../../components/layout/DashboardLayout'
import { TranslatorWorkspace } from '../../components/translator/TranslatorWorkspace'

export default function TranslatorPage() {
  const { isAuthenticated } = useAuth()
  const location = useLocation()
  const reuse = location.state?.reuse

  const workspace = (
    <TranslatorWorkspace
      key={reuse ? `${reuse.source_language}-${reuse.target_language}-${reuse.original_text}` : 'default'}
      initialSourceText={reuse?.original_text || ''}
      initialSourceLang={reuse?.source_language}
      initialTargetLang={reuse?.target_language}
    />
  )

  if (isAuthenticated) {
    return (
      <DashboardLayout
        title="Voice & Text Translator"
        subtitle="Speak or type to translate across 17+ languages"
      >
        {workspace}
      </DashboardLayout>
    )
  }

  return (
    <div className="min-h-screen flex flex-col bg-[#F8FAFC]">
      <PublicNavbar />
      <main className="flex-1 mx-auto w-full max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
        <div className="mb-6">
          <h1 className="text-2xl font-bold text-[#0F172A]">Voice &amp; Text Translator</h1>
          <p className="mt-1 text-sm text-slate-600">
            Speak into your microphone or type text below. Sign in to save history and favourites.
          </p>
        </div>
        {workspace}
      </main>
      <Footer />
    </div>
  )
}
