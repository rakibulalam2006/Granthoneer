import { Link } from 'react-router-dom'
import { useLibrary } from '../context/LibraryContext'

export default function Footer() {
  const { categories } = useLibrary()
  return (
    <footer className="mt-16 border-t border-[#e6e1d6] bg-white dark:border-[#2c3531] dark:bg-[#1c2420]">
      <div className="mx-auto grid max-w-[1200px] gap-8 px-4 py-10 sm:grid-cols-2 lg:grid-cols-4">
        <div>
          <p className="text-lg font-semibold">গ্রন্থনীড়</p>
          <p className="mt-2 text-sm leading-7 text-[#5f675f] dark:text-[#c9c2b4]">
            বাংলা ও English বই প্রকাশ এবং অনলাইনে পড়ার জায়গা।
          </p>
        </div>
        <div>
          <p className="font-medium">পৃষ্ঠা</p>
          <div className="mt-3 flex flex-col gap-2 text-sm">
            <Link to="/" className="hover:text-[#245C45]">
              হোম
            </Link>
            <Link to="/books" className="hover:text-[#245C45]">
              বই
            </Link>
            <Link to="/writers" className="hover:text-[#245C45]">
              লেখক
            </Link>
            <Link to="/register" className="hover:text-[#245C45]">
              নিবন্ধন
            </Link>
          </div>
        </div>
        <div>
          <p className="font-medium">বিভাগ</p>
          <div className="mt-3 flex flex-col gap-2 text-sm">
            {categories.map((category) => (
              <Link
                key={category.name}
                to={`/books?category=${encodeURIComponent(category.name)}`}
                className="hover:text-[#245C45]"
              >
                {category.name}
              </Link>
            ))}
          </div>
        </div>
        <div>
          <p className="font-medium">লেখকদের জন্য</p>
          <p className="mt-3 text-sm leading-7 text-[#5f675f] dark:text-[#c9c2b4]">
            নিজের বই পাঠকের কাছে পৌঁছে দিতে নিবন্ধন করুন।
          </p>
          <Link
            to="/register/writer"
            className="mt-3 inline-flex rounded-xl bg-[#245C45] px-4 py-2 text-sm text-white hover:bg-[#1b4634]"
          >
            যোগ দিন
          </Link>
        </div>
      </div>
      <p className="border-t border-[#e6e1d6] px-4 py-4 text-center text-sm text-[#5f675f] dark:border-[#2c3531] dark:text-[#c9c2b4]">
        © {new Date().getFullYear()} গ্রন্থনীড়
      </p>
    </footer>
  )
}
