import {
  BookCheck,
  BookOpen,
  Clock3,
  FileWarning,
  MessageSquareText,
  UserPlus,
  Users,
  UserRound,
} from 'lucide-react'
import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import {
  AdminEmpty,
  AdminNotice,
  AdminPageHeader,
  AdminPanel,
  AdminStatus,
} from '../../components/admin/AdminUI'
import { useLibrary } from '../../context/LibraryContext'

function fillDailySeries(records, days) {
  const counts = new Map(records.map((item) => [item._id, item.count]))
  const today = new Date()
  today.setUTCHours(0, 0, 0, 0)
  const first = new Date(today)
  first.setUTCDate(first.getUTCDate() - days + 1)

  return Array.from({ length: days }, (_, index) => {
    const date = new Date(first)
    date.setUTCDate(date.getUTCDate() + index)
    const key = date.toISOString().slice(0, 10)
    return {
      date: key,
      label: date.toLocaleDateString(undefined, {
        month: 'short',
        day: 'numeric',
        timeZone: 'UTC',
      }),
      count: counts.get(key) || 0,
    }
  })
}

function AnalyticsChart({ title, records, days, color }) {
  const series = fillDailySeries(records, days)
  const width = 640
  const height = 190
  const padding = 24
  const maximum = Math.max(1, ...series.map((item) => item.count))
  const points = series
    .map((item, index) => {
      const x =
        padding +
        (index / Math.max(1, series.length - 1)) * (width - 2 * padding)
      const y =
        height - padding - (item.count / maximum) * (height - 2 * padding)
      return `${x},${y}`
    })
    .join(' ')

  return (
    <AdminPanel>
      <div className="flex items-start justify-between gap-3">
        <div>
          <h2 className="font-semibold">{title}</h2>
          <p className="mt-1 text-xs text-[#5f675f] dark:text-[#c9c2b4]">
            শেষ {days} দিনের দৈনিক সংখ্যা
          </p>
        </div>
        <span className="rounded-full bg-[#245C45]/10 px-2.5 py-1 text-xs font-medium text-[#245C45] dark:text-[#8dceb4]">
          {series.reduce((total, item) => total + item.count, 0)} total
        </span>
      </div>
      <div className="mt-4 overflow-hidden">
        <svg
          viewBox={`0 0 ${width} ${height}`}
          role="img"
          aria-label={`${title}, শেষ ${days} দিনের`}
          className="h-44 w-full overflow-visible"
        >
          {[0, 1, 2, 3].map((line) => {
            const y = padding + (line / 3) * (height - 2 * padding)
            return (
              <line
                key={line}
                x1={padding}
                x2={width - padding}
                y1={y}
                y2={y}
                stroke="currentColor"
                strokeOpacity="0.1"
              />
            )
          })}
          <polyline
            points={points}
            fill="none"
            stroke={color}
            strokeWidth="3"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          {series.map((item, index) => {
            const x =
              padding +
              (index / Math.max(1, series.length - 1)) * (width - 2 * padding)
            const y =
              height - padding - (item.count / maximum) * (height - 2 * padding)
            return (
              <circle key={item.date} cx={x} cy={y} r="3" fill={color}>
                <title>{`${item.label}: ${item.count}`}</title>
              </circle>
            )
          })}
        </svg>
        <div className="flex justify-between text-[11px] text-[#5f675f] dark:text-[#c9c2b4]">
          <span>{series[0]?.label}</span>
          <span>{series[Math.floor(series.length / 2)]?.label}</span>
          <span>{series[series.length - 1]?.label}</span>
        </div>
      </div>
    </AdminPanel>
  )
}

