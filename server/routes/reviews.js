import { ObjectId } from 'mongodb'
import { Router } from 'express'
import { getDatabase } from '../config/db.js'
import { recordActivity } from '../lib/activity.js'
import { requireAuth } from '../middleware/auth.js'

const router = Router()

router.get('/', async (request, response, next) => {
  const { bookId } = request.query
  if (typeof bookId !== 'string' || !bookId.trim() || bookId.length > 100) {
    return response.status(400).json({ message: 'বইয়ের ID সঠিক নয়।' })
  }
  try {
    const reviews = await getDatabase()
      .collection('reviews')
      .find(
        { bookId, status: { $ne: 'removed' } },
        { projection: { _id: 0, userId: 0 } }
      )
      .sort({ createdAt: -1 })
      .limit(100)
      .toArray()
    return response.status(200).json({ reviews })
  } catch (error) {
    return next(error)
  }
})

router.post('/', requireAuth, async (request, response, next) => {
  const { bookId, rating, text } = request.body ?? {}
  if (
    typeof bookId !== 'string' ||
    !bookId.trim() ||
    bookId.length > 100 ||
    !Number.isInteger(rating) ||
    rating < 1 ||
    rating > 5 ||
    typeof text !== 'string' ||
    text.trim().length < 3 ||
    text.trim().length > 3000
  ) {
    return response
      .status(400)
      .json({ message: 'বইয়ের ID, ১–৫ rating এবং ৩–৩০০০ অক্ষরের review দিন।' })
  }

  try {
    const database = getDatabase()
    const book = await database.collection('books').findOne({
      id: bookId.trim(),
      $or: [{ status: 'published' }, { status: { $exists: false } }],
    })
    if (!book) {
      return response
        .status(404)
        .json({ message: 'প্রকাশিত বইটি পাওয়া যায়নি।' })
    }
    if (book.ownerId === request.authUser._id.toString()) {
      return response
        .status(403)
        .json({ message: 'নিজের বইয়ে review দেওয়া যাবে না।' })
    }

    const filter = {
      bookId: book.id,
      userId: request.authUser._id.toString(),
    }
    const now = new Date()
    const reviews = database.collection('reviews')
    const existing = await reviews.findOne(filter)
    if (existing?.status === 'removed') {
      return response
        .status(403)
        .json({
          message: 'Moderation-এর কারণে এই review পুনরায় জমা দেওয়া যাবে না।',
        })
    }
    const reviewFields = {
      bookTitle: book.title,
      userName: request.authUser.name,
      rating,
      text: text.trim(),
      status: 'visible',
      updatedAt: now,
    }
    if (existing) {
      const result = await reviews.updateOne(
        { ...filter, status: { $ne: 'removed' } },
        { $set: reviewFields }
      )
      if (!result.matchedCount) {
        return response
          .status(403)
          .json({
            message: 'Moderation-এর কারণে এই review পরিবর্তন করা যাবে না।',
          })
      }
    } else {
      await reviews.insertOne({ ...filter, ...reviewFields, createdAt: now })
    }
    const savedReview = await reviews.findOne(filter, {
      projection: { _id: 0, userId: 0 },
    })
    await recordActivity({
      actor: request.authUser,
      action: 'review.created',
      targetType: 'review',
      targetId: `${book.id}:${request.authUser._id}`,
      targetLabel: book.title,
    })
    return response.status(201).json({ review: savedReview })
  } catch (error) {
    if (error.code === 11000) {
      return response
        .status(409)
        .json({ message: 'এই বইয়ের জন্য আপনার review আগে থেকেই আছে।' })
    }
    return next(error)
  }
})

router.post('/reports', requireAuth, async (request, response, next) => {
  const { targetType, targetId, reason } = request.body ?? {}
  if (
    !['book', 'user'].includes(targetType) ||
    typeof targetId !== 'string' ||
    !targetId.trim() ||
    targetId.length > 100 ||
    typeof reason !== 'string' ||
    reason.trim().length < 5 ||
    reason.trim().length > 2000
  ) {
    return response
      .status(400)
      .json({ message: 'Report-এর ধরন, লক্ষ্য এবং ৫–২০০০ অক্ষরের কারণ দিন।' })
  }

  try {
    const database = getDatabase()
    let targetLabel
    let targetKey = targetId.trim()
    if (targetType === 'book') {
      const book = await database.collection('books').findOne({
        id: targetKey,
        $or: [{ status: 'published' }, { status: { $exists: false } }],
      })
      if (!book) {
        return response
          .status(404)
          .json({ message: 'প্রকাশিত বইটি পাওয়া যায়নি।' })
      }
      targetLabel = book.title
    } else {
      if (!/^[a-f\d]{24}$/i.test(targetKey)) {
        return response
          .status(400)
          .json({ message: 'ব্যবহারকারীর ID সঠিক নয়।' })
      }
      const userId = new ObjectId(targetKey)
      if (userId.equals(request.authUser._id)) {
        return response
          .status(400)
          .json({ message: 'নিজের অ্যাকাউন্ট report করা যাবে না।' })
      }
      const user = await database.collection('users').findOne({ _id: userId })
      if (!user) {
        return response
          .status(404)
          .json({ message: 'ব্যবহারকারী পাওয়া যায়নি।' })
      }
      targetKey = userId.toString()
      targetLabel = user.penName || user.name
    }

    const reports = database.collection('reports')
    const reporterId = request.authUser._id.toString()
    const existing = await reports.findOne({
      targetType,
      targetId: targetKey,
      reporterId,
      status: 'open',
    })
    if (existing) {
      return response.status(409).json({
        message: 'এই বিষয়ের report ইতোমধ্যে review-এর অপেক্ষায় আছে।',
      })
    }

    const report = {
      targetType,
      targetId: targetKey,
      targetLabel,
      reporterId,
      reporterName: request.authUser.name,
      reason: reason.trim(),
      status: 'open',
      createdAt: new Date(),
    }
    const result = await reports.insertOne(report)
    await recordActivity({
      actor: request.authUser,
      action: 'report.created',
      targetType,
      targetId: targetKey,
      targetLabel,
    })
    return response.status(201).json({
      reportId: result.insertedId.toString(),
      message: 'Report জমা হয়েছে।',
    })
  } catch (error) {
    if (error.code === 11000) {
      return response.status(409).json({
        message: 'এই বিষয়ের report ইতোমধ্যে review-এর অপেক্ষায় আছে।',
      })
    }
    return next(error)
  }
})

export default router
