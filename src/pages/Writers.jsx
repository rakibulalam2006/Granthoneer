import WriterCard from '../components/WriterCard'
import { useLibrary } from '../context/LibraryContext'

export default function Writers() {
  const { writers } = useLibrary()
  return (
    <div className="mx-auto max-w-[1200px] px-4 py-10">
      <h1 className="text-3xl font-semibold">লেখক</h1>
      <p className="mt-2 text-sm text-[#5f675f] dark:text-[#c9c2b4]">
        গ্রন্থনীড়ের নমুনা লেখকতালিকা।
      </p>
      <div className="mt-8 grid grid-cols-2 gap-5 md:grid-cols-3 lg:grid-cols-3">
        {writers.map((writer) => (
          <WriterCard key={writer.id} writer={writer} />
        ))}
      </div>
    </div>
  )
}
