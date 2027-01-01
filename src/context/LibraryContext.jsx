import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react'
import { createAdminApi } from '../lib/adminApi'

const LibraryContext = createContext(null)
const BOOKMARK_KEY = 'granthoneer-bookmarks'
const SESSION_KEY = 'granthoneer-session'
const TOKEN_KEY = 'granthoneer-token'
const API_BASE_URL =
  import.meta.env.VITE_API_BASE_URL || 'http://localhost:3000'
const SESSION_TOKEN_PATTERN =
  /^(?:[a-f\d]{64}|[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+)$/i

function readJson(key, fallback) {
  try {
    const raw = localStorage.getItem(key)
    return raw ? JSON.parse(raw) : fallback
  } catch {
    return fallback
  }
}

function readStoredSession() {
  const saved = readJson(SESSION_KEY, null)
  if (saved?.user?.id && SESSION_TOKEN_PATTERN.test(saved.token || ''))
    return saved

  const legacyToken = localStorage.getItem(TOKEN_KEY)
  if (saved?.id && SESSION_TOKEN_PATTERN.test(legacyToken || ''))
    return { user: saved, token: legacyToken }
  return null
}

async function requestAuth(endpoint, payload) {
  const response = await fetch(`${API_BASE_URL}/api/auth/${endpoint}`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  })
  const contentType = response.headers.get('content-type') || ''
  if (!contentType.includes('application/json')) {
    if (response.status === 404) {
      throw new Error(
        'অ্যাকাউন্ট API পাওয়া যায়নি। server ফোল্ডার থেকে নতুন backend চালু করুন।'
      )
    }
    throw new Error('সার্ভার থেকে সঠিক JSON উত্তর পাওয়া যায়নি।')
  }
  const result = await response.json()
  if (!response.ok) {
    const error = new Error(
      result.message || 'সার্ভারের অনুরোধটি সম্পন্ন করা যায়নি।'
    )
    error.status = response.status
    throw error
  }
  if (
    endpoint === 'register/request-otp' ||
    endpoint === 'register/resend-otp'
  ) {
    return result
  }
  if (!result.user?.id || !SESSION_TOKEN_PATTERN.test(result.token || '')) {
    throw new Error('সার্ভার থেকে সঠিক login session পাওয়া যায়নি।')
  }
  return result
}

async function requestApi(endpoint, token, options = {}) {
  const headers = { ...options.headers, Authorization: `Bearer ${token}` }
  if (options.body && !(options.body instanceof FormData)) {
    headers['Content-Type'] = 'application/json'
  }
  const response = await fetch(`${API_BASE_URL}${endpoint}`, {
    ...options,
    headers,
  })
  const contentType = response.headers.get('content-type') || ''
  if (!contentType.includes('application/json')) {
    const error = new Error('সার্ভার থেকে সঠিক JSON উত্তর পাওয়া যায়নি।')
    error.status = response.status
    throw error
  }
  const result = await response.json()
  if (!response.ok) {
    const error = new Error(
      result.message || 'সার্ভারের অনুরোধটি সম্পন্ন করা যায়নি।'
    )
    error.status = response.status
    throw error
  }
  return result
}

async function requestSession(token) {
  const result = await requestApi('/api/auth/session', token)
  if (!result.user) {
    throw new Error('সার্ভার থেকে সঠিক login session পাওয়া যায়নি।')
  }
  return result.user
}

function withCoverImage(book) {
  return {
    ...book,
    image: book.image?.startsWith('/uploads/')
      ? `${API_BASE_URL}${book.image}`
      : book.image,
  }
}

async function fetchLibrary() {
  const response = await fetch(`${API_BASE_URL}/api/library`)
  const result = await response.json()
  if (!response.ok) {
    throw new Error(result.message || 'লাইব্রেরির তথ্য আনা যায়নি।')
  }
  if (
    !Array.isArray(result.books) ||
    !Array.isArray(result.writers) ||
    !Array.isArray(result.categories)
  ) {
    throw new Error('সার্ভার থেকে লাইব্রেরির তথ্য সঠিকভাবে পাওয়া যায়নি।')
  }
  return { ...result, books: result.books.map(withCoverImage) }
}

