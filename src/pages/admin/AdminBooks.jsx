import { useDeferredValue, useEffect, useMemo, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import {
  AdminEmpty,
  AdminNotice,
  AdminPageHeader,
  AdminPagination,
  AdminPanel,
  AdminStatus,
} from '../../components/admin/AdminUI'
import BookCover from '../../components/BookCover'
import { useLibrary } from '../../context/LibraryContext'

const fieldClass =
  'rounded-xl border border-[#e6e1d6] bg-white px-3 py-2 text-sm dark:border-[#2c3531] dark:bg-[#1c2420]'

function BookDetailsDialog({ book, onClose, categories, onSave }) {
  const { adminApi } = useLibrary()
  const [form, setForm] = useState({
    title: book.title || '',
    subtitle: book.subtitle || '',
    description: book.description || book.summary || '',
    category: book.category || '',
    language: book.language || 'বাংলা',
    writerName: book.writerName || '',
    year: book.year || '',
  })
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')
  const [history, setHistory] = useState([])
  const coverBook = {
    ...book,
    image: book.image?.startsWith('/uploads/')
      ? `${import.meta.env.VITE_API_BASE_URL || 'http://localhost:3000'}${book.image}`
      : book.image,
  }

  useEffect(() => {
    let active = true
    adminApi
      .getBookHistory(book.id)
      .then((response) => {
        if (active) setHistory(response.history)
      })
      .catch((historyError) => {
        if (active)
          setError(historyError.message || 'Publishing history আনা যায়নি।')
      })
    return () => {
      active = false
    }
  }, [adminApi, book.id])
  async function submit(event) {
    event.preventDefault()
    setError('')
    setSaving(true)
    try {
      await onSave(book.id, form)
      onClose()
    } catch (saveError) {
      setError(saveError.message || 'বই update করা যায়নি।')
    } finally {
      setSaving(false)
    }
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) onClose()
      }}
    >
      <section
        role="dialog"
        aria-modal="true"
        aria-labelledby="admin-book-heading"
        className="max-h-[90vh] w-full max-w-3xl overflow-y-auto rounded-2xl border border-[#e6e1d6] bg-white p-5 shadow-xl dark:border-[#2c3531] dark:bg-[#1c2420]"
      >
        <div className="flex items-start justify-between gap-3">
          <div>
            <p className="text-sm text-[#245C45] dark:text-[#8dceb4]">
              Complete book details
            </p>
            <h2 id="admin-book-heading" className="mt-1 text-xl font-semibold">
              {book.title}
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close book details"
            className="rounded-lg px-2 py-1 text-lg"
          >
            ×
          </button>
        </div>
        <div className="mt-4 grid gap-5 md:grid-cols-[180px_1fr]">
          <div>
            <BookCover book={coverBook} className="aspect-[3/4] rounded-xl" />
            <p className="mt-3 text-xs text-[#5f675f] dark:text-[#c9c2b4]">
              {book.chapters?.length || 0} chapters · {book.status}
            </p>
          </div>
          <form onSubmit={submit} className="space-y-3">
            <label className="block text-sm">
              Title
              <input
                value={form.title}
                onChange={(event) =>
                  setForm((current) => ({
                    ...current,
                    title: event.target.value,
                  }))
                }
                required
                maxLength={200}
                className={`${fieldClass} mt-1 w-full`}
              />
            </label>
            <label className="block text-sm">
              Subtitle
              <input
                value={form.subtitle}
                onChange={(event) =>
                  setForm((current) => ({
                    ...current,
                    subtitle: event.target.value,
                  }))
                }
                maxLength={300}
                className={`${fieldClass} mt-1 w-full`}
              />
            </label>
            <label className="block text-sm">
              Author
              <input
                value={form.writerName}
                onChange={(event) =>
                  setForm((current) => ({
                    ...current,
                    writerName: event.target.value,
                  }))
                }
                required
                maxLength={100}
                className={`${fieldClass} mt-1 w-full`}
              />
            </label>
            <div className="grid gap-3 sm:grid-cols-2">
              <label className="block text-sm">
                Category
                <select
                  value={form.category}
                  onChange={(event) =>
                    setForm((current) => ({
                      ...current,
                      category: event.target.value,
                    }))
                  }
                  className={`${fieldClass} mt-1 w-full`}
                >
                  {categories.map((category) => (
                    <option key={category.name} value={category.name}>
                      {category.name}
                    </option>
                  ))}
                </select>
              </label>
              <label className="block text-sm">
                Language
                <select
                  value={form.language}
                  onChange={(event) =>
                    setForm((current) => ({
                      ...current,
                      language: event.target.value,
                    }))
                  }
                  className={`${fieldClass} mt-1 w-full`}
                >
                  <option value="বাংলা">বাংলা</option>
                  <option value="English">English</option>
                </select>
              </label>
            </div>
            <label className="block text-sm">
              Year
              <input
                value={form.year}
                onChange={(event) =>
                  setForm((current) => ({
                    ...current,
                    year: event.target.value,
                  }))
                }
                maxLength={20}
                className={`${fieldClass} mt-1 w-full`}
              />
            </label>
            <label className="block text-sm">
              Description
              <textarea
                value={form.description}
                onChange={(event) =>
                  setForm((current) => ({
                    ...current,
                    description: event.target.value,
                  }))
                }
                required
                maxLength={5000}
                rows={4}
                className={`${fieldClass} mt-1 w-full`}
              />
            </label>
            <div className="flex flex-wrap gap-2 text-xs text-[#5f675f] dark:text-[#c9c2b4]">
              <span>
                Created:{' '}
                {book.createdAt
                  ? new Date(book.createdAt).toLocaleString()
                  : '—'}
              </span>
              <span>
                Updated:{' '}
                {book.updatedAt
                  ? new Date(book.updatedAt).toLocaleString()
                  : '—'}
              </span>
              <span>
                Published:{' '}
                {book.publishedAt
                  ? new Date(book.publishedAt).toLocaleString()
                  : '—'}
              </span>
            </div>
            {book.rejectionReason ? (
              <p className="rounded-xl bg-red-50 p-3 text-sm text-red-800 dark:bg-red-950/30 dark:text-red-200">
                Rejection reason: {book.rejectionReason}
              </p>
            ) : null}
            <div>
              <h3 className="text-sm font-semibold">Publishing history</h3>
              {history.length ? (
                <ol className="mt-2 max-h-36 space-y-2 overflow-y-auto text-xs">
                  {history.map((event, index) => (
                    <li
                      key={`${event.action}-${event.createdAt}-${index}`}
                      className="flex items-start justify-between gap-3"
                    >
                      <span>
                        {event.action} · {event.actorName}
                      </span>
                      <time className="shrink-0 text-[#5f675f] dark:text-[#c9c2b4]">
                        {new Date(event.createdAt).toLocaleString()}
                      </time>
                    </li>
                  ))}
                </ol>
              ) : (
                <p className="mt-1 text-xs text-[#5f675f] dark:text-[#c9c2b4]">
                  {book.createdAt
                    ? `Created ${new Date(book.createdAt).toLocaleString()} · No audit history yet`
                    : 'No publishing history yet'}
                </p>
              )}
            </div>
            {error ? <AdminNotice error={error} /> : null}
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={onClose}
                className="rounded-xl border border-[#e6e1d6] px-4 py-2 text-sm dark:border-[#2c3531]"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={saving}
                className="rounded-xl bg-[#245C45] px-4 py-2 text-sm font-medium text-white disabled:opacity-60"
              >
                {saving ? 'Saving…' : 'Save changes'}
              </button>
            </div>
          </form>
        </div>
      </section>
    </div>
  )
}

