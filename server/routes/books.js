import { randomUUID } from 'node:crypto'
import { mkdir, writeFile } from 'node:fs/promises'
import { join } from 'node:path'
import { Router } from 'express'
import multer from 'multer'
import { fileURLToPath } from 'node:url'
import { getDatabase } from '../config/db.js'
import { recordActivity } from '../lib/activity.js'
import {
  BookValidationError,
  normalizeBookInput,
} from '../lib/bookValidation.js'
import { requireAuth, requireWriter } from '../middleware/auth.js'

const router = Router()
const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 5 * 1024 * 1024, files: 1 },
  fileFilter: (_request, file, callback) => {
    if (!['image/png', 'image/jpeg', 'image/webp'].includes(file.mimetype)) {
      callback(
        new BookValidationError('PNG, JPEG অথবা WebP প্রচ্ছদ ছবি আপলোড করুন।')
      )
      return
    }
    callback(null, true)
  },
})
const uploadDirectory = fileURLToPath(new URL('../uploads/', import.meta.url))

function withoutPrivateFields(book) {
  const result = { ...book }
  delete result._id
  delete result.ownerId
  return result
}

function isValidImage(buffer) {
  const png =
    buffer.length >= 8 &&
    buffer.subarray(0, 8).equals(Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]))
  const jpeg =
    buffer.length >= 3 &&
    buffer[0] === 255 &&
    buffer[1] === 216 &&
    buffer[2] === 255
  const webp =
    buffer.length >= 12 &&
    buffer.toString('ascii', 0, 4) === 'RIFF' &&
    buffer.toString('ascii', 8, 12) === 'WEBP'
  if (png) return { extension: 'png', mimeType: 'image/png' }
  if (jpeg) return { extension: 'jpg', mimeType: 'image/jpeg' }
  if (webp) return { extension: 'webp', mimeType: 'image/webp' }
  return null
}

function makeBookRecord(input, request, existing = {}) {
  const existingFields = { ...existing }
  delete existingFields._id
  delete existingFields.ownerId
  const authorName = request.authUser.penName || request.authUser.name
  const submitting = input.status === 'published'
  if (submitting) delete existingFields.rejectionReason
  return {
    ...existingFields,
    ...input,
    status: submitting ? 'pending' : 'draft',
    approvalStatus: submitting ? 'pending' : 'not_submitted',
    submittedAt: submitting ? new Date() : null,
    id: existing.id || randomUUID(),
    writerId: request.authUser._id.toString(),
    writerName: authorName,
    year: existing.year || String(new Date().getFullYear()),
    summary: input.description,
    preview: input.chapters[0].content,
    image: input.coverUrl,
    cover: existing.cover || { from: '#245C45', to: '#0e3326' },
    featured: false,
    trending: false,
    isNew: true,
    createdAt: existing.createdAt || new Date(),
    updatedAt: new Date(),
  }
}

router.use(requireAuth, requireWriter)

router.get('/mine', async (request, response, next) => {
  try {
    const records = await getDatabase()
      .collection('books')
      .find(
        { ownerId: request.authUser._id.toString() },
        { projection: { _id: 0 } }
      )
      .sort({ updatedAt: -1 })
      .toArray()
    return response.status(200).json({ books: records })
  } catch (error) {
    return next(error)
  }
})

router.post(
  '/cover',
  upload.single('cover'),
  async (request, response, next) => {
    if (!request.file) {
      return response
        .status(400)
        .json({ message: 'প্রচ্ছদের জন্য একটি ছবি বেছে নিন।' })
    }
    const image = isValidImage(request.file.buffer)
    if (!image) {
      return response
        .status(400)
        .json({ message: 'আপলোড করা ফাইলটি বৈধ PNG, JPEG অথবা WebP ছবি নয়।' })
    }

    try {
      await mkdir(uploadDirectory, { recursive: true })
      const filename = `${randomUUID()}.${image.extension}`
      await writeFile(join(uploadDirectory, filename), request.file.buffer, {
        flag: 'wx',
      })
      return response
        .status(201)
        .json({ coverUrl: `/uploads/${filename}`, mimeType: image.mimeType })
    } catch (error) {
      return next(error)
    }
  }
)

router.post('/', async (request, response, next) => {
  try {
    const categoryNames = await getDatabase()
      .collection('categories')
      .distinct('name', { deletedAt: { $exists: false } })
    const input = normalizeBookInput(request.body, categoryNames)
    const record = makeBookRecord(input, request)
    await getDatabase()
      .collection('books')
      .insertOne({ ...record, ownerId: request.authUser._id.toString() })
    await recordActivity({
      actor: request.authUser,
      action:
        record.status === 'pending' ? 'book.submitted' : 'book.draft_saved',
      targetType: 'book',
      targetId: record.id,
      targetLabel: record.title,
    })
    return response.status(201).json({ book: record })
  } catch (error) {
    if (error instanceof BookValidationError) {
      return response.status(400).json({ message: error.message })
    }
    return next(error)
  }
})

router.patch('/:id', async (request, response, next) => {
  try {
    const books = getDatabase().collection('books')
    const existing = await books.findOne({
      id: request.params.id,
      ownerId: request.authUser._id.toString(),
    })
    if (!existing) {
      return response.status(404).json({ message: 'আপনার বইটি পাওয়া যায়নি।' })
    }

    const categoryNames = await getDatabase()
      .collection('categories')
      .distinct('name', { deletedAt: { $exists: false } })
    const input = normalizeBookInput(request.body, categoryNames)
    const record = makeBookRecord(input, request, existing)
    await books.updateOne(
      { id: existing.id, ownerId: request.authUser._id.toString() },
      { $set: record }
    )
    await recordActivity({
      actor: request.authUser,
      action: record.status === 'pending' ? 'book.submitted' : 'book.updated',
      targetType: 'book',
      targetId: record.id,
      targetLabel: record.title,
    })
    return response.status(200).json({ book: withoutPrivateFields(record) })
  } catch (error) {
    if (error instanceof BookValidationError) {
      return response.status(400).json({ message: error.message })
    }
    return next(error)
  }
})

router.delete('/:id', async (request, response, next) => {
  try {
    const result = await getDatabase().collection('books').deleteOne({
      id: request.params.id,
      ownerId: request.authUser._id.toString(),
    })
    if (!result.deletedCount) {
      return response.status(404).json({ message: 'আপনার বইটি পাওয়া যায়নি।' })
    }
    return response.status(200).json({ message: 'বইটি মুছে ফেলা হয়েছে।' })
  } catch (error) {
    return next(error)
  }
})

export default router
