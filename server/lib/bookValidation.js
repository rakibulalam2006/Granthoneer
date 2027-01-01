export class BookValidationError extends Error {
  constructor(message) {
    super(message)
    this.name = 'BookValidationError'
  }
}

function requireText(value, label, maximum) {
  if (
    typeof value !== 'string' ||
    !value.trim() ||
    value.trim().length > maximum
  ) {
    throw new BookValidationError(
      `${label} খালি রাখা যাবে না এবং ${maximum} অক্ষরের মধ্যে হতে হবে।`
    )
  }
  return value.trim()
}

export function normalizeBookInput(body, categoryNames) {
  if (!body || typeof body !== 'object' || Array.isArray(body)) {
    throw new BookValidationError('বইয়ের তথ্য সঠিক নয়।')
  }

  const title = requireText(body.title, 'বইয়ের নাম', 200)
  const description = requireText(body.description, 'বইয়ের বিবরণ', 5000)
  const category = requireText(body.category, 'বিভাগ', 100)
  if (!categoryNames.includes(category)) {
    throw new BookValidationError('তালিকা থেকে সঠিক বিভাগ বেছে নিন।')
  }

  const language = body.language || 'বাংলা'
  if (language !== 'বাংলা' && language !== 'English') {
    throw new BookValidationError('বইয়ের ভাষা বাংলা অথবা English হতে হবে।')
  }
  const subtitle = body.subtitle === undefined ? '' : body.subtitle
  if (typeof subtitle !== 'string' || subtitle.length > 300) {
    throw new BookValidationError('উপশিরোনাম সর্বোচ্চ ৩০০ অক্ষরের হতে পারে।')
  }

  if (
    !Array.isArray(body.chapters) ||
    body.chapters.length < 1 ||
    body.chapters.length > 100
  ) {
    throw new BookValidationError(
      'অন্তত একটি এবং সর্বোচ্চ ১০০টি অধ্যায় যোগ করুন।'
    )
  }
  const chapters = body.chapters.map((chapter, index) => {
    if (!chapter || typeof chapter !== 'object') {
      throw new BookValidationError(
        `${index + 1} নম্বর অধ্যায়ের তথ্য সঠিক নয়।`
      )
    }
    return {
      title: requireText(
        chapter.title,
        `${index + 1} নম্বর অধ্যায়ের শিরোনাম`,
        200
      ),
      content: requireText(
        chapter.content,
        `${index + 1} নম্বর অধ্যায়ের লেখা`,
        100_000
      ),
      order: index,
    }
  })

  const rawTags = body.tags === undefined ? [] : body.tags
  if (
    !Array.isArray(rawTags) ||
    rawTags.length > 20 ||
    rawTags.some((tag) => typeof tag !== 'string' || tag.length > 40)
  ) {
    throw new BookValidationError(
      'সর্বোচ্চ ২০টি ট্যাগ দিন, প্রতিটি ৪০ অক্ষরের মধ্যে।'
    )
  }
  const tags = [...new Set(rawTags.map((tag) => tag.trim()).filter(Boolean))]

  const coverUrl = body.coverUrl === undefined ? '' : body.coverUrl
  if (
    typeof coverUrl !== 'string' ||
    (coverUrl !== '' &&
      !/^\/uploads\/[a-z\d-]+\.(?:png|jpe?g|webp)$/i.test(coverUrl))
  ) {
    throw new BookValidationError('প্রচ্ছদের জন্য আপলোড করা ছবিটি বেছে নিন।')
  }

  if (body.status !== 'draft' && body.status !== 'published') {
    throw new BookValidationError('Draft অথবা Published status বেছে নিন।')
  }

  return {
    title,
    subtitle: subtitle.trim(),
    description,
    category,
    language,
    chapters,
    tags,
    coverUrl,
    status: body.status,
  }
}
