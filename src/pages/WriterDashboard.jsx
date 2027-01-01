import { BookOpen, BookPlus, Feather, Pencil, Trash2 } from 'lucide-react'
import { useEffect, useState } from 'react'
import { Link, Navigate, useLocation } from 'react-router-dom'
import BookCover from '../components/BookCover'
import { useLibrary } from '../context/LibraryContext'

function bookStatusLabel(status) {
  return (
    {
      published: 'Published',
      pending: 'Review pending',
      rejected: 'Rejected',
      removed: 'Removed',
      draft: 'Draft',
    }[status] || 'Draft'
  )
}

function bookStatusClass(status) {
  if (status === 'published') {
    return 'bg-[#245C45]/10 text-[#245C45] dark:text-[#8dceb4]'
  }
  if (status === 'rejected' || status === 'removed') {
    return 'bg-red-100 text-red-800 dark:bg-red-950/40 dark:text-red-200'
  }
  return 'bg-amber-100 text-amber-800 dark:bg-amber-950/40 dark:text-amber-200'
}

export default function WriterDashboard() {
  const { user, getWriterBooks, deleteBook } = useLibrary()
  const location = useLocation()
  const [books, setBooks] = useState([])
  const [loadingBooks, setLoadingBooks] = useState(true)
  const [error, setError] = useState('')
  const [deletingId, setDeletingId] = useState('')

  useEffect(() => {
    let active = true
    getWriterBooks()
      .then((records) => {
        if (active) setBooks(records)
      })
      .catch((loadError) => {
        if (active) setError(loadError.message || 'আপনার বইগুলো আনা যায়নি।')
      })
      .finally(() => {
        if (active) setLoadingBooks(false)
      })
    return () => {
      active = false
    }
  }, [getWriterBooks])

  if (!user) return <Navigate to="/login" replace />
  if (user.role === 'admin') return <Navigate to="/admin" replace />
  if (user.role !== 'writer') return <Navigate to="/reader/dashboard" replace />

  async function removeBook(book) {
    if (!window.confirm(`“${book.title}” বইটি মুছে ফেলবেন?`)) return
    setError('')
    setDeletingId(book.id)
    try {
      await deleteBook(book.id)
      setBooks((current) => current.filter((item) => item.id !== book.id))
    } catch (deleteError) {
      setError(deleteError.message || 'বইটি মুছে ফেলা যায়নি।')
    } finally {
      setDeletingId('')
    }
  }

  return (
    <div className="mx-auto max-w-[1200px] px-4 py-10">
      {location.state?.notice ? (
        <p
          role="status"
          className="mb-5 rounded-xl bg-[#245C45]/10 px-4 py-3 text-sm text-[#245C45] dark:text-[#8dceb4]"
        >
          {location.state.notice}
        </p>
      ) : null}
      {location.state?.refreshWarning ? (
        <p
          role="alert"
          className="mb-5 rounded-xl bg-amber-50 px-4 py-3 text-sm text-amber-800 dark:bg-amber-950/30 dark:text-amber-200"
        >
          {location.state.refreshWarning}
        </p>
      ) : null}
      <section className="overflow-hidden rounded-3xl border border-[#e6e1d6] bg-white dark:border-[#2c3531] dark:bg-[#1c2420]">
        <div className="bg-[#245C45] px-6 py-7 text-white sm:px-8">
          <p className="text-sm text-white/75">লেখক ড্যাশবোর্ড</p>
          <h1 className="mt-2 text-3xl font-semibold">
            স্বাগতম, {user.penName || user.name}
          </h1>
          <p className="mt-2 text-sm text-white/80">
            আপনার লেখক পরিচিতি ও পাঠক-যাত্রা এক জায়গায়।
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-5 p-6 sm:p-8">
          {user.profileImage ? (
            <img
              src={user.profileImage}
              alt=""
              className="h-24 w-24 rounded-full object-cover ring-4 ring-[#245C45]/10"
            />
          ) : (
            <span className="flex h-24 w-24 items-center justify-center rounded-full bg-[#245C45]/10 text-3xl font-semibold text-[#245C45] dark:text-[#8dceb4]">
              {(user.penName || user.name)?.trim()?.[0] || 'ল'}
            </span>
          )}
          <div>
            <p className="text-sm text-[#5f675f] dark:text-[#c9c2b4]">
              পূর্ণ নাম: {user.name}
            </p>
            <p className="mt-1 text-sm text-[#5f675f] dark:text-[#c9c2b4]">
              ইমেইল: {user.email}
            </p>
            <p className="mt-1 text-sm font-medium text-[#245C45] dark:text-[#8dceb4]">
              লেখক নাম: {user.penName || user.name}
            </p>
          </div>
        </div>
        <div className="border-t border-[#e6e1d6] px-6 py-6 dark:border-[#2c3531] sm:px-8">
          <h2 className="text-lg font-semibold">লেখক পরিচিতি</h2>
          <p className="mt-2 max-w-3xl whitespace-pre-wrap leading-7 text-[#5f675f] dark:text-[#c9c2b4]">
            {user.bio || 'নিবন্ধনের সময় কোনো পরিচিতি যোগ করা হয়নি।'}
          </p>
        </div>
      </section>

      <section className="mt-8">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <h2 className="text-2xl font-semibold">আপনার বই</h2>
            <p className="mt-1 text-sm text-[#5f675f] dark:text-[#c9c2b4]">
              {books.length}টি বই · Published, Pending ও Draft
            </p>
          </div>
          <Link
            to="/writer/books/new"
            className="inline-flex items-center gap-2 rounded-xl bg-[#245C45] px-4 py-2.5 text-sm font-medium text-white hover:bg-[#1b4634]"
          >
            <BookPlus size={18} />
            নতুন বই যোগ করুন · Add New Book
          </Link>
        </div>
        {error ? (
          <p
            role="alert"
            className="mt-4 rounded-xl bg-red-50 px-4 py-3 text-sm text-red-800 dark:bg-red-950/30 dark:text-red-200"
          >
            {error}
          </p>
        ) : null}
        {loadingBooks ? (
          <p className="mt-6 text-sm text-[#5f675f] dark:text-[#c9c2b4]">
            আপনার বই লোড হচ্ছে…
          </p>
        ) : books.length ? (
          <div className="mt-5 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {books.map((book) => (
              <article
                key={book.id}
                className="overflow-hidden rounded-2xl border border-[#e6e1d6] bg-white dark:border-[#2c3531] dark:bg-[#1c2420]"
              >
                <BookCover book={book} className="aspect-[3/2]" />
                <div className="p-4">
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <h3 className="truncate text-lg font-semibold">
                        {book.title}
                      </h3>
                      {book.subtitle ? (
                        <p className="truncate text-sm text-[#5f675f] dark:text-[#c9c2b4]">
                          {book.subtitle}
                        </p>
                      ) : null}
                    </div>
                    <span
                      className={`shrink-0 rounded-full px-2.5 py-1 text-xs font-medium ${bookStatusClass(book.status)}`}
                    >
                      {bookStatusLabel(book.status)}
                    </span>
                  </div>
                  <p className="mt-2 text-sm text-[#5f675f] dark:text-[#c9c2b4]">
                    {book.category} · {book.language || 'বাংলা'}
                  </p>
                  {book.rejectionReason ? (
                    <p className="mt-2 rounded-lg bg-red-50 px-3 py-2 text-xs text-red-800 dark:bg-red-950/30 dark:text-red-200">
                      Rejection reason: {book.rejectionReason}
                    </p>
                  ) : null}
                  <div className="mt-4 flex gap-2">
                    <Link
                      to={`/writer/books/${book.id}/edit`}
                      className="inline-flex flex-1 items-center justify-center gap-2 rounded-xl border border-[#245C45] px-3 py-2 text-sm font-medium text-[#245C45] dark:text-[#8dceb4]"
                    >
                      <Pencil size={15} />
                      সম্পাদনা
                    </Link>
                    <button
                      type="button"
                      onClick={() => void removeBook(book)}
                      disabled={deletingId === book.id}
                      className="inline-flex items-center justify-center gap-2 rounded-xl border border-red-300 px-3 py-2 text-sm font-medium text-red-700 disabled:opacity-50 dark:border-red-900 dark:text-red-300"
                    >
                      <Trash2 size={15} />
                      {deletingId === book.id ? 'মুছছে…' : 'মুছুন'}
                    </button>
                  </div>
                </div>
              </article>
            ))}
          </div>
        ) : (
          <div className="mt-5 rounded-2xl border border-dashed border-[#b8c5bb] bg-white/70 p-6 dark:border-[#45524b] dark:bg-[#1c2420]/70">
            <p className="font-medium">এখনো কোনো বই যোগ করেননি।</p>
            <p className="mt-1 text-sm text-[#5f675f] dark:text-[#c9c2b4]">
              প্রথম বইটি Draft হিসেবে রাখুন অথবা পাঠকের জন্য Publish করুন।
            </p>
          </div>
        )}
      </section>

      <section className="mt-6 grid gap-4 sm:grid-cols-2">
        <Link
          to="/books"
          className="rounded-2xl border border-[#e6e1d6] bg-white p-5 hover:border-[#245C45] dark:border-[#2c3531] dark:bg-[#1c2420]"
        >
          <BookOpen className="text-[#245C45] dark:text-[#8dceb4]" size={22} />
          <h2 className="mt-3 font-semibold">বইয়ের সংগ্রহ দেখুন</h2>
          <p className="mt-1 text-sm text-[#5f675f] dark:text-[#c9c2b4]">
            গ্রন্থনীড়ের বই ও লেখকদের কাজ ঘুরে দেখুন।
          </p>
        </Link>
        <Link
          to="/writers"
          className="rounded-2xl border border-[#e6e1d6] bg-white p-5 hover:border-[#245C45] dark:border-[#2c3531] dark:bg-[#1c2420]"
        >
          <Feather className="text-[#245C45] dark:text-[#8dceb4]" size={22} />
          <h2 className="mt-3 font-semibold">লেখক সম্প্রদায়</h2>
          <p className="mt-1 text-sm text-[#5f675f] dark:text-[#c9c2b4]">
            অন্যান্য লেখকদের পরিচিতি ও বই দেখুন।
          </p>
        </Link>
      </section>
    </div>
  )
}
