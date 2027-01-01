import { ObjectId } from 'mongodb'
import { Router } from 'express'
import { getDatabase } from '../config/db.js'
import { recordActivity } from '../lib/activity.js'
import { requireAdmin, requireAuth } from '../middleware/auth.js'

const router = Router()
const pageSizeMaximum = 100
const accountRoles = ['reader', 'writer', 'admin']
const accountStatuses = ['active', 'deactivated']
const bookStatuses = ['draft', 'pending', 'published', 'rejected', 'removed']

router.use(requireAuth, requireAdmin)

function readPagination(query) {
  const page = Number(query.page || 1)
  const pageSize = Number(query.pageSize || 20)
  if (
    !Number.isSafeInteger(page) ||
    page < 1 ||
    !Number.isSafeInteger(pageSize) ||
    pageSize < 1 ||
    pageSize > pageSizeMaximum
  ) {
    return null
  }
  const skip = (page - 1) * pageSize
  if (!Number.isSafeInteger(skip)) return null
  return { page, pageSize, skip }
}

function publicModerationRecord(record) {
  const { _id, ...fields } = record
  return { ...fields, id: _id.toString() }
}

function escapeRegex(value) {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
}

function parseUserId(value) {
  return /^[a-f\d]{24}$/i.test(value) ? new ObjectId(value) : null
}

function publicUser(user) {
  return {
    id: user._id.toString(),
    name: user.name,
    email: user.email,
    role: user.role,
    status: user.status || 'active',
    penName: user.penName || '',
    bio: user.bio || '',
    profileImage: user.profileImage || '',
    createdAt: user.createdAt || null,
  }
}

function publicBook(book) {
  const result = { ...book }
  delete result._id
  delete result.ownerId
  result.status = result.status || 'published'
  result.approvalStatus = result.approvalStatus || 'approved'
  return result
}

function bookStatusFilter(status) {
  if (status === 'approved') {
    return {
      $or: [{ approvalStatus: 'approved' }, { status: { $exists: false } }],
    }
  }
  if (status === 'published') {
    return {
      $or: [{ status: 'published' }, { status: { $exists: false } }],
    }
  }
  return { status }
}

function paginationResult(page, pageSize, total) {
  return {
    page,
    pageSize,
    total,
    totalPages: Math.max(1, Math.ceil(total / pageSize)),
  }
}

function parseDate(value) {
  if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(value)) {
    return null
  }
  const date = new Date(`${value}T00:00:00.000Z`)
  return Number.isNaN(date.getTime()) ||
    date.toISOString().slice(0, 10) !== value
    ? null
    : date
}

router.get('/overview', async (request, response, next) => {
  const days = Number(request.query.days || 30)
  if (![7, 30, 90].includes(days)) {
    return response
      .status(400)
      .json({ message: '৭, ৩০ অথবা ৯০ দিনের সময়সীমা বেছে নিন।' })
  }

  try {
    const database = getDatabase()
    const users = database.collection('users')
    const books = database.collection('books')
    const reports = database.collection('reports')
    const reviews = database.collection('reviews')
    const now = new Date()
    const startDate = new Date(now)
    startDate.setUTCDate(startDate.getUTCDate() - days + 1)
    startDate.setUTCHours(0, 0, 0, 0)

    const [
      totalUsers,
      totalReaders,
      totalWriters,
      totalPublishedBooks,
      pendingBooks,
      totalReviews,
      totalReports,
      newUsers,
      userAnalytics,
      bookAnalytics,
      recentUsers,
      recentBooks,
      pendingApprovals,
      recentActivities,
    ] = await Promise.all([
      users.countDocuments(),
      users.countDocuments({ role: 'reader' }),
      users.countDocuments({ role: 'writer' }),
      books.countDocuments({
        $or: [{ status: 'published' }, { status: { $exists: false } }],
      }),
      books.countDocuments({ status: 'pending' }),
      reviews.countDocuments({ status: { $ne: 'removed' } }),
      reports.countDocuments(),
      users.countDocuments({ createdAt: { $gte: startDate } }),
      users
        .aggregate([
          { $match: { createdAt: { $gte: startDate, $lte: now } } },
          {
            $group: {
              _id: {
                $dateToString: { format: '%Y-%m-%d', date: '$createdAt' },
              },
              count: { $sum: 1 },
            },
          },
          { $sort: { _id: 1 } },
        ])
        .toArray(),
      books
        .aggregate([
          { $match: { publishedAt: { $gte: startDate, $lte: now } } },
          {
            $group: {
              _id: {
                $dateToString: { format: '%Y-%m-%d', date: '$publishedAt' },
              },
              count: { $sum: 1 },
            },
          },
          { $sort: { _id: 1 } },
        ])
        .toArray(),
      users
        .find(
          {},
          {
            projection: {
              passwordHash: 0,
            },
          }
        )
        .sort({ createdAt: -1 })
        .limit(6)
        .toArray(),
      books
        .find(
          {
            $or: [{ status: 'published' }, { status: { $exists: false } }],
          },
          { projection: { _id: 0, ownerId: 0, chapters: 0 } }
        )
        .sort({ publishedAt: -1, createdAt: -1, position: 1 })
        .limit(6)
        .toArray(),
      books
        .find(
          { status: 'pending' },
          { projection: { _id: 0, ownerId: 0, chapters: 0 } }
        )
        .sort({ submittedAt: 1 })
        .limit(6)
        .toArray(),
      database
        .collection('activities')
        .find({}, { projection: { _id: 0 } })
        .sort({ createdAt: -1 })
        .limit(8)
        .toArray(),
    ])

    return response.status(200).json({
      stats: {
        totalUsers,
        totalReaders,
        totalWriters,
        totalPublishedBooks,
        pendingBooks,
        totalReviews,
        totalReports,
        newUsers,
      },
      analytics: {
        days,
        users: userAnalytics,
        publishedBooks: bookAnalytics,
      },
      recent: {
        users: recentUsers.map(publicUser),
        books: recentBooks.map(publicBook),
        pendingApprovals: pendingApprovals.map(publicBook),
        activities: recentActivities,
      },
    })
  } catch (error) {
    return next(error)
  }
})

