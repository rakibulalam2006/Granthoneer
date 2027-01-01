import {
  BookOpen,
  BookText,
  ChartNoAxesCombined,
  ClipboardList,
  LayoutDashboard,
  LogOut,
  Menu,
  Moon,
  Settings,
  ShieldCheck,
  Sun,
  Tags,
  Users,
  X,
} from 'lucide-react'
import { useState } from 'react'
import { Link, Navigate, NavLink, Outlet } from 'react-router-dom'
import { useLibrary } from '../../context/LibraryContext'
import { useTheme } from '../../context/ThemeContext'
import { AdminNotice } from './AdminUI'

const navigation = [
  { to: '/admin', label: 'Overview', icon: LayoutDashboard, end: true },
  { to: '/admin/users', label: 'Users', icon: Users },
  { to: '/admin/books', label: 'Books', icon: BookText },
  {
    to: '/admin/reviews-reports',
    label: 'Reviews & reports',
    icon: ClipboardList,
  },
  { to: '/admin/categories', label: 'Categories', icon: Tags },
  { to: '/admin/settings', label: 'Settings', icon: Settings },
]

function NavigationLinks({ close }) {
  return (
    <nav className="space-y-1">
      {navigation.map(({ to, label, icon: Icon, end }) => (
        <NavLink
          key={to}
          to={to}
          end={end}
          onClick={close}
          className={({ isActive }) =>
            `flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition ${
              isActive
                ? 'bg-[#245C45] text-white shadow-sm'
                : 'text-[#45534a] hover:bg-[#245C45]/10 dark:text-[#d4ddd6] dark:hover:bg-[#245C45]/20'
            }`
          }
        >
          <Icon size={18} />
          {label}
        </NavLink>
      ))}
    </nav>
  )
}

export default function AdminLayout() {
  const { authLoading, user, logout } = useLibrary()
  const { theme, toggleTheme } = useTheme()
  const [menuOpen, setMenuOpen] = useState(false)
  const [logoutError, setLogoutError] = useState('')
  if (authLoading) {
    return (
      <main className="min-h-screen px-4 py-20 text-center">
        Admin session যাচাই হচ্ছে…
      </main>
    )
  }
  if (!user) return <Navigate to="/login" replace />
  if (user.role !== 'admin') return <Navigate to="/" replace />

  async function handleLogout() {
    setLogoutError('')
    try {
      await logout()
    } catch (error) {
      setLogoutError(error.message || 'Logout করা যায়নি।')
    }
  }

  const sidebar = (
    <>
      <Link to="/" className="mb-7 flex items-center gap-3 px-2">
        <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#245C45] text-white">
          <BookOpen size={20} />
        </span>
        <span>
          <span className="block font-semibold">গ্রন্থনীড়</span>
          <span className="text-xs text-[#5f675f] dark:text-[#c9c2b4]">
            Admin workspace
          </span>
        </span>
      </Link>
      <NavigationLinks close={() => setMenuOpen(false)} />
      <div className="mt-8 rounded-2xl bg-[#245C45]/[0.07] p-4 dark:bg-[#245C45]/20">
        <div className="flex items-center gap-2 text-sm font-semibold">
          <ShieldCheck
            size={17}
            className="text-[#245C45] dark:text-[#8dceb4]"
          />
          নিরাপদ Admin access
        </div>
        <p className="mt-2 text-xs leading-5 text-[#5f675f] dark:text-[#c9c2b4]">
          Management API-তে প্রতিটি অনুরোধ server-side যাচাই হয়।
        </p>
      </div>
    </>
  )

  return (
    <div className="min-h-screen bg-[#f7f8f6] text-[#1c1917] dark:bg-[#121614] dark:text-[#f4f1ea]">
      <div className="grid min-h-screen lg:grid-cols-[250px_minmax(0,1fr)]">
        <aside className="sticky top-0 hidden h-screen border-r border-[#e6e1d6] bg-white p-5 dark:border-[#2c3531] dark:bg-[#171d19] lg:block">
          {sidebar}
        </aside>
        <div className="min-w-0">
          <header className="sticky top-0 z-30 flex min-h-16 items-center justify-between border-b border-[#e6e1d6] bg-white/95 px-4 backdrop-blur dark:border-[#2c3531] dark:bg-[#171d19]/95 sm:px-6">
            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={() => setMenuOpen((open) => !open)}
                aria-label={menuOpen ? 'Menu বন্ধ করুন' : 'Menu খুলুন'}
                className="inline-flex h-10 w-10 items-center justify-center rounded-xl border border-[#e6e1d6] lg:hidden dark:border-[#2c3531]"
              >
                {menuOpen ? <X size={18} /> : <Menu size={18} />}
              </button>
              <div className="lg:hidden">
                <p className="text-sm font-semibold">Granthoneer Admin</p>
                <p className="text-xs text-[#5f675f] dark:text-[#c9c2b4]">
                  Dashboard
                </p>
              </div>
              <div className="hidden items-center gap-2 text-sm text-[#5f675f] dark:text-[#c9c2b4] lg:flex">
                <ChartNoAxesCombined size={17} />
                Admin workspace
              </div>
            </div>
            <div className="flex items-center gap-2">
              <span className="hidden text-right sm:block">
                <span className="block text-sm font-medium">{user.name}</span>
                <span className="block text-xs text-[#5f675f] dark:text-[#c9c2b4]">
                  Administrator
                </span>
              </span>
              <button
                type="button"
                onClick={toggleTheme}
                aria-label={theme === 'dark' ? 'লাইট মোড' : 'ডার্ক মোড'}
                className="inline-flex h-10 w-10 items-center justify-center rounded-xl border border-[#e6e1d6] hover:bg-[#245C45]/10 dark:border-[#2c3531]"
              >
                {theme === 'dark' ? <Sun size={18} /> : <Moon size={18} />}
              </button>
              <button
                type="button"
                onClick={() => void handleLogout()}
                className="inline-flex h-10 items-center gap-2 rounded-xl border border-[#e6e1d6] px-3 text-sm font-medium hover:bg-[#245C45]/10 dark:border-[#2c3531]"
              >
                <LogOut size={16} />
                <span className="hidden sm:inline">Logout</span>
              </button>
            </div>
          </header>
          {logoutError ? (
            <div className="px-4 pt-4 sm:px-6">
              <AdminNotice error={logoutError} />
            </div>
          ) : null}
          {menuOpen ? (
            <div className="absolute inset-x-0 top-16 z-20 border-b border-[#e6e1d6] bg-white p-4 shadow-lg dark:border-[#2c3531] dark:bg-[#171d19] lg:hidden">
              {sidebar}
            </div>
          ) : null}
          <main className="mx-auto w-full max-w-[1500px] p-4 sm:p-6 lg:p-8">
            <Outlet />
          </main>
        </div>
      </div>
    </div>
  )
}
