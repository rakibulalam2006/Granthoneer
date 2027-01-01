import { Link } from 'react-router-dom'

export default function SectionHeading({
  eyebrow,
  title,
  to,
  actionLabel = 'সব দেখুন',
}) {
  return (
    <div className="mb-6 flex items-end justify-between gap-4">
      <div>
        {eyebrow ? (
          <p className="mb-1 text-sm font-medium text-[#245C45] dark:text-[#8dceb4]">
            {eyebrow}
          </p>
        ) : null}
        <h2 className="text-2xl font-semibold tracking-tight sm:text-3xl">
          {title}
        </h2>
      </div>
      {to ? (
        <Link
          to={to}
          className="shrink-0 text-sm font-medium text-[#245C45] hover:underline dark:text-[#8dceb4]"
        >
          {actionLabel}
        </Link>
      ) : null}
    </div>
  )
}