router.get('/users', async (request, response, next) => {
  const pagination = readPagination(request.query)
  const {
    role,
    status,
    search = '',
    sortBy = 'createdAt',
    sortOrder = 'desc',
  } = request.query
  if (!pagination) {
    return response
      .status(400)
      .json({ message: 'পৃষ্ঠা বা pageSize সঠিক নয়।' })
  }
  if (role && !accountRoles.includes(role)) {
    return response.status(400).json({ message: 'অ্যাকাউন্টের ধরন সঠিক নয়।' })
  }
  if (status && !accountStatuses.includes(status)) {
    return response
      .status(400)
      .json({ message: 'অ্যাকাউন্টের অবস্থা সঠিক নয়।' })
  }
  if (typeof search !== 'string' || search.length > 100) {
    return response
      .status(400)
      .json({ message: 'সার্চ ১০০ অক্ষরের মধ্যে হতে হবে।' })
  }
  if (!['createdAt', 'name', 'email', 'role'].includes(sortBy)) {
    return response
      .status(400)
      .json({ message: 'ব্যবহারকারীর sort field সঠিক নয়।' })
  }
  if (!['asc', 'desc'].includes(sortOrder)) {
    return response
      .status(400)
      .json({ message: 'Sort order asc অথবা desc হতে হবে।' })
  }

  const filter = {}
  if (role) filter.role = role
  if (status === 'active') {
    filter.$or = [{ status: 'active' }, { status: { $exists: false } }]
  } else if (status) {
    filter.status = status
  }
  if (search.trim()) {
    filter.$and = [
      ...(filter.$or ? [{ $or: filter.$or }] : []),
      {
        $or: [
          { name: { $regex: escapeRegex(search.trim()), $options: 'i' } },
          { email: { $regex: escapeRegex(search.trim()), $options: 'i' } },
          { penName: { $regex: escapeRegex(search.trim()), $options: 'i' } },
        ],
      },
    ]
    delete filter.$or
  }

  try {
    const users = getDatabase().collection('users')
    const [records, total] = await Promise.all([
      users
        .find(filter, { projection: { passwordHash: 0 } })
        .sort({ [sortBy]: sortOrder === 'asc' ? 1 : -1, _id: 1 })
        .skip(pagination.skip)
        .limit(pagination.pageSize)
        .toArray(),
      users.countDocuments(filter),
    ])
    return response.status(200).json({
      users: records.map(publicUser),
      pagination: paginationResult(pagination.page, pagination.pageSize, total),
    })
  } catch (error) {
    return next(error)
  }
})

router.get('/users/:id', async (request, response, next) => {
  const userId = parseUserId(request.params.id)
  if (!userId) {
    return response.status(400).json({ message: 'ব্যবহারকারীর ID সঠিক নয়।' })
  }

  try {
    const database = getDatabase()
    const user = await database.collection('users').findOne({ _id: userId })
    if (!user) {
      return response
        .status(404)
        .json({ message: 'ব্যবহারকারী পাওয়া যায়নি।' })
    }
    const [bookCount, reviewCount, reportCount] = await Promise.all([
      database
        .collection('books')
        .countDocuments({ ownerId: userId.toString() }),
      database
        .collection('reviews')
        .countDocuments({ userId: userId.toString() }),
      database
        .collection('reports')
        .countDocuments({ reporterId: userId.toString() }),
    ])
    return response.status(200).json({
      user: publicUser(user),
      activityCounts: {
        books: bookCount,
        reviews: reviewCount,
        reports: reportCount,
      },
    })
  } catch (error) {
    return next(error)
  }
})

