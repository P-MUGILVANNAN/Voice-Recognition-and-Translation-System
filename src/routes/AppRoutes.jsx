import { Suspense, lazy } from 'react'
import { Route, Routes } from 'react-router-dom'
import { ProtectedRoute } from '../components/auth/ProtectedRoute'
import { PageLoader } from '../components/common/LoadingSkeleton'

const LandingPage = lazy(() => import('../pages/public/LandingPage'))
const TranslatorPage = lazy(() => import('../pages/public/TranslatorPage'))
const AboutPage = lazy(() => import('../pages/public/AboutPage'))
const PrivacyPage = lazy(() => import('../pages/public/PrivacyPage'))
const NotFoundPage = lazy(() => import('../pages/public/NotFoundPage'))

const LoginPage = lazy(() => import('../pages/auth/LoginPage'))
const RegisterPage = lazy(() => import('../pages/auth/RegisterPage'))
const ForgotPasswordPage = lazy(() => import('../pages/auth/ForgotPasswordPage'))
const ResetPasswordPage = lazy(() => import('../pages/auth/ResetPasswordPage'))

const DashboardPage = lazy(() => import('../pages/dashboard/DashboardPage'))
const ConversationPage = lazy(() => import('../pages/dashboard/ConversationPage'))
const HistoryPage = lazy(() => import('../pages/dashboard/HistoryPage'))
const FavouritesPage = lazy(() => import('../pages/dashboard/FavouritesPage'))
const ProfilePage = lazy(() => import('../pages/dashboard/ProfilePage'))
const SettingsPage = lazy(() => import('../pages/dashboard/SettingsPage'))

export function AppRoutes() {
  return (
    <Suspense fallback={<PageLoader />}>
      <Routes>
        {/* Public Routes */}
        <Route path="/" element={<LandingPage />} />
        <Route path="/translate" element={<TranslatorPage />} />
        <Route path="/about" element={<AboutPage />} />
        <Route path="/privacy" element={<PrivacyPage />} />
        <Route path="/login" element={<LoginPage />} />
        <Route path="/register" element={<RegisterPage />} />
        <Route path="/forgot-password" element={<ForgotPasswordPage />} />
        <Route path="/reset-password" element={<ResetPasswordPage />} />

        {/* Protected Routes */}
        <Route
          path="/dashboard"
          element={
            <ProtectedRoute>
              <DashboardPage />
            </ProtectedRoute>
          }
        />
        <Route
          path="/conversation"
          element={
            <ProtectedRoute>
              <ConversationPage />
            </ProtectedRoute>
          }
        />
        <Route
          path="/history"
          element={
            <ProtectedRoute>
              <HistoryPage />
            </ProtectedRoute>
          }
        />
        <Route
          path="/favourites"
          element={
            <ProtectedRoute>
              <FavouritesPage />
            </ProtectedRoute>
          }
        />
        <Route
          path="/profile"
          element={
            <ProtectedRoute>
              <ProfilePage />
            </ProtectedRoute>
          }
        />
        <Route
          path="/settings"
          element={
            <ProtectedRoute>
              <SettingsPage />
            </ProtectedRoute>
          }
        />

        {/* 404 */}
        <Route path="*" element={<NotFoundPage />} />
      </Routes>
    </Suspense>
  )
}
