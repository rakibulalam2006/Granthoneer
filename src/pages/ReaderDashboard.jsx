import { Link, Navigate } from 'react-router-dom'
import BookCard from '../components/BookCard'
import { useLibrary } from '../context/LibraryContext'

export default function ReaderDashboard() {
  const { user, bookmarks, books } = useLibrary()

  if (!user) return <Navigate to="/login" replace />
  if (user.role === 'admin') return <Navigate to="/admin" replace />
  if (user.role === 'writer') return <Navigate to="/writer/dashboard" replace />

  const savedBooks = books.filter((book) => bookmarks.includes(book.id))

  return (
    <div className="mx-auto max-w-[1200px] px-4 py-10">
      <section className="rounded-3xl border border-[#e6e1d6] bg-white p-6 dark:border-[#2c3531] dark:bg-[#1c2420] sm:p-8">
        <p className="text-sm font-medium text-[#245C45] dark:text-[#8dceb4]">
          পাঠক ড্যাশবোর্ড
        </p>
        <div className="mt-4 flex flex-wrap items-center gap-5">
          {user.profileImage ? (
            <img
              src={user.profileImage}
              alt=""
              className="h-20 w-20 rounded-full object-cover"
            />
          ) : (
            <span className="flex h-20 w-20 items-center justify-center rounded-full bg-[#245C45]/10 text-2xl font-semibold text-[#245C45] dark:text-[#8dceb4]">
              {user.name?.trim()?.[0] || 'প'}
            </span>
          )}
          <div>
            <h1 className="text-3xl font-semibold">{user.name}</h1>
            <p className="mt-1 text-sm text-[#5f675f] dark:text-[#c9c2b4]">
              {user.email}
            </p>
          </div>
        </div>
      </section>

      <section className="mt-10">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <h2 className="text-2xl font-semibold">আপনার বুকমার্ক</h2>
            <p className="mt-1 text-sm text-[#5f675f] dark:text-[#c9c2b4]">
              {savedBooks.length}টি বই সংরক্ষিত
            </p>
          </div>
          <Link
            to="/books"
            className="text-sm font-medium text-[#245C45] dark:text-[#8dceb4]"
          >
            আরও বই খুঁজুন →
          </Link>
        </div>
        {savedBooks.length ? (
          <div className="mt-6 grid grid-cols-2 gap-5 md:grid-cols-3 lg:grid-cols-4">
            {savedBooks.map((book) => (
              <BookCard key={book.id} book={book} />
            ))}
          </div>
        ) : (
          <div className="mt-6 rounded-2xl border border-dashed border-[#b8c5bb] bg-white/70 p-6 dark:border-[#45524b] dark:bg-[#1c2420]/70">
            <p className="font-medium">এখনো কোনো বই বুকমার্ক করেননি।</p>
            <p className="mt-1 text-sm text-[#5f675f] dark:text-[#c9c2b4]">
              পছন্দের বইয়ের বুকমার্ক বোতামে চাপ দিলে সেটি এখানে পাবেন।
            </p>
            <Link
              to="/books"
              className="mt-4 inline-flex rounded-xl bg-[#245C45] px-4 py-2 text-sm font-medium text-white hover:bg-[#1b4634]"
            >
              বই দেখুন
            </Link>
          </div>
        )}
      </section>
    </div>
  )
}
