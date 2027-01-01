import { Link } from 'react-router-dom'
import BookCard from '../components/BookCard'
import SearchBar from '../components/SearchBar'
import SectionHeading from '../components/SectionHeading'
import WriterCard from '../components/WriterCard'
import { useLibrary } from '../context/LibraryContext'

const bookGrid = 'grid grid-cols-2 gap-5 md:grid-cols-3 lg:grid-cols-4'

export default function Home() {
  const { books, categories, writers, countByCategory } = useLibrary()
  const featured = books.filter((book) => book.featured).slice(0, 4)
  const trending = books.filter((book) => book.trending).slice(0, 4)
  const arrivals = books.filter((book) => book.isNew).slice(0, 4)
  const featuredWriters = writers
    .filter((writer) => writer.featured)
    .slice(0, 4)

  return (
    <div>
      <section className="mx-auto max-w-[1200px] px-4 py-12 sm:py-16">
        <p className="text-sm font-medium text-[#245C45] dark:text-[#8dceb4]">
          বাংলা ও English বইয়ের ঘর
        </p>
        <h1 className="mt-3 max-w-3xl text-4xl font-semibold leading-tight sm:text-5xl">
          বইয়ের পাতায় খুঁজে নিন নিজের পৃথিবী।
        </h1>
        <p className="mt-4 max-w-2xl text-base leading-8 text-[#5f675f] dark:text-[#c9c2b4]">
          গ্রন্থনীড়ে বাংলা ও English উপন্যাস, কবিতা ও গল্প পড়ুন। লেখক ও বিভাগ
          ধরে খুঁজে নিন নিজের পরের বই।
        </p>
        <div className="mt-8 max-w-2xl">
          <SearchBar large />
        </div>
        <dl className="mt-8 grid max-w-xl grid-cols-3 gap-3">
          {[
            ['বই', books.length],
            ['লেখক', writers.length],
            ['বিভাগ', categories.length],
          ].map(([label, value]) => (
            <div
              key={label}
              className="rounded-2xl border border-[#e6e1d6] bg-white px-4 py-3 dark:border-[#2c3531] dark:bg-[#1c2420]"
            >
              <dt className="text-sm text-[#5f675f] dark:text-[#c9c2b4]">
                {label}
              </dt>
              <dd className="text-2xl font-semibold">{value}</dd>
            </div>
          ))}
        </dl>
      </section>

      <section className="mx-auto max-w-[1200px] px-4 py-8">
        <SectionHeading
          eyebrow="নির্বাচিত"
          title="বিশেষ বই"
          to="/books?list=featured"
        />
        <div className={bookGrid}>
          {featured.map((book) => (
            <BookCard key={book.id} book={book} />
          ))}
        </div>
      </section>

      <section className="mx-auto max-w-[1200px] px-4 py-8">
        <SectionHeading
          eyebrow="বিভাগ"
          title="বইয়ের ধরন"
          to="/books"
          actionLabel="সব বই"
        />
        <div className="grid grid-cols-2 gap-4 md:grid-cols-3 lg:grid-cols-5">
          {categories.map((category) => (
            <Link
              key={category.name}
              to={`/books?category=${encodeURIComponent(category.name)}`}
              className="rounded-2xl border border-[#e6e1d6] bg-white p-4 hover:border-[#245C45] dark:border-[#2c3531] dark:bg-[#1c2420]"
            >
              <p className="text-lg font-semibold">{category.name}</p>
              <p className="mt-1 text-sm text-[#5f675f] dark:text-[#c9c2b4]">
                {category.description}
              </p>
              <p className="mt-3 text-sm font-medium text-[#245C45] dark:text-[#8dceb4]">
                {countByCategory(category.name)}টি বই
              </p>
            </Link>
          ))}
        </div>
      </section>

      <section className="mx-auto max-w-[1200px] px-4 py-8">
        <SectionHeading
          eyebrow="এখন পড়ছেন"
          title="জনপ্রিয় বই"
          to="/books?list=trending"
        />
        <div className={bookGrid}>
          {trending.map((book) => (
            <BookCard key={book.id} book={book} />
          ))}
        </div>
      </section>

      <section className="mx-auto max-w-[1200px] px-4 py-8">
        <SectionHeading eyebrow="নতুন" title="নতুন বই" to="/books?list=new" />
        <div className={bookGrid}>
          {arrivals.map((book) => (
            <BookCard key={book.id} book={book} />
          ))}
        </div>
      </section>
      <section className="mx-auto max-w-[1200px] px-4 py-8">
        <SectionHeading
          eyebrow="লেখক"
          title="নির্বাচিত লেখক"
          to="/writers"
          actionLabel="সব লেখক"
        />
        <div className="grid grid-cols-2 gap-5 md:grid-cols-3 lg:grid-cols-4">
          {featuredWriters.map((writer) => (
            <WriterCard key={writer.id} writer={writer} />
          ))}
        </div>
      </section>
      <section className="mx-auto max-w-[1200px] px-4 py-8">
        <div className="rounded-3xl bg-[#245C45] px-6 py-10 text-white sm:px-10">
          <h2 className="text-3xl font-semibold">আপনিও লেখক?</h2>
          <p className="mt-3 max-w-2xl leading-8 text-white/85">
            গ্রন্থনীড়ে নিজের বই পাঠকের সামনে আনুন। নিবন্ধন করুন, তারপর লেখক
            হিসেবে যোগ দিন।
          </p>
          <Link
            to="/register/writer"
            className="mt-6 inline-flex rounded-xl bg-white px-5 py-3 text-sm font-medium text-[#245C45] hover:bg-[#FAF9F6]"
          >
            লেখক হিসেবে যোগ দিন
          </Link>
        </div>
      </section>
    </div>
  )
}