export default function AdminBooks() {
  const { adminApi, categories: libraryCategories } = useLibrary()
  const [searchParams, setSearchParams] = useSearchParams()
  const [query, setQuery] = useState(searchParams.get('search') || '')
  const search = useDeferredValue(query.trim())
  const [status, setStatus] = useState(searchParams.get('status') || '')
  const [category, setCategory] = useState('')
  const [from, setFrom] = useState('')
  const [to, setTo] = useState('')
  const [sortBy, setSortBy] = useState('updatedAt')
  const [sortOrder, setSortOrder] = useState('desc')
  const [page, setPage] = useState(1)
  const [result, setResult] = useState(null)
  const [categories, setCategories] = useState(libraryCategories)
  const [selected, setSelected] = useState(null)
  const [loading, setLoading] = useState(true)
  const [busyId, setBusyId] = useState('')
  const [error, setError] = useState('')
  const [success, setSuccess] = useState('')

  useEffect(() => {
    const next = new URLSearchParams(searchParams)
    if (search) next.set('search', search)
    else next.delete('search')
    if (status) next.set('status', status)
    else next.delete('status')
    if (
      next.get('search') === searchParams.get('search') &&
      next.get('status') === searchParams.get('status')
    ) {
      return
    }
    setSearchParams(next, { replace: true })
  }, [search, status, searchParams, setSearchParams])

  const parameters = useMemo(
    () => ({
      page,
      pageSize: 15,
      search,
      status,
      category,
      from,
      to,
      sortBy,
      sortOrder,
    }),
    [page, search, status, category, from, to, sortBy, sortOrder]
  )

  useEffect(() => {
    let active = true
    Promise.all([adminApi.getBooks(parameters), adminApi.getCategories()])
      .then(([booksResponse, categoriesResponse]) => {
        if (!active) return
        setError('')
        setResult(booksResponse)
        setCategories(categoriesResponse.categories)
      })
      .catch((loadError) => {
        if (active) setError(loadError.message || 'Books আনা যায়নি।')
      })
      .finally(() => {
        if (active) setLoading(false)
      })
    return () => {
      active = false
    }
  }, [adminApi, parameters])

  async function reload() {
    setResult(await adminApi.getBooks(parameters))
  }

  async function updateBook(id, changes) {
    setError('')
    setSuccess('')
    const response = await adminApi.updateBook(id, changes)
    setSuccess(`“${response.book.title}” update হয়েছে।`)
    await reload()
  }

  async function moderate(book, action) {
    setError('')
    setSuccess('')
    setBusyId(book.id)
    try {
      let response
      if (action === 'approve') {
        response = await adminApi.approveBook(book.id)
      } else if (action === 'reject') {
        const reason = window.prompt('Reject করার কারণ লিখুন (ঐচ্ছিক):')
        if (reason === null) return
        response = await adminApi.rejectBook(book.id, reason)
      } else {
        if (!window.confirm(`“${book.title}” public library থেকে সরাবেন?`)) {
          return
        }
        response = await adminApi.removeBook(book.id)
      }
      setSuccess(response.message)
      await reload()
    } catch (actionError) {
      setError(actionError.message || 'Book moderation action ব্যর্থ হয়েছে।')
    } finally {
      setBusyId('')
    }
  }

  async function inspectBook(book) {
    setError('')
    try {
      const response = await adminApi.getBook(book.id)
      setSelected(response.book)
    } catch (loadError) {
      setError(loadError.message || 'বইয়ের বিস্তারিত আনা যায়নি।')
    }
  }

  return (
    <div>
      <AdminPageHeader
        title="Book management"
        description="Review submissions, moderate published works, and inspect publishing history."
      />
      <AdminNotice error={error} success={success} />

      <AdminPanel>
        <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
          <label>
            <span className="sr-only">Search books</span>
            <input
              type="search"
              value={query}
              onChange={(event) => {
                setLoading(true)
                setQuery(event.target.value)
                setPage(1)
              }}
              placeholder="Title or author"
              className={`${fieldClass} w-full`}
            />
          </label>
          <select
            aria-label="Filter by status"
            value={status}
            onChange={(event) => {
              setLoading(true)
              setStatus(event.target.value)
              setPage(1)
            }}
            className={fieldClass}
          >
            <option value="">All statuses</option>
            <option value="pending">Pending</option>
            <option value="published">Published</option>
            <option value="draft">Draft</option>
            <option value="rejected">Rejected</option>
            <option value="removed">Removed</option>
          </select>
          <select
            aria-label="Filter by category"
            value={category}
            onChange={(event) => {
              setLoading(true)
              setCategory(event.target.value)
              setPage(1)
            }}
            className={fieldClass}
          >
            <option value="">All categories</option>
            {categories.map((item) => (
              <option key={item.name} value={item.name}>
                {item.name}
              </option>
            ))}
          </select>
          <select
            aria-label="Sort books"
            value={`${sortBy}:${sortOrder}`}
            onChange={(event) => {
              const [nextSort, nextOrder] = event.target.value.split(':')
              setLoading(true)
              setSortBy(nextSort)
              setSortOrder(nextOrder)
            }}
            className={fieldClass}
          >
            <option value="updatedAt:desc">Recently updated</option>
            <option value="createdAt:desc">Recently submitted</option>
            <option value="title:asc">Title A–Z</option>
            <option value="publishedAt:desc">Recently published</option>
          </select>
          <label className="text-xs text-[#5f675f] dark:text-[#c9c2b4]">
            From
            <input
              type="date"
              value={from}
              onChange={(event) => {
                setLoading(true)
                setFrom(event.target.value)
                setPage(1)
              }}
              className={`${fieldClass} mt-1 w-full`}
            />
          </label>
          <label className="text-xs text-[#5f675f] dark:text-[#c9c2b4]">
            To
            <input
              type="date"
              value={to}
              onChange={(event) => {
                setLoading(true)
                setTo(event.target.value)
                setPage(1)
              }}
              className={`${fieldClass} mt-1 w-full`}
            />
          </label>
        </div>

        <div className="mt-4 overflow-x-auto">
          <table className="w-full min-w-[1000px] text-left text-sm">
            <thead className="border-b border-[#e6e1d6] text-xs uppercase text-[#5f675f] dark:border-[#2c3531] dark:text-[#c9c2b4]">
              <tr>
                <th className="px-3 py-3 font-medium">Book</th>
                <th className="px-3 py-3 font-medium">Category</th>
                <th className="px-3 py-3 font-medium">Status</th>
                <th className="px-3 py-3 font-medium">History</th>
                <th className="px-3 py-3 font-medium">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#e6e1d6] dark:divide-[#2c3531]">
              {result?.books.map((book) => (
                <tr key={book.id}>
                  <td className="px-3 py-3">
                    <p className="font-medium">{book.title}</p>
                    <p className="text-xs text-[#5f675f] dark:text-[#c9c2b4]">
                      {book.writerName}
                    </p>
                  </td>
                  <td className="px-3 py-3">{book.category}</td>
                  <td className="px-3 py-3">
                    <AdminStatus status={book.status} />
                  </td>
                  <td className="px-3 py-3 text-xs text-[#5f675f] dark:text-[#c9c2b4]">
                    Submitted:{' '}
                    {book.submittedAt
                      ? new Date(book.submittedAt).toLocaleDateString()
                      : book.createdAt
                        ? new Date(book.createdAt).toLocaleDateString()
                        : '—'}
                    <br />
                    Published:{' '}
                    {book.publishedAt
                      ? new Date(book.publishedAt).toLocaleDateString()
                      : '—'}
                  </td>
                  <td className="px-3 py-3">
                    <div className="flex flex-wrap gap-2">
                      <button
                        type="button"
                        onClick={() => void inspectBook(book)}
                        className="rounded-lg border border-[#e6e1d6] px-2.5 py-1.5 text-xs dark:border-[#2c3531]"
                      >
                        Details / edit
                      </button>
                      {book.status === 'pending' ? (
                        <>
                          <button
                            type="button"
                            disabled={busyId === book.id}
                            onClick={() => void moderate(book, 'approve')}
                            className="rounded-lg bg-[#245C45] px-2.5 py-1.5 text-xs text-white disabled:opacity-50"
                          >
                            Approve
                          </button>
                          <button
                            type="button"
                            disabled={busyId === book.id}
                            onClick={() => void moderate(book, 'reject')}
                            className="rounded-lg border border-red-300 px-2.5 py-1.5 text-xs text-red-700 disabled:opacity-50 dark:border-red-900 dark:text-red-300"
                          >
                            Reject
                          </button>
                        </>
                      ) : null}
                      {book.status !== 'removed' ? (
                        <button
                          type="button"
                          disabled={busyId === book.id}
                          onClick={() => void moderate(book, 'remove')}
                          className="rounded-lg border border-red-300 px-2.5 py-1.5 text-xs text-red-700 disabled:opacity-50 dark:border-red-900 dark:text-red-300"
                        >
                          Remove
                        </button>
                      ) : null}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          {loading ? (
            <p className="py-8 text-center text-sm text-[#5f675f] dark:text-[#c9c2b4]">
              Books লোড হচ্ছে…
            </p>
          ) : !result?.books.length ? (
            <div className="py-4">
              <AdminEmpty>এই filter-এ কোনো book নেই।</AdminEmpty>
            </div>
          ) : null}
        </div>
        <AdminPagination
          pagination={result?.pagination}
          onPageChange={(nextPage) => {
            setLoading(true)
            setPage(nextPage)
          }}
        />
      </AdminPanel>

      {selected ? (
        <BookDetailsDialog
          key={selected.id}
          book={selected}
          categories={categories}
          onClose={() => setSelected(null)}
          onSave={updateBook}
        />
      ) : null}
    </div>
  )
}