router.patch('/users/:id', async (request, response, next) => {
  const userId = parseUserId(request.params.id)
  if (!userId) {
    return response.status(400).json({ message: 'ব্যবহারকারীর ID সঠিক নয়।' })
  }
  const body = request.body
  if (!body || typeof body !== 'object' || Array.isArray(body)) {
    return response.status(400).json({ message: 'পরিবর্তনের তথ্য সঠিক নয়।' })
  }
  const changes = {}
  if (Object.hasOwn(body, 'role')) {
    if (!accountRoles.includes(body.role)) {
      return response
        .status(400)
        .json({ message: 'অ্যাকাউন্টের ধরন সঠিক নয়।' })
    }
    changes.role = body.role
  }
  if (Object.hasOwn(body, 'status')) {
    if (!accountStatuses.includes(body.status)) {
      return response
        .status(400)
        .json({ message: 'অ্যাকাউন্টের অবস্থা সঠিক নয়।' })
    }
    changes.status = body.status
  }
  if (!Object.keys(changes).length) {
    return response
      .status(400)
      .json({ message: 'পরিবর্তনের কোনো বৈধ তথ্য দিন।' })
  }
  if (userId.equals(request.authUser._id)) {
    return response
      .status(400)
      .json({ message: 'নিজের role বা account status পরিবর্তন করা যাবে না।' })
  }

  try {
    const users = getDatabase().collection('users')
    const user = await users.findOne({ _id: userId })
    if (!user) {
      return response
        .status(404)
        .json({ message: 'ব্যবহারকারী পাওয়া যায়নি।' })
    }
    if (
      user.role === 'admin' &&
      ((changes.role && changes.role !== 'admin') ||
        changes.status === 'deactivated')
    ) {
      const activeAdmins = await users.countDocuments({
        role: 'admin',
        status: { $ne: 'deactivated' },
      })
      if (activeAdmins <= 1) {
        return response
          .status(409)
          .json({ message: 'শেষ সক্রিয় Admin-কে সরানো যাবে না।' })
      }
    }

    await users.updateOne({ _id: userId }, { $set: changes })
    if (changes.status === 'deactivated') {
      await getDatabase().collection('sessions').deleteMany({ userId })
    }
    await recordActivity({
      actor: request.authUser,
      action: 'user.updated',
      targetType: 'user',
      targetId: userId,
      targetLabel: user.name,
    })
    return response
      .status(200)
      .json({ user: publicUser({ ...user, ...changes }) })
  } catch (error) {
    return next(error)
  }
})

router.delete('/users/:id', async (request, response, next) => {
  const userId = parseUserId(request.params.id)
  if (!userId) {
    return response.status(400).json({ message: 'ব্যবহারকারীর ID সঠিক নয়।' })
  }
  if (userId.equals(request.authUser._id)) {
    return response
      .status(400)
      .json({ message: 'নিজের অ্যাকাউন্ট deactivate করা যাবে না।' })
  }

  try {
    const users = getDatabase().collection('users')
    const user = await users.findOne({ _id: userId })
    if (!user) {
      return response
        .status(404)
        .json({ message: 'ব্যবহারকারী পাওয়া যায়নি।' })
    }
    if (user.role === 'admin') {
      const activeAdmins = await users.countDocuments({
        role: 'admin',
        status: { $ne: 'deactivated' },
      })
      if (activeAdmins <= 1) {
        return response
          .status(409)
          .json({ message: 'শেষ সক্রিয় Admin-কে সরানো যাবে না।' })
      }
    }

    await users.updateOne(
      { _id: userId },
      { $set: { status: 'deactivated', deactivatedAt: new Date() } }
    )
    await getDatabase().collection('sessions').deleteMany({ userId })
    await recordActivity({
      actor: request.authUser,
      action: 'user.deactivated',
      targetType: 'user',
      targetId: userId,
      targetLabel: user.name,
    })
    return response.status(200).json({
      message:
        'অ্যাকাউন্ট deactivate হয়েছে; ব্যবহারকারীর তথ্য ও বই সংরক্ষিত আছে।',
    })
  } catch (error) {
    return next(error)
  }
})

