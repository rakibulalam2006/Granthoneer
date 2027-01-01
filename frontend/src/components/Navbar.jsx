import { BookOpen, Menu, Moon, Sun, X } from 'lucide-react'
import { useEffect, useState } from 'react'
import { Link, NavLink, useLocation } from 'react-router-dom'
import { useLibrary } from '../context/LibraryContext'
import { useTheme } from '../context/ThemeContext'

const links = [
  { to: '/', label: 'হোম' },
  { to: '/books', label: 'বই' },
  { to: '/writers', label: 'লেখক' },
]

function itemClass({ isActive }) {
  return `rounded-lg px-3 py-2 text-sm font-medium ${
    isActive
      ? 'bg-[#245C45] text-white'
      : 'text-[#1c1917] hover:bg-[#245C45]/10 dark:text-[#f4f1ea]'
  }`
}

function DashboardAvatarLink({ user }) {
  const dashboardPath =
    user.role === 'admin'
      ? '/admin'
      : user.role === 'writer'
        ? '/writer/dashboard'
        : '/reader/dashboard'
  const roleLabel =
    user.role === 'admin' ? 'প্রশাসক' : user.role === 'writer' ? 'লেখক' : 'পাঠক'

  return (
    <Link
      to={dashboardPath}
      aria-label={`${user.name} এর ${roleLabel} ড্যাশবোর্ড খুলুন`}
      title={`${user.name} · ${roleLabel} ড্যাশবোর্ড`}
      className="inline-flex h-10 w-10 items-center justify-center overflow-hidden rounded-full border-2 border-[#245C45] bg-[#245C45]/10 text-sm font-semibold text-[#245C45] hover:ring-2 hover:ring-[#245C45]/20 dark:border-[#8dceb4] dark:text-[#8dceb4]"
    >
      {user.profileImage ? (
        <img
          src={user.profileImage}
          alt=""
          className="h-full w-full object-cover"
        />
      ) : (
        <span aria-hidden="true">{user.name?.trim()?.[0] || '?'}</span>
      )}
    </Link>
  )
}

export default function Navbar() {
  const { theme, toggleTheme } = useTheme()
  const { authLoading, user, logout } = useLibrary()
  const [open, setOpen] = useState(false)
  const [logoutError, setLogoutError] = useState('')
  const location = useLocation()

  useEffect(() => {
    setOpen(false)
  }, [location.pathname])

  async function handleLogout() {
    setLogoutError('')
    try {
      await logout()
    } catch (error) {
      setLogoutError(error.message)
    }
  }

  return (
    <header className="sticky top-0 z-30 border-b border-[#e6e1d6] bg-[#FAF9F6]/95 backdrop-blur dark:border-[#2c3531] dark:bg-[#121614]/95">
      <div className="mx-auto flex max-w-[1200px] items-center justify-between gap-3 px-4 py-3">
        <Link to="/" className="flex items-center gap-2">
          <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#245C45] text-white">
            <BookOpen size={18} />
          </span>
          <span>
            <span className="block text-lg font-semibold leading-none">
              গ্রন্থনীড়
            </span>
            <span className="text-xs text-[#5f675f] dark:text-[#c9c2b4]">
              Granthoneer
            </span>
          </span>
        </Link>

        <nav className="hidden items-center gap-1 md:flex">
          {links.map((link) => (
            <NavLink
              key={link.to}
              to={link.to}
              end={link.to === '/'}
              className={itemClass}
            >
              {link.label}
            </NavLink>
          ))}
        </nav>

        <div className="hidden items-center gap-2 md:flex">
          <button
            type="button"
            onClick={toggleTheme}
            aria-label={theme === 'dark' ? 'লাইট মোড' : 'ডার্ক মোড'}
            className="inline-flex h-10 w-10 items-center justify-center rounded-xl border border-[#e6e1d6] dark:border-[#2c3531]"
          >
            {theme === 'dark' ? <Sun size={18} /> : <Moon size={18} />}
          </button>
          {authLoading ? (
            <span className="px-3 py-2 text-sm text-[#5f675f] dark:text-[#c9c2b4]">
              Session যাচাই হচ্ছে…
            </span>
          ) : user ? (
            <>
              <DashboardAvatarLink user={user} />
              <button
                type="button"
                onClick={() => void handleLogout()}
                className="rounded-xl border border-[#245C45] px-3 py-2 text-sm font-medium text-[#245C45] dark:text-[#8dceb4]"
              >
                বের হন
              </button>
            </>
          ) : (
            <>
              <Link
                to="/login"
                className="rounded-xl px-3 py-2 text-sm font-medium hover:bg-[#245C45]/10"
              >
                প্রবেশ
              </Link>
              <Link
                to="/register"
                className="rounded-xl bg-[#245C45] px-3 py-2 text-sm font-medium text-white hover:bg-[#1b4634]"
              >
                নিবন্ধন
              </Link>
            </>
          )}
        </div>

        {!authLoading && user ? (
          <span className="md:hidden">
            <DashboardAvatarLink user={user} />
          </span>
        ) : null}

        <button
          type="button"
          className="inline-flex h-10 w-10 items-center justify-center rounded-xl border border-[#e6e1d6] md:hidden dark:border-[#2c3531]"
          aria-label={open ? 'মেনু বন্ধ করুন' : 'মেনু খুলুন'}
          onClick={() => setOpen((value) => !value)}
        >
          {open ? <X size={18} /> : <Menu size={18} />}
        </button>
      </div>

      {logoutError ? (
        <p
          role="alert"
          className="mx-auto max-w-[1200px] px-4 pb-2 text-right text-xs text-red-700 dark:text-red-300"
        >
          {logoutError}
        </p>
      ) : null}

      {open ? (
        <div className="space-y-2 border-t border-[#e6e1d6] px-4 py-3 md:hidden dark:border-[#2c3531]">
          {links.map((link) => (
            <NavLink
              key={link.to}
              to={link.to}
              end={link.to === '/'}
              className="block rounded-lg px-3 py-2 hover:bg-[#245C45]/10"
            >
              {link.label}
            </NavLink>
          ))}
          <button
            type="button"
            onClick={toggleTheme}
            className="block w-full rounded-lg px-3 py-2 text-left hover:bg-[#245C45]/10"
          >
            {theme === 'dark' ? 'লাইট মোড' : 'ডার্ক মোড'}
          </button>
          {authLoading ? (
            <p className="px-3 py-2 text-sm text-[#5f675f] dark:text-[#c9c2b4]">
              Session যাচাই হচ্ছে…
            </p>
          ) : user ? (
            <div className="flex justify-end rounded-lg px-3 py-2">
              <button
                type="button"
                onClick={() => void handleLogout()}
                className="rounded-xl border border-[#245C45] px-3 py-2 text-sm font-medium text-[#245C45] dark:text-[#8dceb4]"
              >
                বের হন
              </button>
            </div>
          ) : (
            <div className="flex gap-2">
              <Link
                to="/login"
                className="flex-1 rounded-xl border border-[#245C45] px-3 py-2 text-center text-sm"
              >
                প্রবেশ
              </Link>
              <Link
                to="/register"
                className="flex-1 rounded-xl bg-[#245C45] px-3 py-2 text-center text-sm text-white"
              >
                নিবন্ধন
              </Link>
            </div>
          )}
        </div>
      ) : null}
    </header>
  )
}
