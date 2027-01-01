import { Search } from 'lucide-react'
import { useMemo, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { useLibrary } from '../context/LibraryContext'

export default function SearchBar({ initialQuery = '', large = false }) {
  const navigate = useNavigate()
  const { getWriter, searchLibrary } = useLibrary()
  const [query, setQuery] = useState(initialQuery)
  const [open, setOpen] = useState(false)
  const results = useMemo(() => searchLibrary(query), [query, searchLibrary])
  const hasResults = results.books.length > 0 || results.writers.length > 0

  function submit(event) {
    event.preventDefault()
    const term = query.trim()
    setOpen(false)
    navigate(term ? `/books?q=${encodeURIComponent(term)}` : '/books')
  }

  return (
    <form onSubmit={submit} className="relative">
      <label className="sr-only" htmlFor="library-search">
        বই বা লেখক খুঁজুন
      </label>
      <div className="flex items-center gap-2 rounded-2xl border border-[#e6e1d6] bg-white p-2 shadow-sm dark:border-[#2c3531] dark:bg-[#1c2420]">
        <Search
          className="ml-2 shrink-0 text-[#245C45] dark:text-[#8dceb4]"
          size={large ? 22 : 18}
        />
        <input
          id="library-search"
          value={query}
          onChange={(event) => {
            setQuery(event.target.value)
            setOpen(true)
          }}
          onFocus={() => setOpen(true)}
          placeholder="বই বা লেখকের নাম খুঁজুন"
          className={`w-full bg-transparent outline-none placeholder:text-[#8a8478] ${large ? 'px-1 py-3 text-base' : 'px-1 py-2 text-sm'}`}
        />
        <button
          type="submit"
          className="shrink-0 rounded-xl bg-[#245C45] px-4 py-2.5 text-sm font-medium text-white hover:bg-[#1b4634]"
        >
          খুঁজুন
        </button>
      </div>

      {open && query.trim() ? (
        <div className="absolute z-20 mt-2 w-full overflow-hidden rounded-2xl border border-[#e6e1d6] bg-white shadow-lg dark:border-[#2c3531] dark:bg-[#1c2420]">
          {hasResults ? (
            <div className="max-h-80 overflow-auto p-2">
              {results.books.slice(0, 4).map((book) => (
                <Link
                  key={book.id}
                  to={`/books/${book.id}`}
                  onClick={() => setOpen(false)}
                  className="block rounded-xl px-3 py-2 hover:bg-[#FAF9F6] dark:hover:bg-[#121614]"
                >
                  <span className="block font-medium">{book.title}</span>
                  <span className="text-sm text-[#5f675f] dark:text-[#c9c2b4]">
                    বই · {getWriter(book.writerId)?.name}
                  </span>
                </Link>
              ))}
              {results.writers.slice(0, 3).map((writer) => (
                <Link
                  key={writer.id}
                  to={`/writers/${writer.id}`}
                  onClick={() => setOpen(false)}
                  className="block rounded-xl px-3 py-2 hover:bg-[#FAF9F6] dark:hover:bg-[#121614]"
                >
                  <span className="block font-medium">{writer.name}</span>
                  <span className="text-sm text-[#5f675f] dark:text-[#c9c2b4]">
                    লেখক
                  </span>
                </Link>
              ))}
            </div>
          ) : (
            <p className="px-4 py-3 text-sm text-[#5f675f] dark:text-[#c9c2b4]">
              কোনো মিল পাওয়া যায়নি।
            </p>
          )}
        </div>
      ) : null}
    </form>
  )
}
