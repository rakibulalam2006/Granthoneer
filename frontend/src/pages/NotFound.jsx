import { Link } from 'react-router-dom'

export default function NotFound() {
  return (
    <div className="mx-auto max-w-xl px-4 py-20 text-center">
      <h1 className="text-3xl font-semibold">পৃষ্ঠাটি নেই</h1>
      <p className="mt-3 text-[#5f675f] dark:text-[#c9c2b4]">
        এই ঠিকানায় কিছু রাখা হয়নি।
      </p>
      <Link
        to="/"
        className="mt-6 inline-flex rounded-xl bg-[#245C45] px-4 py-2.5 text-sm text-white"
      >
        হোমে ফিরুন
      </Link>
    </div>
  )
}
