import { Bookmark, BookOpen } from 'lucide-react'
import { Link } from 'react-router-dom'
import { useLibrary } from '../context/LibraryContext'
import BookCover from './BookCover'

export default function BookCard({ book }) {
  const { getWriter, isBookmarked, toggleBookmark } = useLibrary()
  const writer = getWriter(book.writerId)
  const saved = isBookmarked(book.id)

  return (
    <article className="flex h-full flex-col overflow-hidden rounded-2xl border border-[#e6e1d6] bg-white shadow-sm transition hover:-translate-y-0.5 hover:shadow-md dark:border-[#2c3531] dark:bg-[#1c2420]">
      <Link to={`/books/${book.id}`} aria-label={`${book.title} বিস্তারিত`}>
        <BookCover book={book} className="aspect-[3/4]" />
      </Link>
      <div className="flex flex-1 flex-col gap-3 p-4">
        <div>
          <h3 className="text-lg font-semibold leading-snug">
            <Link
              to={`/books/${book.id}`}
              className="hover:text-[#245C45] dark:hover:text-[#8dceb4]"
            >
              {book.title}
            </Link>
          </h3>
          <p className="mt-1 text-sm text-[#5f675f] dark:text-[#c9c2b4]">
            <Link
              to={`/writers/${writer.id}`}
              className="hover:text-[#245C45] dark:hover:text-[#8dceb4]"
            >
              {writer.name}
            </Link>
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <p className="w-fit rounded-full bg-[#245C45]/10 px-2.5 py-1 text-xs font-medium text-[#245C45] dark:bg-[#8dceb4]/15 dark:text-[#8dceb4]">
            {book.category}
          </p>
          {book.language === 'English' && (
            <p className="w-fit rounded-full border border-[#245C45]/20 px-2.5 py-1 text-xs font-medium text-[#245C45] dark:text-[#8dceb4]">
              English
            </p>
          )}
        </div>
        <div className="mt-auto flex items-center gap-2">
          <Link
            to={`/books/${book.id}#reader`}
            className="inline-flex flex-1 items-center justify-center gap-2 rounded-xl bg-[#245C45] px-3 py-2.5 text-sm font-medium text-white hover:bg-[#1b4634]"
          >
            <BookOpen size={16} />
            বই পড়ুন
          </Link>
          <button
            type="button"
            aria-pressed={saved}
            aria-label={
              saved
                ? `${book.title} বুকমার্ক সরান`
                : `${book.title} বুকমার্ক করুন`
            }
            onClick={() => toggleBookmark(book.id)}
            className={`inline-flex h-10 w-10 items-center justify-center rounded-xl border ${
              saved
                ? 'border-[#245C45] bg-[#245C45] text-white'
                : 'border-[#e6e1d6] text-[#245C45] hover:bg-[#245C45]/5 dark:border-[#2c3531] dark:text-[#8dceb4]'
            }`}
          >
            <Bookmark size={16} fill={saved ? 'currentColor' : 'none'} />
          </button>
        </div>
      </div>
    </article>
  )
}
