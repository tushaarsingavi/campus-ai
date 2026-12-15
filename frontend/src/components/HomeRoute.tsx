import { Navigate, useLocation } from 'react-router-dom'
import { useSession, ROLE_HOME } from '../utils/identity'
import HomePage from '../pages/HomePage'

/**
 * Single canonical /home route with role-aware behavior:
 * - Students: render the Student HomePage
 * - Admins: redirect to /admin
 * - Unauthenticated: handled by RequireAuth wrapper (redirects to login)
 */
export function HomeRoute() {
  const location = useLocation()
  const session = useSession()

  // Wait for session to be available (loading state handled by RequireAuth wrapper)
  if (!session) return null

  const target = ROLE_HOME[session.role]

  // Admin at /home → redirect to /admin
  if (session.role === 'admin' && location.pathname !== target) {
    return <Navigate to={target} replace state={{ from: location.pathname }} />
  }

  // Student at /home → render HomePage (target === '/home', so no redirect needed)
  // Any other role: redirect to their home
  if (session.role !== 'student') {
    return <Navigate to={target} replace state={{ from: location.pathname }} />
  }

  // Student: render the actual HomePage component
  return <HomePage />
}