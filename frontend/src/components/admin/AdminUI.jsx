import { ChevronLeft, ChevronRight } from 'lucide-react'

export function AdminPageHeader({
  eyebrow = 'Granthoneer Admin',
  title,
  description,
  action,
}) {
  return (
    <header className="mb-6 flex flex-wrap items-end justify-between gap-4">
      <div>
        <p className="text-sm font-medium text-[#245C45] dark:text-[#8dceb4]">
          {eyebrow}
        </p>
        <h1 className="mt-1 text-2xl font-semibold tracking-tight sm:text-3xl">
          {title}
        </h1>
        {description ? (
          <p className="mt-2 max-w-3xl text-sm leading-6 text-[#5f675f] dark:text-[#c9c2b4]">
            {description}
          </p>
        ) : null}
      </div>
      {action}
    </header>
  )
}

export function AdminNotice({ error, success }) {
  if (!error && !success) return null
  return (
    <p
      role={error ? 'alert' : 'status'}
      className={`mb-4 rounded-xl px-4 py-3 text-sm ${
        error
          ? 'bg-red-50 text-red-800 dark:bg-red-950/30 dark:text-red-200'
          : 'bg-[#245C45]/10 text-[#245C45] dark:text-[#8dceb4]'
      }`}
    >
      {error || success}
    </p>
  )
}

export function AdminPanel({ children, className = '' }) {
  return (
    <section
      className={`rounded-2xl border border-[#e6e1d6] bg-white p-4 shadow-sm dark:border-[#2c3531] dark:bg-[#1c2420] sm:p-5 ${className}`}
    >
      {children}
    </section>
  )
}

export function AdminEmpty({ children }) {
  return (
    <p className="rounded-xl border border-dashed border-[#b8c5bb] px-4 py-8 text-center text-sm text-[#5f675f] dark:border-[#45524b] dark:text-[#c9c2b4]">
      {children}
    </p>
  )
}

export function AdminStatus({ status }) {
  const labels = {
    active: 'Active',
    deactivated: 'Deactivated',
    reader: 'Reader',
    writer: 'Writer',
    admin: 'Admin',
    draft: 'Draft',
    pending: 'Pending',
    approved: 'Approved',
    published: 'Published',
    rejected: 'Rejected',
    removed: 'Removed',
    visible: 'Visible',
    open: 'Open',
    resolved: 'Resolved',
    dismissed: 'Dismissed',
  }
  const colors =
    status === 'active' ||
    status === 'published' ||
    status === 'approved' ||
    status === 'visible' ||
    status === 'resolved'
      ? 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950/50 dark:text-emerald-200'
      : status === 'deactivated' ||
          status === 'rejected' ||
          status === 'removed' ||
          status === 'dismissed'
        ? 'bg-red-100 text-red-800 dark:bg-red-950/50 dark:text-red-200'
        : 'bg-amber-100 text-amber-800 dark:bg-amber-950/50 dark:text-amber-200'

  return (
    <span
      className={`inline-flex rounded-full px-2.5 py-1 text-xs font-medium ${colors}`}
    >
      {labels[status] || status || 'Unknown'}
    </span>
  )
}

export function AdminPagination({ pagination, onPageChange }) {
  if (!pagination || pagination.totalPages < 2) return null
  return (
    <nav
      aria-label="Pagination"
      className="mt-4 flex items-center justify-between gap-3 text-sm"
    >
      <span className="text-[#5f675f] dark:text-[#c9c2b4]">
        Page {pagination.page} of {pagination.totalPages} · {pagination.total}{' '}
        records
      </span>
      <div className="flex gap-2">
        <button
          type="button"
          onClick={() => onPageChange(pagination.page - 1)}
          disabled={pagination.page <= 1}
          aria-label="Previous page"
          className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-[#e6e1d6] disabled:opacity-40 dark:border-[#2c3531]"
        >
          <ChevronLeft size={17} />
        </button>
        <button
          type="button"
          onClick={() => onPageChange(pagination.page + 1)}
          disabled={pagination.page >= pagination.totalPages}
          aria-label="Next page"
          className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-[#e6e1d6] disabled:opacity-40 dark:border-[#2c3531]"
        >
          <ChevronRight size={17} />
        </button>
      </div>
    </nav>
  )
}