router.get('/books', async (request, response, next) => {
  const pagination = readPagination(request.query)
  const {
    search = '',
    status,
    category,
    from,
    to,
    sortBy = 'updatedAt',
    sortOrder = 'desc',
  } = request.query
  if (!pagination) {
    return response
      .status(400)
      .json({ message: 'পৃষ্ঠা বা pageSize সঠিক নয়।' })
  }
  if (typeof search !== 'string' || search.length > 100) {
    return response
      .status(400)
      .json({ message: 'সার্চ ১০০ অক্ষরের মধ্যে হতে হবে।' })
  }
  if (status && ![...bookStatuses, 'approved'].includes(status)) {
    return response.status(400).json({ message: 'বইয়ের অবস্থা সঠিক নয়।' })
  }
  if (category && (typeof category !== 'string' || category.length > 100)) {
    return response.status(400).json({ message: 'বইয়ের বিভাগ সঠিক নয়।' })
  }
  if (!['updatedAt', 'createdAt', 'title', 'publishedAt'].includes(sortBy)) {
    return response.status(400).json({ message: 'বইয়ের sort field সঠিক নয়।' })
  }
  if (!['asc', 'desc'].includes(sortOrder)) {
    return response
      .status(400)
      .json({ message: 'Sort order asc অথবা desc হতে হবে।' })
  }

  const filter = {}
  if (status) Object.assign(filter, bookStatusFilter(status))
  if (typeof category === 'string' && category) filter.category = category
  if (search.trim()) {
    filter.$and = [
      ...(filter.$or ? [{ $or: filter.$or }] : []),
      {
        $or: [
          { title: { $regex: escapeRegex(search.trim()), $options: 'i' } },
          { writerName: { $regex: escapeRegex(search.trim()), $options: 'i' } },
        ],
      },
    ]
    delete filter.$or
  }
  if (from || to) {
    const fromDate = from ? parseDate(from) : null
    const toDate = to ? parseDate(to) : null
    if ((from && !fromDate) || (to && !toDate)) {
      return response
        .status(400)
        .json({ message: 'তারিখ YYYY-MM-DD আকারে দিন।' })
    }
    if (fromDate && toDate && fromDate > toDate) {
      return response
        .status(400)
        .json({ message: 'শুরুর তারিখ শেষের তারিখের পরে হতে পারে না।' })
    }
    const dateField = status === 'published' ? 'publishedAt' : 'createdAt'
    filter[dateField] = {}
    if (fromDate) filter[dateField].$gte = fromDate
    if (toDate) {
      const endDate = new Date(toDate)
      endDate.setUTCDate(endDate.getUTCDate() + 1)
      filter[dateField].$lt = endDate
    }
  }

  try {
    const books = getDatabase().collection('books')
    const [records, total] = await Promise.all([
      books
        .find(filter, {
          projection: { _id: 0, ownerId: 0, chapters: 0 },
        })
        .sort({ [sortBy]: sortOrder === 'asc' ? 1 : -1, position: 1 })
        .skip(pagination.skip)
        .limit(pagination.pageSize)
        .toArray(),
      books.countDocuments(filter),
    ])
    return response.status(200).json({
      books: records.map(publicBook),
      pagination: paginationResult(pagination.page, pagination.pageSize, total),
    })
  } catch (error) {
    return next(error)
  }
})

router.get('/books/:id', async (request, response, next) => {
  try {
    const book = await getDatabase()
      .collection('books')
      .findOne({ id: request.params.id }, { projection: { ownerId: 0 } })
    if (!book) {
      return response.status(404).json({ message: 'বইটি পাওয়া যায়নি।' })
    }
    return response.status(200).json({ book: publicBook(book) })
  } catch (error) {
    return next(error)
  }
})

router.get('/books/:id/history', async (request, response, next) => {
  try {
    const book = await getDatabase()
      .collection('books')
      .findOne({ id: request.params.id }, { projection: { _id: 0, id: 1 } })
    if (!book) {
      return response.status(404).json({ message: 'বইটি পাওয়া যায়নি।' })
    }
    const history = await getDatabase()
      .collection('activities')
      .find(
        { targetType: 'book', targetId: book.id },
        { projection: { _id: 0 } }
      )
      .sort({ createdAt: -1 })
      .limit(100)
      .toArray()
    return response.status(200).json({ history })
  } catch (error) {
    return next(error)
  }
})