function StatCard({ icon: Icon, label, value, detail, color }) {
  return (
    <AdminPanel className="p-4 sm:p-5">
      <div className="flex items-start justify-between gap-3">
        <div>
          <p className="text-sm text-[#5f675f] dark:text-[#c9c2b4]">{label}</p>
          <p className="mt-2 text-3xl font-semibold tracking-tight">
            {Number(value || 0).toLocaleString()}
          </p>
          <p className="mt-1 text-xs text-[#5f675f] dark:text-[#c9c2b4]">
            {detail}
          </p>
        </div>
        <span
          className={`inline-flex h-10 w-10 items-center justify-center rounded-xl ${color}`}
        >
          <Icon size={19} />
        </span>
      </div>
    </AdminPanel>
  )
}

function activityLabel(activity) {
  const labels = {
    'user.registered': 'নতুন account তৈরি',
    'user.updated': 'ব্যবহারকারীর তথ্য পরিবর্তন',
    'user.deactivated': 'Account deactivate',
    'book.submitted': 'বই review-এর জন্য পাঠানো',
    'book.draft_saved': 'বই draft হিসেবে সংরক্ষণ',
    'book.approved': 'বই approve ও publish',
    'book.rejected': 'বই reject',
    'book.removed': 'বই public library থেকে সরানো',
    'review.created': 'নতুন review',
    'report.created': 'নতুন report',
    'report.resolved': 'Report resolve',
    'report.dismissed': 'Report dismiss',
    'category.created': 'নতুন category',
    'category.updated': 'Category পরিবর্তন',
    'category.deleted': 'Category মুছে ফেলা',
    'settings.updated': 'Platform settings পরিবর্তন',
  }
  return labels[activity.action] || activity.action
}

