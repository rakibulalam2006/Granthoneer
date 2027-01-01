import { useDeferredValue, useEffect, useState } from 'react'
import {
  AdminEmpty,
  AdminNotice,
  AdminPageHeader,
  AdminPagination,
  AdminPanel,
  AdminStatus,
} from '../../components/admin/AdminUI'
import { useLibrary } from '../../context/LibraryContext'

const fieldClass =
  'rounded-xl border border-[#e6e1d6] bg-white px-3 py-2 text-sm dark:border-[#2c3531] dark:bg-[#1c2420]'

function ModerationTable({
  type,
  records,
  loading,
  pagination,
  onPageChange,
  onAction,
  busyId,
}) {
  if (loading) {
    return (
      <p className="py-8 text-center text-sm text-[#5f675f] dark:text-[#c9c2b4]">
        {type} লোড হচ্ছে…
      </p>
    )
  }
  if (!records?.length) {
    return <AdminEmpty>এই filter-এ কোনো {type.toLowerCase()} নেই।</AdminEmpty>
  }

  return (
    <>
      <div className="overflow-x-auto">
        <table className="w-full min-w-[850px] text-left text-sm">
          <thead className="border-b border-[#e6e1d6] text-xs uppercase text-[#5f675f] dark:border-[#2c3531] dark:text-[#c9c2b4]">
            <tr>
              <th className="px-3 py-3 font-medium">
                {type === 'Reviews' ? 'Review' : 'Reported content'}
              </th>
              <th className="px-3 py-3 font-medium">Submitted by</th>
              <th className="px-3 py-3 font-medium">
                {type === 'Reviews' ? 'Rating' : 'Reason'}
              </th>
              <th className="px-3 py-3 font-medium">Status</th>
              <th className="px-3 py-3 font-medium">Date / actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#e6e1d6] dark:divide-[#2c3531]">
            {records.map((record, index) => {
              const recordId =
                record.id || record._id || `${record.createdAt}-${index}`
              return (
                <tr key={recordId}>
                  <td className="max-w-[360px] px-3 py-3">
                    <p className="font-medium">
                      {type === 'Reviews'
                        ? record.bookTitle
                        : `${record.targetType}: ${record.targetLabel}`}
                    </p>
                    <p className="mt-1 whitespace-pre-wrap text-xs leading-5 text-[#5f675f] dark:text-[#c9c2b4]">
                      {type === 'Reviews' ? record.text : record.reason}
                    </p>
                  </td>
                  <td className="px-3 py-3">
                    {type === 'Reviews' ? record.userName : record.reporterName}
                  </td>
                  <td className="px-3 py-3">
                    {type === 'Reviews'
                      ? `${record.rating} / 5`
                      : record.reason}
                  </td>
                  <td className="px-3 py-3">
                    <AdminStatus
                      status={
                        record.status ||
                        (type === 'Reviews' ? 'visible' : 'open')
                      }
                    />
                  </td>
                  <td className="px-3 py-3">
                    <p className="text-xs text-[#5f675f] dark:text-[#c9c2b4]">
                      {record.createdAt
                        ? new Date(record.createdAt).toLocaleString()
                        : '—'}
                    </p>
                    <div className="mt-2 flex gap-2">
                      {type === 'Reviews' &&
                      (record.status || 'visible') === 'visible' ? (
                        <button
                          type="button"
                          disabled={busyId === recordId}
                          onClick={() =>
                            void onAction(recordId, 'removed', record)
                          }
                          className="rounded-lg border border-red-300 px-2.5 py-1.5 text-xs text-red-700 disabled:opacity-50 dark:border-red-900 dark:text-red-300"
                        >
                          Remove
                        </button>
                      ) : null}
                      {type === 'Reviews' && record.status === 'removed' ? (
                        <button
                          type="button"
                          disabled={busyId === recordId}
                          onClick={() =>
                            void onAction(recordId, 'visible', record)
                          }
                          className="rounded-lg border border-[#245C45] px-2.5 py-1.5 text-xs text-[#245C45] disabled:opacity-50 dark:text-[#8dceb4]"
                        >
                          Restore
                        </button>
                      ) : null}
                      {type === 'Reports' && record.status === 'open' ? (
                        <>
                          <button
                            type="button"
                            disabled={busyId === recordId}
                            onClick={() =>
                              void onAction(recordId, 'resolved', record)
                            }
                            className="rounded-lg bg-[#245C45] px-2.5 py-1.5 text-xs text-white disabled:opacity-50"
                          >
                            Resolve
                          </button>
                          <button
                            type="button"
                            disabled={busyId === recordId}
                            onClick={() =>
                              void onAction(recordId, 'dismissed', record)
                            }
                            className="rounded-lg border border-[#e6e1d6] px-2.5 py-1.5 text-xs dark:border-[#2c3531]"
                          >
                            Dismiss
                          </button>
                        </>
                      ) : null}
                    </div>
                  </td>
                </tr>
              )
            })}
          </tbody>
        </table>
      </div>
      <AdminPagination pagination={pagination} onPageChange={onPageChange} />
    </>
  )
}