router.patch('/books/:id', async (request, response, next) => {
  const body = request.body
  if (!body || typeof body !== 'object' || Array.isArray(body)) {
    return response.status(400).json({ message: 'বইয়ের তথ্য সঠিক নয়।' })
  }
  const allowedFields = new Set([
    'title',
    'subtitle',
    'description',
    'summary',
    'category',
    'language',
    'writerName',
    'year',
  ])
  if (
    !Object.keys(body).length ||
    Object.keys(body).some((key) => !allowedFields.has(key))
  ) {
    return response
      .status(400)
      .json({ message: 'বইয়ের সম্পাদনার তথ্য সঠিক নয়।' })
  }

  const updates = {}
  const textFields = {
    title: 200,
    subtitle: 300,
    description: 5000,
    summary: 5000,
    writerName: 100,
    year: 20,
  }
  for (const [field, maximum] of Object.entries(textFields)) {
    if (!Object.hasOwn(body, field)) continue
    if (
      typeof body[field] !== 'string' ||
      body[field].length > maximum ||
      (field !== 'subtitle' && !body[field].trim())
    ) {
      return response
        .status(400)
        .json({ message: `বইয়ের ${field} তথ্য সঠিক নয়।` })
    }
    updates[field] = body[field].trim()
  }
  if (Object.hasOwn(body, 'description')) updates.summary = updates.description
  if (Object.hasOwn(body, 'summary')) updates.description = updates.summary
  if (
    Object.hasOwn(body, 'language') &&
    !['বাংলা', 'English'].includes(body.language)
  ) {
    return response
      .status(400)
      .json({ message: 'বইয়ের ভাষা বাংলা অথবা English হতে হবে।' })
  }
  if (Object.hasOwn(body, 'language')) updates.language = body.language
  if (Object.hasOwn(body, 'category')) {
    if (typeof body.category !== 'string' || !body.category.trim()) {
      return response.status(400).json({ message: 'বইয়ের বিভাগ সঠিক নয়।' })
    }
    updates.category = body.category.trim()
  }

  try {
    if (updates.category) {
      const categoryExists = await getDatabase()
        .collection('categories')
        .findOne({
          name: updates.category,
          deletedAt: { $exists: false },
        })
      if (!categoryExists) {
        return response
          .status(400)
          .json({ message: 'তালিকা থেকে সঠিক বিভাগ বেছে নিন।' })
      }
    }
    const books = getDatabase().collection('books')
    const book = await books.findOne({ id: request.params.id })
    if (!book) {
      return response.status(404).json({ message: 'বইটি পাওয়া যায়নি।' })
    }
    updates.updatedAt = new Date()
    await books.updateOne({ id: request.params.id }, { $set: updates })
    await recordActivity({
      actor: request.authUser,
      action: 'book.updated',
      targetType: 'book',
      targetId: book.id,
      targetLabel: updates.title || book.title,
    })
    return response
      .status(200)
      .json({ book: publicBook({ ...book, ...updates }) })
  } catch (error) {
    return next(error)
  }
})

router.post('/books/:id/approve', async (request, response, next) => {
  try {
    const books = getDatabase().collection('books')
    const book = await books.findOne({ id: request.params.id })
    if (!book) {
      return response.status(404).json({ message: 'বইটি পাওয়া যায়নি।' })
    }
    if (book.status !== 'pending') {
      return response
        .status(409)
        .json({ message: 'শুধু pending বই approve করা যাবে।' })
    }
    const now = new Date()
    const result = await books.updateOne(
      { id: book.id, status: 'pending' },
      {
        $set: {
          status: 'published',
          approvalStatus: 'approved',
          approvedAt: now,
          publishedAt: now,
          updatedAt: now,
        },
        $unset: { rejectionReason: '' },
      }
    )
    if (!result.modifiedCount) {
      return response
        .status(409)
        .json({ message: 'বইটি ইতোমধ্যে অন্য একজন review করেছেন।' })
    }
    await recordActivity({
      actor: request.authUser,
      action: 'book.approved',
      targetType: 'book',
      targetId: book.id,
      targetLabel: book.title,
    })
    return response
      .status(200)
      .json({ message: 'বই approve ও publish হয়েছে।' })
  } catch (error) {
    return next(error)
  }
})

router.post('/books/:id/reject', async (request, response, next) => {
  const reason = request.body?.reason ?? ''
  if (typeof reason !== 'string' || reason.length > 2000) {
    return response
      .status(400)
      .json({ message: 'Reject করার কারণ ২০০০ অক্ষরের মধ্যে দিন।' })
  }
  try {
    const books = getDatabase().collection('books')
    const book = await books.findOne({ id: request.params.id })
    if (!book) {
      return response.status(404).json({ message: 'বইটি পাওয়া যায়নি।' })
    }
    if (book.status !== 'pending') {
      return response
        .status(409)
        .json({ message: 'শুধু pending বই reject করা যাবে।' })
    }
    const result = await books.updateOne(
      { id: book.id, status: 'pending' },
      {
        $set: {
          status: 'rejected',
          approvalStatus: 'rejected',
          rejectionReason: reason.trim(),
          reviewedAt: new Date(),
          updatedAt: new Date(),
        },
      }
    )
    if (!result.modifiedCount) {
      return response
        .status(409)
        .json({ message: 'বইটি ইতোমধ্যে অন্য একজন review করেছেন।' })
    }
    await recordActivity({
      actor: request.authUser,
      action: 'book.rejected',
      targetType: 'book',
      targetId: book.id,
      targetLabel: book.title,
    })
    return response.status(200).json({ message: 'বইটি reject করা হয়েছে।' })
  } catch (error) {
    return next(error)
  }
})

