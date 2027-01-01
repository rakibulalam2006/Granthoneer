import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { useLibrary } from '../context/LibraryContext'

export default function ReviewSection({ book }) {
  const { user, getBookReviews, saveReview } = useLibrary()
  const [reviews, setReviews] = useState([])
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [rating, setRating] = useState('5')
  const [text, setText] = useState('')
  const [error, setError] = useState('')
  const [success, setSuccess] = useState('')

  useEffect(() => {
    let active = true
    getBookReviews(book.id)
      .then((records) => {
        if (active) setReviews(records)
      })
      .catch((loadError) => {
        if (active) setError(loadError.message || 'Review আনা যায়নি।')
      })
      .finally(() => {
        if (active) setLoading(false)
      })
    return () => {
      active = false
    }
  }, [book.id, getBookReviews])

  async function submit(event) {
    event.preventDefault()
    setError('')
    setSuccess('')
    setSaving(true)
    try {
      await saveReview({ bookId: book.id, rating: Number(rating), text })
      setReviews(await getBookReviews(book.id))
      setText('')
      setSuccess('আপনার review সংরক্ষিত হয়েছে।')
    } catch (submitError) {
      setError(submitError.message || 'Review সংরক্ষণ করা যায়নি।')
    } finally {
      setSaving(false)
    }
  }

  const averageRating = reviews.length
    ? reviews.reduce((total, review) => total + review.rating, 0) /
      reviews.length
    : 0

  return (
    <section className="mx-auto max-w-[1200px] px-4 pb-12">
      <div className="flex flex-wrap items-end justify-between gap-3 border-b border-[#e6e1d6] pb-4 dark:border-[#2c3531]">
        <div>
          <h2 className="text-2xl font-semibold">পাঠকের review</h2>
          <p className="mt-1 text-sm text-[#5f675f] dark:text-[#c9c2b4]">
            {reviews.length}টি review
            {reviews.length ? ` · গড় ${averageRating.toFixed(1)} / 5` : ''}
          </p>
        </div>
      </div>

      {user && user.id !== book.writerId ? (
        <form onSubmit={submit} className="mt-5 max-w-2xl space-y-3">
          <label className="block text-sm font-medium" htmlFor="review-rating">
            Rating
          </label>
          <select
            id="review-rating"
            value={rating}
            onChange={(event) => setRating(event.target.value)}
            className="rounded-xl border border-[#e6e1d6] bg-white px-3 py-2 dark:border-[#2c3531] dark:bg-[#121614]"
          >
            {[5, 4, 3, 2, 1].map((value) => (
              <option key={value} value={value}>
                {value} / 5
              </option>
            ))}
          </select>
          <label className="block text-sm font-medium" htmlFor="review-text">
            আপনার মতামত
          </label>
          <textarea
            id="review-text"
            value={text}
            onChange={(event) => setText(event.target.value)}
            minLength={3}
            maxLength={3000}
            required
            rows={4}
            className="w-full rounded-xl border border-[#e6e1d6] bg-white px-3 py-2 dark:border-[#2c3531] dark:bg-[#121614]"
          />
          {error ? (
            <p role="alert" className="text-sm text-red-700 dark:text-red-300">
              {error}
            </p>
          ) : null}
          {success ? (
            <p
              role="status"
              className="text-sm text-[#245C45] dark:text-[#8dceb4]"
            >
              {success}
            </p>
          ) : null}
          <button
            type="submit"
            disabled={saving}
            className="rounded-xl bg-[#245C45] px-4 py-2.5 text-sm font-medium text-white disabled:opacity-60"
          >
            {saving ? 'সংরক্ষণ হচ্ছে…' : 'Review দিন'}
          </button>
        </form>
      ) : !user ? (
        <p className="mt-5 text-sm text-[#5f675f] dark:text-[#c9c2b4]">
          <Link
            to="/login"
            className="font-medium text-[#245C45] underline dark:text-[#8dceb4]"
          >
            প্রবেশ করুন
          </Link>{' '}
          review দিতে।
        </p>
      ) : null}

      {loading ? (
        <p className="mt-6 text-sm text-[#5f675f] dark:text-[#c9c2b4]">
          Review লোড হচ্ছে…
        </p>
      ) : reviews.length ? (
        <div className="mt-6 grid gap-3 md:grid-cols-2">
          {reviews.map((review) => (
            <article
              key={`${review.userName}-${review.createdAt}`}
              className="rounded-2xl border border-[#e6e1d6] bg-white p-4 dark:border-[#2c3531] dark:bg-[#1c2420]"
            >
              <div className="flex items-center justify-between gap-3">
                <h3 className="font-semibold">{review.userName}</h3>
                <span className="text-sm font-medium text-[#245C45] dark:text-[#8dceb4]">
                  {review.rating} / 5
                </span>
              </div>
              <p className="mt-2 whitespace-pre-wrap text-sm leading-6">
                {review.text}
              </p>
              <time className="mt-3 block text-xs text-[#5f675f] dark:text-[#c9c2b4]">
                {new Date(review.createdAt).toLocaleDateString()}
              </time>
            </article>
          ))}
        </div>
      ) : (
        <p className="mt-6 text-sm text-[#5f675f] dark:text-[#c9c2b4]">
          {error ? 'Review এখন দেখানো যাচ্ছে না।' : 'এখনো কোনো review নেই।'}
        </p>
      )}
    </section>
  )
}
