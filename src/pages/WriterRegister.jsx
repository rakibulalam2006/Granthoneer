import { useState } from 'react'
import { Link, Navigate, useNavigate } from 'react-router-dom'
import { toast } from 'react-toastify'
import ProfileImageField from '../components/ProfileImageField'
import TextField from '../components/TextField'
import { useLibrary } from '../context/LibraryContext'

export default function WriterRegister() {
  const {
    user,
    requestRegistrationOtp,
    resendRegistrationOtp,
    completeRegistration,
  } = useLibrary()
  const navigate = useNavigate()
  const [form, setForm] = useState({
    name: '',
    penName: '',
    email: '',
    password: '',
    confirm: '',
    bio: '',
    profileImage: '',
  })
  const [error, setError] = useState('')
  const [accountExists, setAccountExists] = useState(false)
  const [otpSent, setOtpSent] = useState(false)
  const [code, setCode] = useState('')
  const [submitting, setSubmitting] = useState(false)

  if (user) return <Navigate to="/" replace />

  function update(event) {
    setForm((current) => ({
      ...current,
      [event.target.name]: event.target.value,
    }))
  }

  async function submit(event) {
    event.preventDefault()
    setError('')
    setAccountExists(false)
    if (otpSent) {
      setSubmitting(true)
      try {
        await completeRegistration({ email: form.email, code })
        navigate('/')
      } catch (err) {
        setError(err.message)
      } finally {
        setSubmitting(false)
      }
      return
    }
    if (form.name.trim().length < 2) {
      setError('নাম অন্তত ২ অক্ষরের হতে হবে।')
      return
    }
    if (form.penName.trim().length < 2) {
      setError('লেখক নাম অন্তত ২ অক্ষরের হতে হবে।')
      return
    }
    if (!form.email.includes('@')) {
      setError('সঠিক ইমেইল দিন।')
      return
    }
    if (form.password.length < 6) {
      setError('পাসওয়ার্ড অন্তত ৬ অক্ষরের হতে হবে।')
      return
    }
    if (form.password !== form.confirm) {
      setError('পাসওয়ার্ড দুটি এক নয়।')
      return
    }
    try {
      setSubmitting(true)
      await requestRegistrationOtp({ ...form, role: 'writer' })
      setOtpSent(true)
    } catch (err) {
      setError(err.message)
      setAccountExists(err.status === 409)
    } finally {
      setSubmitting(false)
    }
  }

  async function resendCode() {
    setError('')
    setSubmitting(true)
    try {
      await resendRegistrationOtp({ ...form, role: 'writer' })
      toast.success('নতুন যাচাইকরণ কোড পাঠানো হয়েছে।')
    } catch (err) {
      setError(err.message)
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <div className="mx-auto max-w-md px-4 py-12">
      <form
        onSubmit={submit}
        className="space-y-4 rounded-3xl border border-[#e6e1d6] bg-white p-6 dark:border-[#2c3531] dark:bg-[#1c2420]"
      >
        <p className="text-sm font-medium text-[#245C45] dark:text-[#8dceb4]">
          লেখক অ্যাকাউন্ট
        </p>
        <h1 className="text-2xl font-semibold">লেখক নিবন্ধন</h1>
        <p className="text-sm leading-7 text-[#5f675f] dark:text-[#c9c2b4]">
          সাহিত্যিক পরিচয় এবং বই প্রকাশের জন্য আপনার তথ্য দিন।
        </p>
        {otpSent ? (
          <>
            <p className="text-sm leading-7 text-[#5f675f] dark:text-[#c9c2b4]">
              {form.email} ঠিকানায় পাঠানো ৬ সংখ্যার কোডটি লিখুন।
            </p>
            <TextField
              label="ইমেইল OTP"
              name="code"
              value={code}
              onChange={(event) =>
                setCode(event.target.value.replace(/\D/g, '').slice(0, 6))
              }
              inputMode="numeric"
              autoComplete="one-time-code"
              maxLength={6}
              required
            />
            <button
              type="button"
              disabled={submitting}
              onClick={resendCode}
              className="text-sm font-medium text-[#245C45] underline dark:text-[#8dceb4]"
            >
              আবার কোড পাঠান
            </button>
            <button
              type="button"
              onClick={() => {
                setOtpSent(false)
                setCode('')
                setError('')
              }}
              className="text-sm text-[#5f675f] underline dark:text-[#c9c2b4]"
            >
              নিবন্ধনের তথ্য পরিবর্তন করুন
            </button>
          </>
        ) : (
          <>
            <ProfileImageField
              value={form.profileImage}
              onChange={(profileImage) =>
                setForm((current) => ({ ...current, profileImage }))
              }
            />
            <TextField
              label="পূর্ণ নাম"
              name="name"
              value={form.name}
              onChange={update}
              required
            />
            <TextField
              label="লেখক নাম"
              name="penName"
              value={form.penName}
              onChange={update}
              required
            />
            <TextField
              label="ইমেইল"
              name="email"
              type="email"
              value={form.email}
              onChange={update}
              required
            />
            <label className="block">
              <span className="mb-1.5 block text-sm font-medium">
                সংক্ষিপ্ত পরিচিতি
              </span>
              <textarea
                name="bio"
                value={form.bio}
                onChange={update}
                rows={4}
                className="w-full resize-none rounded-xl border border-[#e6e1d6] bg-white px-3 py-2.5 outline-none ring-[#245C45] focus:ring-2 dark:border-[#2c3531] dark:bg-[#121614]"
                placeholder="আপনার লেখা বা সাহিত্যকর্মের সম্পর্কে লিখুন"
              />
            </label>
            <TextField
              label="পাসওয়ার্ড"
              name="password"
              type="password"
              value={form.password}
              onChange={update}
              required
            />
            <TextField
              label="পাসওয়ার্ড আবার"
              name="confirm"
              type="password"
              value={form.confirm}
              onChange={update}
              required
            />
          </>
        )}
        {error ? (
          <p role="alert" className="text-sm text-red-700 dark:text-red-300">
            {error}
          </p>
        ) : null}
        {accountExists ? (
          <Link
            to={`/login?email=${encodeURIComponent(form.email.trim())}`}
            className="inline-flex text-sm font-medium text-[#245C45] underline dark:text-[#8dceb4]"
          >
            এই ইমেইল দিয়ে প্রবেশ করুন
          </Link>
        ) : null}
        <button
          type="submit"
          disabled={submitting}
          className="w-full rounded-xl bg-[#245C45] py-3 text-sm font-medium text-white hover:bg-[#1b4634]"
        >
          {submitting
            ? 'অপেক্ষা করুন...'
            : otpSent
              ? 'OTP যাচাই করে নিবন্ধন করুন'
              : 'ইমেইলে OTP পাঠান'}
        </button>
        {!otpSent ? (
          <p className="text-sm">
            পাঠক অ্যাকাউন্ট তৈরি করবেন?{' '}
            <Link
              to="/register/reader"
              className="font-medium text-[#245C45] dark:text-[#8dceb4]"
            >
              এখানে যান
            </Link>
          </p>
        ) : null}
      </form>
    </div>
  )
}
