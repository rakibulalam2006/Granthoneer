import { Link } from 'react-router-dom'

const tones = ['#245C45', '#1d4e63', '#6e3048', '#6a5424', '#3f4f68', '#5c3d6e']

export default function WriterCard({ writer }) {
  const tone = tones[writer.name.length % tones.length]

  return (
    <article className="flex h-full flex-col rounded-2xl border border-[#e6e1d6] bg-white p-5 shadow-sm dark:border-[#2c3531] dark:bg-[#1c2420]">
      <div
        className="flex h-14 w-14 items-center justify-center rounded-full text-xl font-semibold text-white"
        style={{ backgroundColor: tone }}
        aria-hidden="true"
      >
        {writer.name.slice(0, 1)}
      </div>
      <h3 className="mt-4 text-lg font-semibold">
        <Link
          to={`/writers/${writer.id}`}
          className="hover:text-[#245C45] dark:hover:text-[#8dceb4]"
        >
          {writer.name}
        </Link>
      </h3>
      <p className="mt-1 text-sm text-[#5f675f] dark:text-[#c9c2b4]">
        {writer.years}
      </p>
      <p className="mt-3 flex-1 text-sm leading-7 text-[#3d4540] dark:text-[#ddd6c8]">
        {writer.bio}
      </p>
      <Link
        to={`/writers/${writer.id}`}
        className="mt-4 inline-flex text-sm font-medium text-[#245C45] hover:underline dark:text-[#8dceb4]"
      >
        লেখকের বই দেখুন
      </Link>
    </article>
  )
}
