import {
  ArrowDown,
  ArrowLeft,
  ArrowUp,
  ImagePlus,
  LoaderCircle,
  Plus,
  Trash2,
} from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import { Link, Navigate, useNavigate, useParams } from 'react-router-dom'
import { useLibrary } from '../context/LibraryContext'

const emptyChapter = () => ({ title: '', content: '' })

const inputClass =
  'w-full rounded-xl border border-[#e6e1d6] bg-white px-3 py-2.5 outline-none ring-[#245C45] focus:ring-2 dark:border-[#2c3531] dark:bg-[#121614]'
const panelClass =
  'rounded-2xl border border-[#e6e1d6] bg-white p-5 dark:border-[#2c3531] dark:bg-[#1c2420] sm:p-6'

export default function AddBook() {
  const { id } = useParams()
  const navigate = useNavigate()
  const formRef = useRef(null)
  const {
    user,
    categories,
    getWriterBooks,
    saveBook,
    uploadBookCover,
    refreshLibrary,
  } = useLibrary()
  const [form, setForm] = useState({
    title: '',
    subtitle: '',
    description: '',
    category: '',
    language: 'বাংলা',
    coverUrl: '',
    tags: '',
    chapters: [emptyChapter()],
  })
  const [coverPreview, setCoverPreview] = useState('')
  const [loadingBook, setLoadingBook] = useState(Boolean(id))
  const [saving, setSaving] = useState(false)
  const [uploading, setUploading] = useState(false)
  const [error, setError] = useState('')
  const [success, setSuccess] = useState('')

  useEffect(() => {
    if (!id) return undefined
    let active = true
    getWriterBooks()
      .then((books) => {
        const book = books.find((item) => item.id === id)
        if (!active) return
        if (!book) {
          setError('আপনার বইটি পাওয়া যায়নি।')
          return
        }
        setForm({
          title: book.title || '',
          subtitle: book.subtitle || '',
          description: book.description || book.summary || '',
          category: book.category || '',
          language: book.language || 'বাংলা',
          coverUrl: book.coverUrl || '',
          tags: (book.tags || []).join(', '),
          chapters: book.chapters?.length ? book.chapters : [emptyChapter()],
        })
        setCoverPreview(book.image || '')
      })
      .catch((loadError) => {
        if (active) setError(loadError.message || 'বইয়ের তথ্য আনা যায়নি।')
      })
      .finally(() => {
        if (active) setLoadingBook(false)
      })
    return () => {
      active = false
    }
  }, [getWriterBooks, id])

  if (!user) return <Navigate to="/login" replace />
  if (user.role === 'admin') return <Navigate to="/admin" replace />
  if (user.role !== 'writer') return <Navigate to="/reader/dashboard" replace />

  function update(event) {
    setForm((current) => ({
      ...current,
      [event.target.name]: event.target.value,
    }))
  }

  function updateChapter(index, field, value) {
    setForm((current) => ({
      ...current,
      chapters: current.chapters.map((chapter, chapterIndex) =>
        chapterIndex === index ? { ...chapter, [field]: value } : chapter
      ),
    }))
  }

  function moveChapter(index, offset) {
    setForm((current) => {
      const target = index + offset
      if (target < 0 || target >= current.chapters.length) return current
      const chapters = [...current.chapters]
      ;[chapters[index], chapters[target]] = [chapters[target], chapters[index]]
      return { ...current, chapters }
    })
  }

  async function handleCoverChange(event) {
    const file = event.target.files?.[0]
    if (!file) return
    setError('')
    if (!['image/png', 'image/jpeg', 'image/webp'].includes(file.type)) {
      setError('PNG, JPEG অথবা WebP প্রচ্ছদ ছবি বেছে নিন।')
      return
    }
    if (file.size > 5 * 1024 * 1024) {
      setError('প্রচ্ছদের ছবি সর্বোচ্চ ৫ MB হতে পারে।')
      return
    }

    setUploading(true)
    try {
      const uploaded = await uploadBookCover(file)
      setForm((current) => ({ ...current, coverUrl: uploaded.coverUrl }))
      setCoverPreview(uploaded.previewUrl)
      setSuccess('প্রচ্ছদের ছবি আপলোড হয়েছে।')
    } catch (uploadError) {
      setError(uploadError.message || 'প্রচ্ছদের ছবি আপলোড করা যায়নি।')
    } finally {
      setUploading(false)
      event.target.value = ''
    }
  }

  async function submit(status) {
    setError('')
    setSuccess('')
    const requiredFields = [
      [form.title.trim(), 'বইয়ের নাম দিন।'],
      [form.description.trim(), 'বইয়ের বিবরণ লিখুন।'],
      [form.category, 'বইয়ের বিভাগ বেছে নিন।'],
    ]
    const missingField = requiredFields.find(([value]) => !value)?.[1]
    const incompleteChapter = form.chapters.some(
      (chapter) => !chapter.title.trim() || !chapter.content.trim()
    )
    if (missingField || incompleteChapter) {
      setError(missingField || 'প্রতিটি অধ্যায়ের শিরোনাম ও লেখা পূরণ করুন।')
      formRef.current?.reportValidity()
      return
    }

    setSaving(true)
    try {
      await saveBook(
        {
          title: form.title,
          subtitle: form.subtitle,
          description: form.description,
          category: form.category,
          language: form.language,
          coverUrl: form.coverUrl,
          tags: form.tags
            .split(',')
            .map((tag) => tag.trim())
            .filter(Boolean),
          chapters: form.chapters,
          status,
        },
        id
      )
      const notice = id
        ? 'বইয়ের পরিবর্তন সংরক্ষিত হয়েছে।'
        : status === 'published'
          ? 'বইটি Admin approval-এর জন্য পাঠানো হয়েছে।'
          : 'বইটি Draft হিসেবে সংরক্ষিত হয়েছে।'
      let refreshWarning = ''
      try {
        await refreshLibrary()
      } catch (refreshError) {
        refreshWarning = `বইটি সংরক্ষিত হয়েছে, তবে লাইব্রেরি refresh করা যায়নি: ${refreshError.message}`
      }
      navigate('/writer/dashboard', {
        replace: true,
        state: { notice, refreshWarning },
      })
    } catch (saveError) {
      setError(saveError.message || 'বইটি সংরক্ষণ করা যায়নি।')
    } finally {
      setSaving(false)
    }
  }

  if (loadingBook) {
    return (
      <p className="mx-auto max-w-[1200px] px-4 py-16 text-center">
        বইয়ের তথ্য লোড হচ্ছে…
      </p>
    )
  }

  return (
    <div className="mx-auto max-w-[960px] px-4 py-10">
      <Link
        to="/writer/dashboard"
        className="inline-flex items-center gap-2 text-sm font-medium text-[#245C45] dark:text-[#8dceb4]"
      >
        <ArrowLeft size={16} />
        লেখক ড্যাশবোর্ড
      </Link>
      <header className="mb-7 mt-5">
        <p className="text-sm font-medium text-[#245C45] dark:text-[#8dceb4]">
          লেখক প্রকাশনা
        </p>
        <h1 className="mt-2 text-3xl font-semibold">
          {id ? 'বই সম্পাদনা · Edit Book' : 'নতুন বই যোগ করুন · Add New Book'}
        </h1>
        <p className="mt-2 text-sm text-[#5f675f] dark:text-[#c9c2b4]">
          বইয়ের তথ্য ও অধ্যায় যোগ করুন। Publish request Admin approve করলে
          বইটি সবার জন্য প্রকাশিত হবে।
        </p>
      </header>

      <form
        ref={formRef}
        onSubmit={(event) => event.preventDefault()}
        className="space-y-5"
      >
        <section className={panelClass}>
          <h2 className="text-lg font-semibold">বইয়ের তথ্য</h2>
          <div className="mt-5 grid gap-4 sm:grid-cols-2">
            <label className="block">
              <span className="mb-1.5 block text-sm font-medium">
                বইয়ের নাম *
              </span>
              <input
                name="title"
                value={form.title}
                onChange={update}
                maxLength={200}
                required
                className={inputClass}
              />
            </label>
            <label className="block">
              <span className="mb-1.5 block text-sm font-medium">
                উপশিরোনাম
              </span>
              <input
                name="subtitle"
                value={form.subtitle}
                onChange={update}
                maxLength={300}
                className={inputClass}
              />
            </label>
            <label className="block">
              <span className="mb-1.5 block text-sm font-medium">বিভাগ *</span>
              <select
                name="category"
                value={form.category}
                onChange={update}
                required
                className={inputClass}
              >
                <option value="">বিভাগ বেছে নিন</option>
                {categories.map((category) => (
                  <option key={category.name} value={category.name}>
                    {category.name}
                  </option>
                ))}
              </select>
            </label>
            <label className="block">
              <span className="mb-1.5 block text-sm font-medium">
                বইয়ের ভাষা
              </span>
              <select
                name="language"
                value={form.language}
                onChange={update}
                className={inputClass}
              >
                <option value="বাংলা">বাংলা</option>
                <option value="English">English</option>
              </select>
            </label>
            <label className="block sm:col-span-2">
              <span className="mb-1.5 block text-sm font-medium">
                বইয়ের বিবরণ *
              </span>
              <textarea
                name="description"
                value={form.description}
                onChange={update}
                rows={4}
                maxLength={5000}
                required
                className={`${inputClass} resize-y`}
              />
            </label>
            <label className="block sm:col-span-2">
              <span className="mb-1.5 block text-sm font-medium">লেখক</span>
              <input
                value={user.penName || user.name}
                readOnly
                className={`${inputClass} opacity-75`}
              />
            </label>
            <div className="sm:col-span-2">
              <span className="mb-1.5 block text-sm font-medium">
                প্রচ্ছদের ছবি (PNG, JPEG বা WebP; সর্বোচ্চ ৫ MB)
              </span>
              <label className="flex cursor-pointer flex-wrap items-center gap-3 rounded-xl border border-dashed border-[#b8c5bb] p-4 hover:border-[#245C45] dark:border-[#45524b]">
                <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-[#245C45]/10 text-[#245C45] dark:text-[#8dceb4]">
                  {uploading ? (
                    <LoaderCircle className="animate-spin" size={20} />
                  ) : (
                    <ImagePlus size={20} />
                  )}
                </span>
                <span className="text-sm">
                  {uploading ? 'ছবি আপলোড হচ্ছে…' : 'ছবি বেছে নিন'}
                </span>
                <input
                  type="file"
                  accept="image/png,image/jpeg,image/webp"
                  onChange={handleCoverChange}
                  disabled={uploading}
                  className="sr-only"
                />
              </label>
              {coverPreview ? (
                <img
                  src={coverPreview}
                  alt="বইয়ের প্রচ্ছদের preview"
                  className="mt-4 h-48 rounded-xl object-cover"
                />
              ) : null}
            </div>
            <label className="block sm:col-span-2">
              <span className="mb-1.5 block text-sm font-medium">
                Tags (কমা দিয়ে আলাদা করুন)
              </span>
              <input
                name="tags"
                value={form.tags}
                onChange={update}
                placeholder="যেমন: প্রেম, ইতিহাস, গল্প"
                className={inputClass}
              />
            </label>
          </div>
        </section>

        <section className={panelClass}>
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="text-lg font-semibold">অধ্যায়সমূহ *</h2>
              <p className="mt-1 text-sm text-[#5f675f] dark:text-[#c9c2b4]">
                প্রতিটি অধ্যায়ের শিরোনাম ও লেখা পূরণ করুন।
              </p>
            </div>
            <button
              type="button"
              onClick={() =>
                setForm((current) => ({
                  ...current,
                  chapters: [...current.chapters, emptyChapter()],
                }))
              }
              className="inline-flex items-center gap-2 rounded-xl border border-[#245C45] px-3 py-2 text-sm font-medium text-[#245C45] dark:text-[#8dceb4]"
            >
              <Plus size={16} />
              অধ্যায় যোগ করুন
            </button>
          </div>
          <div className="mt-5 space-y-4">
            {form.chapters.map((chapter, index) => (
              <article
                key={index}
                className="rounded-xl border border-[#e6e1d6] p-4 dark:border-[#2c3531]"
              >
                <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
                  <h3 className="font-medium">অধ্যায় {index + 1}</h3>
                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      aria-label="অধ্যায় উপরে নিন"
                      disabled={index === 0}
                      onClick={() => moveChapter(index, -1)}
                      className="rounded-lg p-2 hover:bg-[#245C45]/10 disabled:opacity-40"
                    >
                      <ArrowUp size={17} />
                    </button>
                    <button
                      type="button"
                      aria-label="অধ্যায় নিচে নিন"
                      disabled={index === form.chapters.length - 1}
                      onClick={() => moveChapter(index, 1)}
                      className="rounded-lg p-2 hover:bg-[#245C45]/10 disabled:opacity-40"
                    >
                      <ArrowDown size={17} />
                    </button>
                    <button
                      type="button"
                      aria-label={`অধ্যায় ${index + 1} মুছুন`}
                      disabled={form.chapters.length === 1}
                      onClick={() =>
                        setForm((current) => ({
                          ...current,
                          chapters: current.chapters.filter(
                            (_, chapterIndex) => chapterIndex !== index
                          ),
                        }))
                      }
                      className="rounded-lg p-2 text-red-700 hover:bg-red-50 disabled:opacity-40 dark:text-red-300 dark:hover:bg-red-950/30"
                    >
                      <Trash2 size={17} />
                    </button>
                  </div>
                </div>
                <label className="mb-4 block">
                  <span className="mb-1.5 block text-sm font-medium">
                    অধ্যায়ের শিরোনাম *
                  </span>
                  <input
                    value={chapter.title}
                    onChange={(event) =>
                      updateChapter(index, 'title', event.target.value)
                    }
                    maxLength={200}
                    required
                    className={inputClass}
                  />
                </label>
                <label className="block">
                  <span className="mb-1.5 block text-sm font-medium">
                    অধ্যায়ের লেখা *
                  </span>
                  <textarea
                    value={chapter.content}
                    onChange={(event) =>
                      updateChapter(index, 'content', event.target.value)
                    }
                    rows={8}
                    maxLength={100000}
                    required
                    className={`${inputClass} resize-y`}
                  />
                </label>
              </article>
            ))}
          </div>
        </section>

        {error ? (
          <p
            role="alert"
            className="rounded-xl bg-red-50 px-4 py-3 text-sm text-red-800 dark:bg-red-950/30 dark:text-red-200"
          >
            {error}
          </p>
        ) : null}
        {success ? (
          <p
            role="status"
            className="rounded-xl bg-[#245C45]/10 px-4 py-3 text-sm text-[#245C45] dark:text-[#8dceb4]"
          >
            {success}
          </p>
        ) : null}

        <div className="flex flex-wrap justify-end gap-3">
          <button
            type="button"
            onClick={() => navigate('/writer/dashboard')}
            disabled={saving || uploading}
            className="rounded-xl border border-[#d9d4c8] px-4 py-2.5 text-sm font-medium dark:border-[#45524b]"
          >
            বাতিল · Cancel
          </button>
          <button
            type="button"
            onClick={() => void submit('draft')}
            disabled={saving || uploading}
            className="rounded-xl border border-[#245C45] px-4 py-2.5 text-sm font-medium text-[#245C45] disabled:opacity-60 dark:text-[#8dceb4]"
          >
            {saving ? (
              <LoaderCircle className="inline animate-spin" size={16} />
            ) : null}{' '}
            Draft হিসেবে সংরক্ষণ · Save as Draft
          </button>
          <button
            type="button"
            onClick={() => void submit('published')}
            disabled={saving || uploading}
            className="rounded-xl bg-[#245C45] px-5 py-2.5 text-sm font-medium text-white hover:bg-[#1b4634] disabled:opacity-60"
          >
            {saving ? (
              <LoaderCircle className="mr-1 inline animate-spin" size={16} />
            ) : null}{' '}
            Review-এর জন্য পাঠান · Submit for Review
          </button>
        </div>
      </form>
    </div>
  )
}
