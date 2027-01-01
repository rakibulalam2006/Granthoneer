import { Outlet } from 'react-router-dom'
import { useLibrary } from '../context/LibraryContext'
import Footer from './Footer'
import Navbar from './Navbar'

export default function Layout() {
  const { authError, authLoading, libraryError, libraryLoading } = useLibrary()

  return (
    <div className="nakshi-background mx-auto flex min-h-screen w-full max-w-[1100px] flex-col text-[#1c1917] dark:text-[#f4f1ea]">
      <Navbar />
      <main className="flex-1">
        {authLoading ? (
          <p className="mx-auto max-w-[1200px] px-4 py-16 text-center">
            Login session যাচাই হচ্ছে…
          </p>
        ) : libraryLoading ? (
          <p className="mx-auto max-w-[1200px] px-4 py-16 text-center">
            লাইব্রেরির বই লোড হচ্ছে…
          </p>
        ) : (
          <>
            {authError ? (
              <p
                role="alert"
                className="mx-auto max-w-[1200px] px-4 pt-6 text-sm text-amber-800 dark:text-amber-200"
              >
                {authError}
              </p>
            ) : null}
            {libraryError ? (
              <p
                role="alert"
                className="mx-auto max-w-[1200px] px-4 pt-6 text-sm text-red-700 dark:text-red-300"
              >
                {libraryError} Backend চালু আছে কি না পরীক্ষা করুন।
              </p>
            ) : null}
            <Outlet />
          </>
        )}
      </main>
      <Footer />
    </div>
  )
}