export default function AdminOverview() {
  const { adminApi } = useLibrary()
  const [days, setDays] = useState(30)
  const [data, setData] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [success, setSuccess] = useState('')
  const [approvingId, setApprovingId] = useState('')

  useEffect(() => {
    let active = true
    adminApi
      .getOverview(days)
      .then((result) => {
        if (active) setData(result)
      })
      .catch((loadError) => {
        if (active) setError(loadError.message || 'Dashboard data আনা যায়নি।')
      })
      .finally(() => {
        if (active) setLoading(false)
      })
    return () => {
      active = false
    }
  }, [adminApi, days])

  async function approveBook(book) {
    setError('')
    setSuccess('')
    setApprovingId(book.id)
    try {
      const result = await adminApi.approveBook(book.id)
      setSuccess(result.message)
      setData(await adminApi.getOverview(days))
    } catch (actionError) {
      setError(actionError.message || 'বই approve করা যায়নি।')
    } finally {
      setApprovingId('')
    }
  }

  const stats = data?.stats
  const statCards = [
    {
      label: 'Registered users',
      value: stats?.totalUsers,
      detail: `${stats?.totalReaders || 0} readers · ${stats?.totalWriters || 0} writers`,
      icon: Users,
      color: 'bg-blue-50 text-blue-700 dark:bg-blue-950/40 dark:text-blue-200',
    },
    {
      label: 'Readers',
      value: stats?.totalReaders,
      detail: 'Registered reader accounts',
      icon: UserRound,
      color:
        'bg-violet-50 text-violet-700 dark:bg-violet-950/40 dark:text-violet-200',
    },
    {
      label: 'Writers',
      value: stats?.totalWriters,
      detail: 'Registered writer accounts',
      icon: BookOpen,
      color:
        'bg-emerald-50 text-emerald-700 dark:bg-emerald-950/40 dark:text-emerald-200',
    },
    {
      label: 'Published books',
      value: stats?.totalPublishedBooks,
      detail: 'Visible in the library',
      icon: BookCheck,
      color: 'bg-teal-50 text-teal-700 dark:bg-teal-950/40 dark:text-teal-200',
    },
    {
      label: 'Pending approvals',
      value: stats?.pendingBooks,
      detail: 'Waiting for admin review',
      icon: Clock3,
      color:
        'bg-amber-50 text-amber-700 dark:bg-amber-950/40 dark:text-amber-200',
    },
    {
      label: 'Reviews',
      value: stats?.totalReviews,
      detail: 'Visible or awaiting moderation',
      icon: MessageSquareText,
      color: 'bg-sky-50 text-sky-700 dark:bg-sky-950/40 dark:text-sky-200',
    },
    {
      label: 'Book & user reports',
      value: stats?.totalReports,
      detail: 'All submitted reports',
      icon: FileWarning,
      color: 'bg-rose-50 text-rose-700 dark:bg-rose-950/40 dark:text-rose-200',
    },
    {
      label: 'New users',
      value: stats?.newUsers,
      detail: `Last ${days} days`,
      icon: UserPlus,
      color:
        'bg-orange-50 text-orange-700 dark:bg-orange-950/40 dark:text-orange-200',
    },
  ]

  return (
    <div>
      <AdminPageHeader
        title="Dashboard overview"
        description="Platform activity, publishing and moderation at a glance."
        action={
          <label className="flex items-center gap-2 text-sm">
            <span className="text-[#5f675f] dark:text-[#c9c2b4]">Range</span>
            <select
              value={days}
              onChange={(event) => {
                setLoading(true)
                setDays(Number(event.target.value))
              }}
              className="rounded-xl border border-[#e6e1d6] bg-white px-3 py-2 dark:border-[#2c3531] dark:bg-[#1c2420]"
            >
              {[7, 30, 90].map((value) => (
                <option key={value} value={value}>
                  {value} days
                </option>
              ))}
            </select>
          </label>
        }
      />
      <AdminNotice error={error} success={success} />
      {loading && !data ? (
        <AdminPanel>
          <p className="py-8 text-center text-sm text-[#5f675f] dark:text-[#c9c2b4]">
            Overview data লোড হচ্ছে…
          </p>
        </AdminPanel>
      ) : data ? (
        <>
          <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
            {statCards.map((stat) => (
              <StatCard key={stat.label} {...stat} />
            ))}
          </div>

          <div className="mt-5 grid gap-4 xl:grid-cols-2">
            <AnalyticsChart
              title="User registrations"
              records={data.analytics.users}
              days={days}
              color="#245C45"
            />
            <AnalyticsChart
              title="Book publishing"
              records={data.analytics.publishedBooks}
              days={days}
              color="#b7791f"
            />
          </div>

          <div className="mt-5 grid gap-4 xl:grid-cols-2">
            <AdminPanel>
              <div className="mb-4 flex items-center justify-between gap-2">
                <div>
                  <h2 className="font-semibold">Pending approvals</h2>
                  <p className="mt-1 text-xs text-[#5f675f] dark:text-[#c9c2b4]">
                    New book submissions awaiting review
                  </p>
                </div>
                <Link
                  to="/admin/books?status=pending"
                  className="text-sm font-medium text-[#245C45] hover:underline dark:text-[#8dceb4]"
                >
                  সব দেখুন
                </Link>
              </div>
              {data.recent.pendingApprovals.length ? (
                <div className="divide-y divide-[#e6e1d6] dark:divide-[#2c3531]">
                  {data.recent.pendingApprovals.map((book) => (
                    <div
                      key={book.id}
                      className="flex flex-wrap items-center justify-between gap-3 py-3"
                    >
                      <div className="min-w-0">
                        <p className="truncate text-sm font-medium">
                          {book.title}
                        </p>
                        <p className="truncate text-xs text-[#5f675f] dark:text-[#c9c2b4]">
                          {book.writerName} · {book.category}
                        </p>
                      </div>
                      <div className="flex items-center gap-2">
                        <AdminStatus status="pending" />
                        <button
                          type="button"
                          onClick={() => void approveBook(book)}
                          disabled={approvingId === book.id}
                          className="rounded-lg bg-[#245C45] px-3 py-1.5 text-xs font-medium text-white disabled:opacity-50"
                        >
                          {approvingId === book.id ? 'Approving…' : 'Approve'}
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <AdminEmpty>এখন কোনো বই approval-এর অপেক্ষায় নেই।</AdminEmpty>
              )}
            </AdminPanel>

            <AdminPanel>
              <div className="mb-4 flex items-center justify-between gap-2">
                <h2 className="font-semibold">Recent registrations</h2>
                <Link
                  to="/admin/users"
                  className="text-sm font-medium text-[#245C45] hover:underline dark:text-[#8dceb4]"
                >
                  সব দেখুন
                </Link>
              </div>
              {data.recent.users.length ? (
                <div className="divide-y divide-[#e6e1d6] dark:divide-[#2c3531]">
                  {data.recent.users.map((user) => (
                    <Link
                      key={user.id}
                      to={`/admin/users?search=${encodeURIComponent(user.email)}`}
                      className="flex items-center justify-between gap-3 py-3 hover:text-[#245C45] dark:hover:text-[#8dceb4]"
                    >
                      <span className="min-w-0">
                        <span className="block truncate text-sm font-medium">
                          {user.name}
                        </span>
                        <span className="block truncate text-xs text-[#5f675f] dark:text-[#c9c2b4]">
                          {user.email}
                        </span>
                      </span>
                      <AdminStatus status={user.role} />
                    </Link>
                  ))}
                </div>
              ) : (
                <AdminEmpty>কোনো registration record নেই।</AdminEmpty>
              )}
            </AdminPanel>
          </div>

          <div className="mt-5 grid gap-4 xl:grid-cols-2">
            <AdminPanel>
              <div className="mb-4 flex items-center justify-between gap-2">
                <h2 className="font-semibold">Recently published</h2>
                <Link
                  to="/admin/books?status=published"
                  className="text-sm font-medium text-[#245C45] hover:underline dark:text-[#8dceb4]"
                >
                  সব দেখুন
                </Link>
              </div>
              {data.recent.books.length ? (
                <div className="divide-y divide-[#e6e1d6] dark:divide-[#2c3531]">
                  {data.recent.books.map((book) => (
                    <Link
                      key={book.id}
                      to={`/admin/books?search=${encodeURIComponent(book.title)}`}
                      className="flex items-center justify-between gap-3 py-3"
                    >
                      <span className="min-w-0">
                        <span className="block truncate text-sm font-medium">
                          {book.title}
                        </span>
                        <span className="block truncate text-xs text-[#5f675f] dark:text-[#c9c2b4]">
                          {book.writerName} · {book.category}
                        </span>
                      </span>
                      <AdminStatus status="published" />
                    </Link>
                  ))}
                </div>
              ) : (
                <AdminEmpty>এখনো কোনো published book নেই।</AdminEmpty>
              )}
            </AdminPanel>

            <AdminPanel>
              <div className="mb-4 flex items-center justify-between gap-2">
                <h2 className="font-semibold">Recent platform activity</h2>
                <Link
                  to="/admin/reviews-reports"
                  className="text-sm font-medium text-[#245C45] hover:underline dark:text-[#8dceb4]"
                >
                  Moderation
                </Link>
              </div>
              {data.recent.activities.length ? (
                <div className="space-y-3">
                  {data.recent.activities.map((activity, index) => (
                    <div
                      key={`${activity.action}-${activity.targetId}-${activity.createdAt}-${index}`}
                      className="flex items-start gap-3"
                    >
                      <span className="mt-1 h-2 w-2 shrink-0 rounded-full bg-[#245C45] dark:bg-[#8dceb4]" />
                      <div className="min-w-0">
                        <p className="text-sm">
                          <span className="font-medium">
                            {activity.actorName}
                          </span>{' '}
                          {activityLabel(activity)}
                        </p>
                        <p className="truncate text-xs text-[#5f675f] dark:text-[#c9c2b4]">
                          {activity.targetLabel} ·{' '}
                          {new Date(activity.createdAt).toLocaleString()}
                        </p>
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <AdminEmpty>এখনো কোনো platform activity নেই।</AdminEmpty>
              )}
            </AdminPanel>
          </div>
        </>
      ) : (
        <AdminPanel>
          <AdminEmpty>
            Dashboard data পাওয়া যায়নি। আবার চেষ্টা করুন।
          </AdminEmpty>
        </AdminPanel>
      )}
    </div>
  )
}
