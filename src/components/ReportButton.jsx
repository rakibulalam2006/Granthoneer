import { useState } from 'react'
import { Link } from 'react-router-dom'
import { useLibrary } from '../context/LibraryContext'

export default function ReportButton({ targetType, targetId, label }) {
  const { user, reportContent } = useLibrary()
  const [open, setOpen] = useState(false)
  const [reason, setReason] = useState('')
  const [error, setError] = useState('')
  const [success, setSuccess] = useState('')
  const [saving, setSaving] = useState(false)

  async function submit(event) {
    event.preventDefault()
    setError('')
    setSuccess('')
    setSaving(true)
    try {
      const result = await reportContent({ targetType, targetId, reason })
      setReason('')
      setSuccess(result.message)
      setOpen(false)
    } catch (submitError) {
      setError(submitError.message || 'Report জমা দেওয়া যায়নি।')
    } finally {
      setSaving(false)
    }
  }

  return (
    <div>
      {user ? (
        <button
          type="button"
          onClick={() => {
            setOpen((current) => !current)
            setError('')
          }}
          className="text-sm font-medium text-red-700 underline dark:text-red-300"
        >
          {open ? 'Report বাতিল' : label}
        </button>
      ) : (
        <Link
          to="/login"
          className="text-sm font-medium text-red-700 underline dark:text-red-300"
        >
          Report করতে প্রবেশ করুন
        </Link>
      )}
      {success ? (
        <p
          role="status"
          className="mt-2 text-sm text-[#245C45] dark:text-[#8dceb4]"
        >
          {success}
        </p>
      ) : null}
      {open ? (
        <form onSubmit={submit} className="mt-3 space-y-2">
          <label
            className="block text-sm font-medium"
            htmlFor={`report-${targetId}`}
          >
            Report-এর কারণ
          </label>
          <textarea
            id={`report-${targetId}`}
            value={reason}
            onChange={(event) => setReason(event.target.value)}
            minLength={5}
            maxLength={2000}
            required
            rows={3}
            className="w-full rounded-xl border border-[#e6e1d6] bg-white px-3 py-2 text-sm dark:border-[#2c3531] dark:bg-[#121614]"
          />
          {error ? (
            <p role="alert" className="text-sm text-red-700 dark:text-red-300">
              {error}
            </p>
          ) : null}
          <button
            type="submit"
            disabled={saving}
            className="rounded-lg bg-red-700 px-3 py-2 text-sm font-medium text-white disabled:opacity-60"
          >
            {saving ? 'জমা হচ্ছে…' : 'Report জমা দিন'}
          </button>
        </form>
      ) : null}
    </div>
  )
}
