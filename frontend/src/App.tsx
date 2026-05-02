import { useEffect } from 'react'
import { Routes, Route, Navigate, useNavigate, useLocation } from 'react-router-dom'
import { useUserStore } from './store/userStore'
import OnboardingPage from './pages/OnboardingPage'
import MaterialsPage from './pages/MaterialsPage'
import StudyPage from './pages/StudyPage'
import QuizPage from './pages/QuizPage'
import ProgressPage from './pages/ProgressPage'
import SchedulePage from './pages/SchedulePage'
import GroupPage from './pages/GroupPage'

/** Redirect to /onboarding if no active user is set */
function RequireUser({ children }: { children: React.ReactNode }) {
  const { activeUser } = useUserStore()
  const navigate = useNavigate()
  const location = useLocation()

  useEffect(() => {
    if (!activeUser) {
      navigate('/onboarding', { replace: true, state: { from: location.pathname } })
    }
  }, [activeUser]) // eslint-disable-line react-hooks/exhaustive-deps

  if (!activeUser) return null
  return <>{children}</>
}

export default function App() {
  return (
    <Routes>
      {/* Public — onboarding wizard */}
      <Route path="/onboarding" element={<OnboardingPage />} />

      {/* Protected — require active user */}
      <Route path="/" element={<RequireUser><Navigate to="/materials" replace /></RequireUser>} />
      <Route path="/materials" element={<RequireUser><MaterialsPage /></RequireUser>} />
      <Route path="/study"     element={<RequireUser><StudyPage /></RequireUser>} />
      <Route path="/quiz"      element={<RequireUser><QuizPage /></RequireUser>} />
      <Route path="/progress"  element={<RequireUser><ProgressPage /></RequireUser>} />
      <Route path="/schedule"  element={<RequireUser><SchedulePage /></RequireUser>} />
      <Route path="/group"     element={<RequireUser><GroupPage /></RequireUser>} />

      {/* Catch-all */}
      <Route path="*" element={<Navigate to="/materials" replace />} />
    </Routes>
  )
}
