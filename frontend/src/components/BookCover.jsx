export default function BookCover({ book, className = '' }) {
  return (
    <div
      className={`relative overflow-hidden ${className}`}
      style={{
        background: `linear-gradient(165deg, ${book.cover.from}, ${book.cover.to})`,
      }}
    >
      {book.image && (
        <img
          src={book.image}
          alt={`${book.title} বইয়ের প্রচ্ছদ`}
          className="absolute inset-0 h-full w-full object-cover"
          loading="lazy"
          onError={(event) => {
            event.currentTarget.hidden = true
          }}
        />
      )}
      <div className="absolute inset-0 bg-gradient-to-t from-black/55 via-black/5 to-black/10" />
      <div className="absolute inset-y-0 left-0 w-2.5 bg-black/25" />
      <div className="absolute right-4 top-4 h-16 w-16 rounded-full border border-white/20" />
      <div className="relative flex h-full flex-col justify-between p-4 text-[#FAF9F6]">
        <p className="text-xs font-medium tracking-wide text-white/75">
          {book.category}
        </p>
        <div>
          <p className="text-lg font-semibold leading-snug">{book.title}</p>
          <p className="mt-2 text-xs text-white/70">{book.year}</p>
        </div>
      </div>
    </div>
  )
}
