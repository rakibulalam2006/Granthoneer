import { BookOpen, Feather } from 'lucide-react'
import { Link, Navigate } from 'react-router-dom'
import { useLibrary } from '../context/LibraryContext'

export default function Register() {
  const { user } = useLibrary()

  if (user) return <Navigate to="/" replace />

  return (
    <div className="mx-auto max-w-4xl px-4 py-12">
      <div className="text-center">
        <h1 className="text-3xl font-semibold">কীভাবে যুক্ত হতে চান?</h1>
        <p className="mt-3 text-sm text-[#5f675f] dark:text-[#c9c2b4]">
          আপনার ব্যবহার অনুযায়ী এক ধরনের অ্যাকাউন্ট বেছে নিন।
        </p>
      </div>
      <div className="mt-8 grid gap-5 sm:grid-cols-2">
        <Link
          to="/register/reader"
          className="rounded-3xl border border-[#e6e1d6] bg-white p-6 hover:border-[#245C45] dark:border-[#2c3531] dark:bg-[#1c2420]"
        >
          <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-[#245C45]/10 text-[#245C45] dark:text-[#8dceb4]">
            <BookOpen size={22} />
          </span>
          <h2 className="mt-5 text-xl font-semibold">পাঠক নিবন্ধন</h2>
          <p className="mt-2 leading-7 text-[#5f675f] dark:text-[#c9c2b4]">
            বই খুঁজুন, পড়ুন এবং প্রিয় বইগুলো বুকমার্ক করুন।
          </p>
          <span className="mt-5 inline-block text-sm font-medium text-[#245C45] dark:text-[#8dceb4]">
            পাঠক হিসেবে যোগ দিন →
          </span>
        </Link>
        <Link
          to="/register/writer"
          className="rounded-3xl border border-[#e6e1d6] bg-white p-6 hover:border-[#245C45] dark:border-[#2c3531] dark:bg-[#1c2420]"
        >
          <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-[#245C45]/10 text-[#245C45] dark:text-[#8dceb4]">
            <Feather size={22} />
          </span>
          <h2 className="mt-5 text-xl font-semibold">লেখক নিবন্ধন</h2>
          <p className="mt-2 leading-7 text-[#5f675f] dark:text-[#c9c2b4]">
            লেখক পরিচয়, জীবনী এবং নিজের বই প্রকাশের প্রস্তুতি নিন।
          </p>
          <span className="mt-5 inline-block text-sm font-medium text-[#245C45] dark:text-[#8dceb4]">
            লেখক হিসেবে যোগ দিন →
          </span>
        </Link>
      </div>
      <p className="mt-6 text-center text-sm">
        আগে থেকে অ্যাকাউন্ট আছে?{' '}
        <Link
          to="/login"
          className="font-medium text-[#245C45] dark:text-[#8dceb4]"
        >
          প্রবেশ
        </Link>
      </p>
    </div>
  )
}