export default function AdminModeration() {
  const { adminApi } = useLibrary()
  const [tab, setTab] = useState('reports')
  const [query, setQuery] = useState('')
  const search = useDeferredValue(query.trim())
  const [status, setStatus] = useState('')
  const [page, setPage] = useState(1)
  const [result, setResult] = useState(null)
  const [loading, setLoading] = useState(true)
  const [busyId, setBusyId] = useState('')
  const [error, setError] = useState('')
  const [success, setSuccess] = useState('')

  useEffect(() => {
    let active = true
    const load =
      tab === 'reviews'
        ? adminApi.getReviews({ page, pageSize: 15, search, status })
        : adminApi.getReports({ page, pageSize: 15, search, status })
    load
      .then((response) => {
        if (active) {
          setError('')
          setResult(response)
        }
      })
      .catch((loadError) => {
        if (active) setError(loadError.message || 'Moderation data আনা যায়নি।')
      })
      .finally(() => {
        if (active) setLoading(false)
      })
    return () => {
      active = false
    }
  }, [adminApi, tab, page, search, status])

  async function moderate(id, nextStatus, record) {
    setBusyId(id)
    setError('')
    setSuccess('')
    try {
      const response =
        tab === 'reviews'
          ? await adminApi.updateReview(id, nextStatus)
          : await adminApi.updateReport(id, nextStatus)
      setSuccess(response.message)
      if (
        tab === 'reports' &&
        nextStatus === 'resolved' &&
        record.targetType === 'book'
      ) {
        const shouldRemove = window.confirm(
          `“${record.targetLabel}” বইটিও public library থেকে সরাবেন?`
        )
        if (shouldRemove) {
          await adminApi.removeBook(record.targetId)
          setSuccess(
            `${response.message} বইটি public library থেকে সরানো হয়েছে।`
          )
        }
      } else if (
        tab === 'reports' &&
        nextStatus === 'resolved' &&
        record.targetType === 'user' &&
        window.confirm(
          `${record.targetLabel}-এর account deactivate করবেন? তাঁর account history ও books রাখা হবে।`
        )
      ) {
        await adminApi.deactivateUser(record.targetId)
        setSuccess(
          `${response.message} Report করা account-টিও deactivate হয়েছে.`
        )
      }
      const refreshed =
        tab === 'reviews'
          ? await adminApi.getReviews({ page, pageSize: 15, search, status })
          : await adminApi.getReports({ page, pageSize: 15, search, status })
      setResult(refreshed)
    } catch (actionError) {
      setError(actionError.message || 'Moderation action সম্পন্ন হয়নি।')
    } finally {
      setBusyId('')
    }
  }

  const records = tab === 'reviews' ? result?.reviews : result?.reports

  return (
    <div>
      <AdminPageHeader
        title="Reviews & reports"
        description="Review user feedback, investigate reported books or accounts, and record moderation decisions."
      />
      <AdminNotice error={error} success={success} />

      <div className="mb-4 flex flex-wrap gap-2 border-b border-[#e6e1d6] dark:border-[#2c3531]">
        {[
          ['reports', 'Reports'],
          ['reviews', 'Reviews'],
        ].map(([value, label]) => (
          <button
            key={value}
            type="button"
            onClick={() => {
              setTab(value)
              setLoading(true)
              setPage(1)
              setStatus('')
              setResult(null)
            }}
            className={`border-b-2 px-4 py-3 text-sm font-medium ${
              tab === value
                ? 'border-[#245C45] text-[#245C45] dark:text-[#8dceb4]'
                : 'border-transparent text-[#5f675f] dark:text-[#c9c2b4]'
            }`}
          >
            {label}
          </button>
        ))}
      </div>

      <AdminPanel>
        <div className="mb-4 grid gap-3 sm:grid-cols-2">
          <label>
            <span className="sr-only">Search moderation records</span>
            <input
              type="search"
              value={query}
              onChange={(event) => {
                setLoading(true)
                setQuery(event.target.value)
                setPage(1)
              }}
              placeholder={
                tab === 'reviews'
                  ? 'Book, reviewer or review text'
                  : 'Content, reporter or reason'
              }
              className={`${fieldClass} w-full`}
            />
          </label>
          <select
            aria-label="Filter moderation status"
            value={status}
            onChange={(event) => {
              setLoading(true)
              setStatus(event.target.value)
              setPage(1)
            }}
            className={fieldClass}
          >
            <option value="">All statuses</option>
            {tab === 'reviews' ? (
              <>
                <option value="visible">Visible</option>
                <option value="removed">Removed</option>
              </>
            ) : (
              <>
                <option value="open">Open</option>
                <option value="resolved">Resolved</option>
                <option value="dismissed">Dismissed</option>
              </>
            )}
          </select>
        </div>
        <ModerationTable
          type={tab === 'reviews' ? 'Reviews' : 'Reports'}
          records={records}
          loading={loading}
          pagination={result?.pagination}
          onPageChange={(nextPage) => {
            setLoading(true)
            setPage(nextPage)
          }}
          onAction={moderate}
          busyId={busyId}
        />
      </AdminPanel>
    </div>
  )
}
