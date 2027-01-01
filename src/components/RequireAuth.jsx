import { Navigate, Outlet, useLocation } from 'react-router-dom'
import { useLibrary } from '../context/LibraryContext'

export default function RequireAuth() {
  const { authLoading, user } = useLibrary()
  const location = useLocation()

  if (authLoading) {
    return (
      <p className="mx-auto max-w-[1200px] px-4 py-16 text-center">
        Login session যাচাই হচ্ছে…
      </p>
    )
  }
  if (!user) {
    return (
      <Navigate
        to="/login"
        replace
        state={{ from: location, showLoginToast: true }}
      />
    )
  }
  return <Outlet />
}
