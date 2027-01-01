import { useMemo } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import BookCard from '../components/BookCard'
import SearchBar from '../components/SearchBar'
import { useLibrary } from '../context/LibraryContext'

const lists = {
  featured: { title: 'বিশেষ বই', match: (book) => book.featured },
  trending: { title: 'জনপ্রিয় বই', match: (book) => book.trending },
  new: { title: 'নতুন বই', match: (book) => book.isNew },
}

export default function Books() {
  const { books, categories, searchLibrary } = useLibrary()
  const [params] = useSearchParams()
  const query = params.get('q') || ''
  const category = params.get('category') || ''
  const list = params.get('list') || ''
  const language = params.get('language') || ''

  const visible = useMemo(() => {
    let next = query ? searchLibrary(query).books : books
    if (category) next = next.filter((book) => book.category === category)
    if (language)
      next = next.filter((book) => (book.language || 'বাংলা') === language)
    if (lists[list]) next = next.filter(lists[list].match)
    return next
  }, [query, category, list, language, books, searchLibrary])

  const title =
    category || lists[list]?.title || (query ? `“${query}” এর ফল` : 'সব বই')

  return (
    <div className="mx-auto max-w-[1200px] px-4 py-10">
      <h1 className="text-3xl font-semibold">{title}</h1>
      <p className="mt-2 text-sm text-[#5f675f] dark:text-[#c9c2b4]">
        {visible.length}টি বই
      </p>
      <div className="mt-6 max-w-2xl">
        <SearchBar initialQuery={query} />
      </div>
      <div className="mt-4 flex flex-wrap gap-2">
        <Link
          to="/books"
          className={`rounded-full px-3 py-1.5 text-sm ${!category ? 'bg-[#245C45] text-white' : 'bg-white dark:bg-[#1c2420]'}`}
        >
          সব
        </Link>
        {categories.map((item) => (
          <Link
            key={item.name}
            to={`/books?category=${encodeURIComponent(item.name)}`}
            className={`rounded-full px-3 py-1.5 text-sm ${category === item.name ? 'bg-[#245C45] text-white' : 'bg-white dark:bg-[#1c2420]'}`}
          >
            {item.name}
          </Link>
        ))}
      </div>
      <div className="mt-3 flex flex-wrap gap-2" aria-label="বইয়ের ভাষা">
        {[
          ['', 'সব ভাষা'],
          ['বাংলা', 'বাংলা'],
          ['English', 'English'],
        ].map(([value, label]) => (
          <Link
            key={value || 'all'}
            to={`/books?${new URLSearchParams({
              ...(category ? { category } : {}),
              ...(list ? { list } : {}),
              ...(query ? { q: query } : {}),
              ...(value ? { language: value } : {}),
            }).toString()}`}
            className={`rounded-full px-3 py-1.5 text-sm ${language === value ? 'bg-[#245C45] text-white' : 'border border-[#d9d4c8] bg-white dark:border-[#2c3531] dark:bg-[#1c2420]'}`}
          >
            {label}
          </Link>
        ))}
      </div>
      {visible.length ? (
        <div className="mt-8 grid grid-cols-2 gap-5 md:grid-cols-3 lg:grid-cols-4">
          {visible.map((book) => (
            <BookCard key={book.id} book={book} />
          ))}
        </div>
      ) : (
        <p className="mt-10 rounded-2xl bg-white p-6 dark:bg-[#1c2420]">
          এই খোঁজে কোনো বই নেই। অন্য নাম দিয়ে দেখুন।
        </p>
      )}
    </div>
  )
}
