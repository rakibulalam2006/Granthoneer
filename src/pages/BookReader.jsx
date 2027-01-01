import {
  ArrowLeft,
  ChevronLeft,
  ChevronRight,
  List,
  Minus,
  Plus,
  Printer,
} from 'lucide-react'
import { useEffect, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { useLibrary } from '../context/LibraryContext'

export default function BookReader() {
  const { id } = useParams()
  const { getBook, libraryLoading, libraryError } = useLibrary()
  const book = getBook(id)
  const chapters = book?.chapters?.length ? book.chapters : []
  const [activeChapter, setActiveChapter] = useState(0)
  const [fontSize, setFontSize] = useState(18)
  const [chapterMenuOpen, setChapterMenuOpen] = useState(false)

  useEffect(() => {
    setActiveChapter(0)
    setChapterMenuOpen(false)
    window.scrollTo({ top: 0, behavior: 'auto' })
  }, [id])

  useEffect(() => {
    function handleKeyDown(event) {
      if (
        event.target instanceof HTMLInputElement ||
        event.target instanceof HTMLTextAreaElement
      )
        return
      if (event.key === 'ArrowLeft' && activeChapter > 0) {
        setActiveChapter((current) => current - 1)
        window.scrollTo({ top: 0, behavior: 'smooth' })
      }
      if (event.key === 'ArrowRight' && activeChapter < chapters.length - 1) {
        setActiveChapter((current) => current + 1)
        window.scrollTo({ top: 0, behavior: 'smooth' })
      }
    }

    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [activeChapter, chapters.length])

  function openChapter(index) {
    setActiveChapter(index)
    setChapterMenuOpen(false)
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }

  if (libraryLoading) {
    return (
      <p className="mx-auto max-w-3xl px-4 py-16 text-center">বই লোড হচ্ছে…</p>
    )
  }

  if (!book) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-16">
        <h1 className="text-2xl font-semibold">
          {libraryError ? 'বইটি লোড করা যায়নি' : 'বইটি পাওয়া যায়নি'}
        </h1>
        <Link
          to="/books"
          className="mt-4 inline-flex items-center gap-2 text-[#245C45] underline dark:text-[#8dceb4]"
        >
          <ArrowLeft size={16} />
          সব বই দেখুন
        </Link>
      </div>
    )
  }

  const content = chapters.length
    ? chapters[activeChapter].content
    : book.preview
  const title = chapters.length ? chapters[activeChapter].title : 'পাঠের নমুনা'

  return (
    <main className="book-reader min-h-screen bg-[#e8e3d8] text-[#1c1917] dark:bg-[#171412] dark:text-[#f4f1ea]">
      <header className="reader-topbar">
        <Link
          to={`/books/${book.id}`}
          className="reader-back-button"
          aria-label="বইয়ের বিস্তারিত পেজে ফিরুন"
        >
          <ArrowLeft size={18} />
          <span>বইয়ের তথ্য</span>
        </Link>
        <div className="min-w-0 text-center">
          <p className="truncate text-sm font-semibold">{book.title}</p>
          {chapters.length ? (
            <p className="text-xs text-[#777266] dark:text-[#b8b1a4]">
              অধ্যায় {activeChapter + 1} / {chapters.length}
            </p>
          ) : null}
        </div>
        <div className="flex items-center justify-end gap-1">
          {chapters.length ? (
            <button
              type="button"
              aria-expanded={chapterMenuOpen}
              onClick={() => setChapterMenuOpen((open) => !open)}
              className="reader-icon-button"
              aria-label="অধ্যায় তালিকা"
            >
              <List size={17} />
            </button>
          ) : null}
          <button
            type="button"
            aria-label="অক্ষর ছোট করুন"
            onClick={() => setFontSize((size) => Math.max(15, size - 1))}
            className="reader-icon-button"
          >
            <Minus size={15} />
          </button>
          <button
            type="button"
            aria-label="অক্ষর বড় করুন"
            onClick={() => setFontSize((size) => Math.min(24, size + 1))}
            className="reader-icon-button"
          >
            <Plus size={15} />
          </button>
          <button
            type="button"
            onClick={() => window.print()}
            className="reader-icon-button"
            aria-label="PDF হিসেবে সংরক্ষণ বা মুদ্রণ"
          >
            <Printer size={17} />
          </button>
        </div>
      </header>

      <div className="reader-workspace">
        {chapterMenuOpen ? (
          <nav
            className="reader-chapter-menu reader-chapter-menu-fixed"
            aria-label="বইয়ের অধ্যায়"
          >
            {chapters.map((chapter, index) => (
              <button
                type="button"
                key={`${chapter.title}-${index}`}
                onClick={() => openChapter(index)}
                className={`reader-chapter-link ${index === activeChapter ? 'reader-chapter-link-active' : ''}`}
              >
                <span>{index + 1}</span>
                <span>{chapter.title}</span>
              </button>
            ))}
          </nav>
        ) : null}

        <article className="reader-page">
          <header className="mb-8 border-b border-[#d8cfc0] pb-5 text-center dark:border-[#3a4540]">
            <p className="text-xs font-semibold uppercase tracking-[0.18em] text-[#245C45] dark:text-[#8dceb4]">
              {chapters.length ? `অধ্যায় ${activeChapter + 1}` : 'Granthoneer'}
            </p>
            <h1 className="mt-2 text-2xl font-semibold">{title}</h1>
          </header>
          <div
            className="reader-text whitespace-pre-wrap"
            style={{ fontSize: `${fontSize}px` }}
          >
            {content}
          </div>
          {chapters.length ? (
            <footer className="mt-10 border-t border-[#d8cfc0] pt-4 text-center text-xs text-[#777266] dark:border-[#3a4540] dark:text-[#b8b1a4]">
              {activeChapter + 1}
            </footer>
          ) : null}
        </article>

        {chapters.length ? (
          <nav className="reader-navigation" aria-label="অধ্যায় নেভিগেশন">
            <button
              type="button"
              disabled={activeChapter === 0}
              onClick={() => openChapter(activeChapter - 1)}
              className="reader-nav-button"
            >
              <ChevronLeft size={18} />
              পূর্ববর্তী
            </button>
            <span className="text-xs text-[#777266] dark:text-[#b8b1a4]">
              ← → কিবোর্ড নেভিগেশন
            </span>
            <button
              type="button"
              disabled={activeChapter === chapters.length - 1}
              onClick={() => openChapter(activeChapter + 1)}
              className="reader-nav-button"
            >
              পরবর্তী
              <ChevronRight size={18} />
            </button>
          </nav>
        ) : null}
      </div>
    </main>
  )
}