router.delete('/books/:id', async (request, response, next) => {
  try {
    const books = getDatabase().collection('books')
    const book = await books.findOne({ id: request.params.id })
    if (!book) {
      return response.status(404).json({ message: 'বইটি পাওয়া যায়নি।' })
    }
    await books.updateOne(
      { id: book.id },
      {
        $set: {
          status: 'removed',
          approvalStatus: 'removed',
          removedAt: new Date(),
          updatedAt: new Date(),
        },
      }
    )
    await recordActivity({
      actor: request.authUser,
      action: 'book.removed',
      targetType: 'book',
      targetId: book.id,
      targetLabel: book.title,
    })
    return response
      .status(200)
      .json({ message: 'বইটি public library থেকে সরানো হয়েছে।' })
  } catch (error) {
    return next(error)
  }
})

router.get('/categories', async (_request, response, next) => {
  try {
    const database = getDatabase()
    const [categories, counts] = await Promise.all([
      database
        .collection('categories')
        .find(
          { deletedAt: { $exists: false } },
          { projection: { _id: 0, deletedAt: 0 } }
        )
        .sort({ position: 1, name: 1 })
        .toArray(),
      database
        .collection('books')
        .aggregate([{ $group: { _id: '$category', bookCount: { $sum: 1 } } }])
        .toArray(),
    ])
    const countByName = new Map(
      counts.map((item) => [item._id, item.bookCount])
    )
    return response.status(200).json({
      categories: categories.map((category) => ({
        ...category,
        bookCount: countByName.get(category.name) || 0,
      })),
    })
  } catch (error) {
    return next(error)
  }
})

router.post('/categories', async (request, response, next) => {
  const { name, description = '' } = request.body ?? {}
  if (
    typeof name !== 'string' ||
    name.trim().length < 2 ||
    name.trim().length > 100 ||
    typeof description !== 'string' ||
    description.length > 500
  ) {
    return response
      .status(400)
      .json({ message: 'বিভাগের নাম ২–১০০ এবং বিবরণ ৫০০ অক্ষরের মধ্যে দিন।' })
  }
  try {
    const categories = getDatabase().collection('categories')
    const categoryName = name.trim()
    const deletedCategory = await categories.findOne({
      name: categoryName,
      deletedAt: { $exists: true },
    })
    const category = {
      name: categoryName,
      description: description.trim(),
      position:
        deletedCategory?.position ??
        (await categories.countDocuments({
          deletedAt: { $exists: false },
        })),
      createdAt: deletedCategory?.createdAt || new Date(),
    }
    if (deletedCategory) {
      await categories.updateOne(
        { name: categoryName },
        {
          $set: { ...category, updatedAt: new Date() },
          $unset: { deletedAt: '' },
        }
      )
    } else {
      await categories.insertOne(category)
    }
    await recordActivity({
      actor: request.authUser,
      action: 'category.created',
      targetType: 'category',
      targetId: category.name,
      targetLabel: category.name,
    })
    return response
      .status(201)
      .json({ category: { ...category, bookCount: 0 } })
  } catch (error) {
    if (error.code === 11000) {
      return response
        .status(409)
        .json({ message: 'এই নামে বিভাগ আগে থেকেই আছে।' })
    }
    return next(error)
  }
})

router.patch('/categories/:name', async (request, response, next) => {
  const oldName = request.params.name
  const { name, description = '' } = request.body ?? {}
  if (
    typeof name !== 'string' ||
    name.trim().length < 2 ||
    name.trim().length > 100 ||
    typeof description !== 'string' ||
    description.length > 500
  ) {
    return response
      .status(400)
      .json({ message: 'বিভাগের নাম ২–১০০ এবং বিবরণ ৫০০ অক্ষরের মধ্যে দিন।' })
  }
  try {
    const categories = getDatabase().collection('categories')
    const existing = await categories.findOne({
      name: oldName,
      deletedAt: { $exists: false },
    })
    if (!existing) {
      return response.status(404).json({ message: 'বিভাগটি পাওয়া যায়নি।' })
    }
    const nextName = name.trim()
    if (nextName !== oldName) {
      const usedCount = await getDatabase()
        .collection('books')
        .countDocuments({ category: oldName })
      if (usedCount) {
        return response
          .status(409)
          .json({ message: 'এই বিভাগে বই আছে। আগে বইগুলো অন্য বিভাগে সরান।' })
      }
    }
    await categories.updateOne(
      { name: oldName },
      { $set: { name: nextName, description: description.trim() } }
    )
    await recordActivity({
      actor: request.authUser,
      action: 'category.updated',
      targetType: 'category',
      targetId: nextName,
      targetLabel: nextName,
    })
    return response.status(200).json({
      category: {
        ...existing,
        name: nextName,
        description: description.trim(),
      },
    })
  } catch (error) {
    if (error.code === 11000) {
      return response
        .status(409)
        .json({ message: 'এই নামে বিভাগ আগে থেকেই আছে।' })
    }
    return next(error)
  }
})

