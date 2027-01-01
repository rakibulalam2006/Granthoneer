import { Link, useParams } from 'react-router-dom'
import BookCard from '../components/BookCard'
import ReportButton from '../components/ReportButton'
import { useLibrary } from '../context/LibraryContext'

export default function WriterDetail() {
  const { id } = useParams()
  const { booksByWriter, getWriter } = useLibrary()
  const writer = getWriter(id)

  if (!writer) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-16">
        <h1 className="text-2xl font-semibold">লেখককে পাওয়া যায়নি</h1>
        <Link
          to="/writers"
          className="mt-4 inline-flex text-[#245C45] underline dark:text-[#8dceb4]"
        >
          সব লেখক দেখুন
        </Link>
      </div>
    )
  }

  const written = booksByWriter(writer.id)

  return (
    <div className="mx-auto max-w-[1200px] px-4 py-10">
      <p className="text-sm text-[#5f675f] dark:text-[#c9c2b4]">
        {writer.years}
      </p>
      <h1 className="mt-2 text-4xl font-semibold">{writer.name}</h1>
      <p className="mt-4 max-w-3xl leading-8">{writer.bio}</p>
      {/^[a-f\d]{24}$/i.test(writer.id) ? (
        <div className="mt-4">
          <ReportButton
            targetType="user"
            targetId={writer.id}
            label="এই লেখককে report করুন"
          />
        </div>
      ) : null}
      <h2 className="mt-10 text-2xl font-semibold">এই লেখকের বই</h2>
      <div className="mt-6 grid grid-cols-2 gap-5 md:grid-cols-3 lg:grid-cols-4">
        {written.map((book) => (
          <BookCard key={book.id} book={book} />
        ))}
      </div>
    </div>
  )
}