export function LibraryProvider({ children }) {
  const [bookmarks, setBookmarks] = useState(() => readJson(BOOKMARK_KEY, []))
  const [session, setSession] = useState(readStoredSession)
  const user = session?.user || null
  const token = session?.token || ''
  const [authLoading, setAuthLoading] = useState(Boolean(token))
  const [authError, setAuthError] = useState('')
  const [library, setLibrary] = useState({
    books: [],
    writers: [],
    categories: [],
  })
  const [libraryLoading, setLibraryLoading] = useState(true)
  const [libraryError, setLibraryError] = useState('')
  const initialToken = useRef(token)

  useEffect(() => {
    if (!initialToken.current) return undefined
    let active = true
    requestSession(initialToken.current)
      .then((verifiedUser) => {
        if (active)
          setSession((current) =>
            current ? { ...current, user: verifiedUser } : null
          )
      })
      .catch((error) => {
        if (!active) return
        if (error.status === 401) {
          setSession(null)
          setAuthError('')
        } else {
          setAuthError(error.message || 'Login session যাচাই করা যায়নি।')
        }
      })
      .finally(() => {
        if (active) setAuthLoading(false)
      })
    return () => {
      active = false
    }
  }, [])

  useEffect(() => {
    let active = true

    async function loadLibrary() {
      try {
        const result = await fetchLibrary()
        if (active) setLibrary(result)
      } catch (error) {
        if (active)
          setLibraryError(
            error.message || 'লাইব্রেরি সার্ভারের সাথে সংযোগ করা যায়নি।'
          )
      } finally {
        if (active) setLibraryLoading(false)
      }
    }

    loadLibrary()
    return () => {
      active = false
    }
  }, [])

  useEffect(() => {
    localStorage.setItem(BOOKMARK_KEY, JSON.stringify(bookmarks))
  }, [bookmarks])

  useEffect(() => {
    if (session) localStorage.setItem(SESSION_KEY, JSON.stringify(session))
    else localStorage.removeItem(SESSION_KEY)
    localStorage.removeItem(TOKEN_KEY)
  }, [session])

  const authenticatedRequest = useCallback(
    async (endpoint, options) => {
      try {
        return await requestApi(endpoint, token, options)
      } catch (error) {
        if (error.status === 401) setSession(null)
        throw error
      }
    },
    [token]
  )
  const adminApi = useMemo(
    () => createAdminApi(authenticatedRequest),
    [authenticatedRequest]
  )

  const value = useMemo(
    () => ({
      ...library,
      libraryLoading,
      libraryError,
      authLoading,
      authError,
      bookmarks,
      user,
      adminApi,
      getWriter: (id) => library.writers.find((writer) => writer.id === id),
      getBook: (id) => library.books.find((book) => book.id === id),
      booksByWriter: (writerId) =>
        library.books.filter((book) => book.writerId === writerId),
      countByCategory: (name) =>
        library.books.filter((book) => book.category === name).length,
      refreshLibrary: async () => {
        const result = await fetchLibrary()
        setLibrary(result)
        setLibraryError('')
      },
      getWriterBooks: async () => {
        const result = await authenticatedRequest('/api/books/mine')
        return result.books.map(withCoverImage)
      },
      saveBook: async (book, id) => {
        const result = await authenticatedRequest(
          id ? `/api/books/${encodeURIComponent(id)}` : '/api/books',
          {
            method: id ? 'PATCH' : 'POST',
            body: JSON.stringify(book),
          }
        )
        return withCoverImage(result.book)
      },
      uploadBookCover: async (file) => {
        const formData = new FormData()
        formData.append('cover', file)
        const result = await authenticatedRequest('/api/books/cover', {
          method: 'POST',
          body: formData,
        })
        return { ...result, previewUrl: `${API_BASE_URL}${result.coverUrl}` }
      },
      deleteBook: async (id) => {
        await authenticatedRequest(`/api/books/${encodeURIComponent(id)}`, {
          method: 'DELETE',
        })
      },
      getBookReviews: async (bookId) => {
        const response = await fetch(
          `${API_BASE_URL}/api/reviews?bookId=${encodeURIComponent(bookId)}`
        )
        const result = await response.json()
        if (!response.ok) {
          throw new Error(result.message || 'Review আনা যায়নি।')
        }
        return result.reviews
      },
      saveReview: async (review) =>
        authenticatedRequest('/api/reviews', {
          method: 'POST',
          body: JSON.stringify(review),
        }),
      reportContent: async (report) =>
        authenticatedRequest('/api/reviews/reports', {
          method: 'POST',
          body: JSON.stringify(report),
        }),
      changePassword: async (passwords) =>
        authenticatedRequest('/api/auth/password', {
          method: 'PATCH',
          body: JSON.stringify(passwords),
        }),
      searchLibrary: (query) => {
        const term = query.trim().toLowerCase()
        if (!term) return { books: [], writers: [] }
        const matchingWriters = library.writers.filter((writer) =>
          writer.name.toLowerCase().includes(term)
        )
        return {
          books: library.books.filter((book) => {
            const writer = library.writers.find(
              (item) => item.id === book.writerId
            )
            return (
              book.title.toLowerCase().includes(term) ||
              book.category.toLowerCase().includes(term) ||
              (book.language || 'বাংলা').toLowerCase().includes(term) ||
              (book.summary || '').toLowerCase().includes(term) ||
              writer?.name.toLowerCase().includes(term)
            )
          }),
          writers: matchingWriters,
        }
      },
      isBookmarked: (id) => bookmarks.includes(id),
      toggleBookmark: (id) => {
        setBookmarks((current) =>
          current.includes(id)
            ? current.filter((item) => item !== id)
            : [...current, id]
        )
      },
      requestRegistrationOtp: async ({
        name,
        email,
        password,
        role = 'reader',
        penName = '',
        bio = '',
        profileImage = '',
      }) => {
        return requestAuth(
          'register/request-otp',
          {
            name,
            email,
            password,
            role,
            penName,
            bio,
            profileImage,
          }
        )
      },
      resendRegistrationOtp: async ({
        name,
        email,
        password,
        role = 'reader',
        penName = '',
        bio = '',
        profileImage = '',
      }) =>
        requestAuth('register/resend-otp', {
          name,
          email,
          password,
          role,
          penName,
          bio,
          profileImage,
        }),
      completeRegistration: async ({ email, code }) => {
        const { user: registeredUser, token: sessionToken } = await requestAuth(
          'register/verify-otp',
          { email, code }
        )
        setSession({ user: registeredUser, token: sessionToken })
        setAuthError('')
      },
      login: async ({ email, password }) => {
        const { user: authenticatedUser, token: sessionToken } =
          await requestAuth('login', { email, password })
        setSession({ user: authenticatedUser, token: sessionToken })
        setAuthError('')
      },
      googleLogin: async (credential) => {
        const { user: authenticatedUser, token: sessionToken } =
          await requestAuth('google', { credential })
        setSession({ user: authenticatedUser, token: sessionToken })
        setAuthError('')
      },
      logout: async () => {
        try {
          if (token)
            await authenticatedRequest('/api/auth/logout', { method: 'POST' })
        } finally {
          setSession(null)
          setAuthError('')
        }
      },
    }),
    [
      bookmarks,
      user,
      adminApi,
      token,
      library,
      libraryLoading,
      libraryError,
      authLoading,
      authError,
      authenticatedRequest,
    ]
  )

  return (
    <LibraryContext.Provider value={value}>{children}</LibraryContext.Provider>
  )
}

export function useLibrary() {
  const value = useContext(LibraryContext)
  if (!value) throw new Error('useLibrary must be used inside LibraryProvider')
  return value
}