router.delete('/categories/:name', async (request, response, next) => {
  try {
    const database = getDatabase()
    const category = await database.collection('categories').findOne({
      name: request.params.name,
      deletedAt: { $exists: false },
    })
    if (!category) {
      return response.status(404).json({ message: 'বিভাগটি পাওয়া যায়নি।' })
    }
    const bookCount = await database
      .collection('books')
      .countDocuments({ category: category.name })
    if (bookCount) {
      return response
        .status(409)
        .json({ message: 'এই বিভাগে বই আছে। আগে বইগুলো অন্য বিভাগে সরান।' })
    }
    await database
      .collection('categories')
      .updateOne({ name: category.name }, { $set: { deletedAt: new Date() } })
    await recordActivity({
      actor: request.authUser,
      action: 'category.deleted',
      targetType: 'category',
      targetId: category.name,
      targetLabel: category.name,
    })
    return response.status(200).json({ message: 'বিভাগটি মুছে ফেলা হয়েছে।' })
  } catch (error) {
    return next(error)
  }
})

router.get('/reviews', async (request, response, next) => {
  const pagination = readPagination(request.query)
  const { search = '', status } = request.query
  if (!pagination) {
    return response
      .status(400)
      .json({ message: 'পৃষ্ঠা বা pageSize সঠিক নয়।' })
  }
  if (status && !['visible', 'removed'].includes(status)) {
    return response.status(400).json({ message: 'Review-এর অবস্থা সঠিক নয়।' })
  }
  if (typeof search !== 'string' || search.length > 100) {
    return response
      .status(400)
      .json({ message: 'সার্চ ১০০ অক্ষরের মধ্যে হতে হবে।' })
  }
  const filter = {}
  if (status) filter.status = status
  if (search.trim()) {
    filter.$or = [
      { bookTitle: { $regex: escapeRegex(search.trim()), $options: 'i' } },
      { userName: { $regex: escapeRegex(search.trim()), $options: 'i' } },
      { text: { $regex: escapeRegex(search.trim()), $options: 'i' } },
    ]
  }
  try {
    const reviews = getDatabase().collection('reviews')
    const [records, total] = await Promise.all([
      reviews
        .find(filter)
        .sort({ createdAt: -1 })
        .skip(pagination.skip)
        .limit(pagination.pageSize)
        .toArray(),
      reviews.countDocuments(filter),
    ])
    return response.status(200).json({
      reviews: records.map(publicModerationRecord),
      pagination: paginationResult(pagination.page, pagination.pageSize, total),
    })
  } catch (error) {
    return next(error)
  }
})

router.patch('/reviews/:id', async (request, response, next) => {
  const reviewId = parseUserId(request.params.id)
  const { status } = request.body ?? {}
  if (!reviewId) {
    return response.status(400).json({ message: 'Review ID সঠিক নয়।' })
  }
  if (!['visible', 'removed'].includes(status)) {
    return response
      .status(400)
      .json({ message: 'Review-এর অবস্থা visible অথবা removed হতে হবে।' })
  }
  try {
    const reviews = getDatabase().collection('reviews')
    const review = await reviews.findOne({ _id: reviewId })
    if (!review) {
      return response.status(404).json({ message: 'Review পাওয়া যায়নি।' })
    }
    await reviews.updateOne(
      { _id: reviewId },
      {
        $set: {
          status,
          moderatedAt: new Date(),
          moderatedBy: request.authUser._id.toString(),
        },
      }
    )
    await recordActivity({
      actor: request.authUser,
      action: `review.${status}`,
      targetType: 'review',
      targetId: reviewId,
      targetLabel: review.bookTitle,
    })
    return response
      .status(200)
      .json({ message: 'Review-এর অবস্থা পরিবর্তন হয়েছে।' })
  } catch (error) {
    return next(error)
  }
})

