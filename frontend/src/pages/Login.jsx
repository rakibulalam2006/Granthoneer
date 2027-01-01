import { useEffect, useRef, useState } from 'react'
import {
  Link,
  Navigate,
  useLocation,
  useNavigate,
  useSearchParams,
} from 'react-router-dom'
import { toast } from 'react-toastify'
import TextField from '../components/TextField'
import { useLibrary } from '../context/LibraryContext'

export default function Login() {
  const { authLoading, user, login, googleLogin } = useLibrary()
  const location = useLocation()
  const navigate = useNavigate()
  const googleButtonRef = useRef(null)
  const googleCallbackRef = useRef(null)
  const [searchParams] = useSearchParams()
  const authNoticeShown = useRef(false)
  const requestedLocation = location.state?.from
  const destination =
    typeof requestedLocation?.pathname === 'string' &&
    requestedLocation.pathname.startsWith('/') &&
    !requestedLocation.pathname.startsWith('//')
      ? `${requestedLocation.pathname}${requestedLocation.search || ''}${requestedLocation.hash || ''}`
      : '/'
  const [form, setForm] = useState(() => ({
    email: searchParams.get('email') || '',
    password: '',
  }))
  const [error, setError] = useState('')
  const googleClientId = import.meta.env.VITE_GOOGLE_CLIENT_ID

  useEffect(() => {
    googleCallbackRef.current = async (credential) => {
      setError('')
      try {
        await googleLogin(credential)
        navigate(destination, { replace: true })
      } catch (err) {
        setError(err.message)
      }
    }
    return () => {
      googleCallbackRef.current = null
    }
  }, [googleLogin, navigate, destination])

  useEffect(() => {
    if (!googleClientId || !googleButtonRef.current) return undefined

    function initializeGoogleSignIn() {
      if (!window.google?.accounts?.id || !googleButtonRef.current) return
      window.google.accounts.id.initialize({
        client_id: googleClientId,
        callback: ({ credential }) => {
          if (credential) googleCallbackRef.current?.(credential)
        },
      })
      window.google.accounts.id.renderButton(googleButtonRef.current, {
        theme: 'outline',
        size: 'large',
        text: 'continue_with',
        shape: 'rectangular',
        width: 320,
      })
    }

    const script = document.createElement('script')
    script.src = 'https://accounts.google.com/gsi/client'
    script.async = true
    script.defer = true
    script.onload = initializeGoogleSignIn
    script.onerror = () => setError('Google sign-in চালু করা যায়নি।')
    document.head.appendChild(script)

    return () => {
      script.onload = null
      script.onerror = null
      script.remove()
    }
  }, [googleClientId])

  useEffect(() => {
    if (
      authLoading ||
      user ||
      !location.state?.showLoginToast ||
      authNoticeShown.current
    ) {
      return
    }

    authNoticeShown.current = true
    toast.info('এই পেজটি দেখতে আগে আপনার অ্যাকাউন্টে লগইন করুন।')
  }, [authLoading, location.state, user])

  if (user) return <Navigate to={destination} replace />

  function update(event) {
    setForm((current) => ({
      ...current,
      [event.target.name]: event.target.value,
    }))
  }

  async function submit(event) {
    event.preventDefault()
    setError('')
    if (!form.email.includes('@') || form.password.length < 6) {
      setError('সঠিক ইমেইল দিন এবং পাসওয়ার্ড অন্তত ৬ অক্ষরের করুন।')
      return
    }
    try {
      await login(form)
      navigate(destination, { replace: true })
    } catch (err) {
      setError(err.message)
    }
  }

  return (
    <div className="mx-auto max-w-md px-4 py-12">
      <form
        onSubmit={submit}
        className="space-y-4 rounded-3xl border border-[#e6e1d6] bg-white p-6 dark:border-[#2c3531] dark:bg-[#1c2420]"
      >
        <h1 className="text-2xl font-semibold">প্রবেশ</h1>
        <p className="text-sm leading-7 text-[#5f675f] dark:text-[#c9c2b4]">
          আপনার নিবন্ধিত ইমেইল ও পাসওয়ার্ড দিয়ে প্রবেশ করুন।
        </p>
        <TextField
          label="ইমেইল"
          name="email"
          type="email"
          value={form.email}
          onChange={update}
          required
        />
        <TextField
          label="পাসওয়ার্ড"
          name="password"
          type="password"
          value={form.password}
          onChange={update}
          required
        />
        {error ? (
          <p className="text-sm text-red-700 dark:text-red-300">{error}</p>
        ) : null}
        <button
          type="submit"
          className="w-full rounded-xl bg-[#245C45] py-3 text-sm font-medium text-white hover:bg-[#1b4634]"
        >
          প্রবেশ করুন
        </button>
        <div className="flex items-center gap-3 text-xs text-[#5f675f] dark:text-[#c9c2b4]">
          <span className="h-px flex-1 bg-[#e6e1d6] dark:bg-[#2c3531]" />
          <span>অথবা</span>
          <span className="h-px flex-1 bg-[#e6e1d6] dark:bg-[#2c3531]" />
        </div>
        {googleClientId ? (
          <div
            ref={googleButtonRef}
            className="flex justify-center"
            aria-label="Continue with Google"
          />
        ) : (
          <button
            type="button"
            onClick={() =>
              setError('Google sign-in চালু করতে VITE_GOOGLE_CLIENT_ID সেট করুন।')
            }
            className="w-full rounded-xl border border-[#e6e1d6] py-3 text-sm font-medium hover:bg-[#f8f7f3] dark:border-[#2c3531] dark:hover:bg-[#242d28]"
          >
            Continue with Google
          </button>
        )}
        <p className="text-sm">
          অ্যাকাউন্ট নেই?{' '}
          <Link
            to="/register"
            className="font-medium text-[#245C45] dark:text-[#8dceb4]"
          >
            নিবন্ধন
          </Link>
        </p>
      </form>
    </div>
  )
}
