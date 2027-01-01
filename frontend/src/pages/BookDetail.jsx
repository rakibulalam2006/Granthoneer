import { Bookmark, BookOpen } from 'lucide-react'
import { Link, useParams } from 'react-router-dom'
import BookCover from '../components/BookCover'
import ReportButton from '../components/ReportButton'
import ReviewSection from '../components/ReviewSection'
import { useLibrary } from '../context/LibraryContext'

export default function BookDetail() {
  const { id } = useParams()
  const { getBook, getWriter, isBookmarked, toggleBookmark } = useLibrary()
  const book = getBook(id)

  if (!book) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-16">
        <h1 className="text-2xl font-semibold">বইটি পাওয়া যায়নি</h1>
        <Link
          to="/books"
          className="mt-4 inline-flex text-[#245C45] underline dark:text-[#8dceb4]"
        >
          সব বই দেখুন
        </Link>
      </div>
    )
  }

  const writer = getWriter(book.writerId)
  const saved = isBookmarked(book.id)
  const language = book.language || 'বাংলা'

  return (
    <>
      <div className="reader-detail mx-auto grid max-w-[1200px] gap-8 px-4 py-10 lg:grid-cols-[280px_1fr]">
        <BookCover book={book} className="aspect-[3/4] rounded-2xl" />
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <p className="text-sm font-medium text-[#245C45] dark:text-[#8dceb4]">
              {book.category}
            </p>
            <span className="rounded-full border border-[#245C45]/25 px-2.5 py-1 text-xs font-medium text-[#245C45] dark:text-[#8dceb4]">
              {language}
            </span>
          </div>
          <h1 className="mt-2 text-4xl font-semibold">{book.title}</h1>
          {book.subtitle ? (
            <p className="mt-1 text-xl text-[#5f675f] dark:text-[#c9c2b4]">
              {book.subtitle}
            </p>
          ) : null}
          <p className="mt-3 text-lg">
            {writer ? (
              <Link to={`/writers/${writer.id}`} className="hover:underline">
                {writer.name}
              </Link>
            ) : (
              book.writerName
            )}
            <span className="text-[#5f675f] dark:text-[#c9c2b4]">
              {' '}
              · {book.year}
            </span>
          </p>
          <p className="mt-5 max-w-2xl leading-8">{book.summary}</p>
          <div className="mt-6 flex flex-wrap items-center gap-3">
            <Link
              to={`/books/${book.id}/read`}
              className="inline-flex items-center gap-2 rounded-xl bg-[#245C45] px-4 py-2.5 text-sm font-medium text-white hover:bg-[#1b4634]"
            >
              <BookOpen size={16} />
              বই পড়ুন
            </Link>
            <button
              type="button"
              onClick={() => toggleBookmark(book.id)}
              className="inline-flex items-center gap-2 rounded-xl border border-[#245C45] px-4 py-2.5 text-sm font-medium text-[#245C45] dark:text-[#8dceb4]"
            >
              <Bookmark size={16} fill={saved ? 'currentColor' : 'none'} />
              {saved ? 'বুকমার্ক করা আছে' : 'বুকমার্ক'}
            </button>
            <ReportButton
              targetType="book"
              targetId={book.id}
              label="বইটি report করুন"
            />
          </div>
        </div>
      </div>
      <ReviewSection book={book} />
    </>
  )
}