router.get('/reports', async (request, response, next) => {
  const pagination = readPagination(request.query)
  const { search = '', status } = request.query
  if (!pagination) {
    return response
      .status(400)
      .json({ message: 'পৃষ্ঠা বা pageSize সঠিক নয়।' })
  }
  if (status && !['open', 'resolved', 'dismissed'].includes(status)) {
    return response.status(400).json({ message: 'Report-এর অবস্থা সঠিক নয়।' })
  }
  if (typeof search !== 'string' || search.length > 100) {
    return response
      .status(400)
      .json({ message: 'সার্চ ১০০ অক্ষরের মধ্যে হতে হবে।' })
  }
  const filter = {}
  if (status) filter.status = status
  if (search.trim()) {
    filter.$or = [
      { targetLabel: { $regex: escapeRegex(search.trim()), $options: 'i' } },
      { reason: { $regex: escapeRegex(search.trim()), $options: 'i' } },
      { reporterName: { $regex: escapeRegex(search.trim()), $options: 'i' } },
    ]
  }
  try {
    const reports = getDatabase().collection('reports')
    const [records, total] = await Promise.all([
      reports
        .find(filter)
        .sort({ createdAt: -1 })
        .skip(pagination.skip)
        .limit(pagination.pageSize)
        .toArray(),
      reports.countDocuments(filter),
    ])
    return response.status(200).json({
      reports: records.map(publicModerationRecord),
      pagination: paginationResult(pagination.page, pagination.pageSize, total),
    })
  } catch (error) {
    return next(error)
  }
})

router.patch('/reports/:id', async (request, response, next) => {
  const reportId = parseUserId(request.params.id)
  const { status } = request.body ?? {}
  if (!reportId) {
    return response.status(400).json({ message: 'Report ID সঠিক নয়।' })
  }
  if (!['resolved', 'dismissed'].includes(status)) {
    return response
      .status(400)
      .json({ message: 'Report resolved অথবা dismissed হতে হবে।' })
  }
  try {
    const reports = getDatabase().collection('reports')
    const report = await reports.findOne({ _id: reportId })
    if (!report) {
      return response.status(404).json({ message: 'Report পাওয়া যায়নি।' })
    }
    await reports.updateOne(
      { _id: reportId },
      {
        $set: {
          status,
          resolvedAt: new Date(),
          resolvedBy: request.authUser._id.toString(),
        },
      }
    )
    await recordActivity({
      actor: request.authUser,
      action: `report.${status}`,
      targetType: report.targetType,
      targetId: report.targetId,
      targetLabel: report.targetLabel,
    })
    return response
      .status(200)
      .json({ message: 'Report-এর অবস্থা পরিবর্তন হয়েছে।' })
  } catch (error) {
    return next(error)
  }
})

router.get('/activities', async (request, response, next) => {
  const pagination = readPagination(request.query)
  if (!pagination) {
    return response
      .status(400)
      .json({ message: 'পৃষ্ঠা বা pageSize সঠিক নয়।' })
  }
  try {
    const activities = getDatabase().collection('activities')
    const [records, total] = await Promise.all([
      activities
        .find({}, { projection: { _id: 0 } })
        .sort({ createdAt: -1 })
        .skip(pagination.skip)
        .limit(pagination.pageSize)
        .toArray(),
      activities.countDocuments(),
    ])
    return response.status(200).json({
      activities: records,
      pagination: paginationResult(pagination.page, pagination.pageSize, total),
    })
  } catch (error) {
    return next(error)
  }
})

router.get('/settings', async (_request, response, next) => {
  try {
    const settings = await getDatabase()
      .collection('settings')
      .findOne({ key: 'platform' })
    return response.status(200).json({
      settings: {
        readerRegistrationEnabled:
          settings?.readerRegistrationEnabled !== false,
        writerRegistrationEnabled:
          settings?.writerRegistrationEnabled !== false,
        updatedAt: settings?.updatedAt || null,
      },
    })
  } catch (error) {
    return next(error)
  }
})

router.patch('/settings', async (request, response, next) => {
  const body = request.body
  const allowed = ['readerRegistrationEnabled', 'writerRegistrationEnabled']
  if (
    !body ||
    typeof body !== 'object' ||
    Array.isArray(body) ||
    !Object.keys(body).length ||
    Object.keys(body).some(
      (key) => !allowed.includes(key) || typeof body[key] !== 'boolean'
    )
  ) {
    return response
      .status(400)
      .json({ message: 'Platform settings-এর তথ্য সঠিক নয়।' })
  }
  try {
    const settings = getDatabase().collection('settings')
    const existing = await settings.findOne({ key: 'platform' })
    const changes = {
      ...(existing || {
        key: 'platform',
        readerRegistrationEnabled: true,
        writerRegistrationEnabled: true,
      }),
      ...body,
      updatedAt: new Date(),
      updatedBy: request.authUser._id.toString(),
    }
    await settings.updateOne(
      { key: 'platform' },
      { $set: changes },
      { upsert: true }
    )
    await recordActivity({
      actor: request.authUser,
      action: 'settings.updated',
      targetType: 'settings',
      targetId: 'platform',
      targetLabel: 'Platform settings',
    })
    return response.status(200).json({
      settings: {
        readerRegistrationEnabled: changes.readerRegistrationEnabled,
        writerRegistrationEnabled: changes.writerRegistrationEnabled,
        updatedAt: changes.updatedAt,
      },
    })
  } catch (error) {
    return next(error)
  }
})

export default router
