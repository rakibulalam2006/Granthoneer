import 'dotenv/config'
import cors from 'cors'
import express from 'express'
import { fileURLToPath } from 'node:url'
import {
  closeDatabaseConnection,
  connectToDatabase,
  getDatabase,
} from './config/db.js'
import adminRouter from './routes/admin.js'
import authRouter from './routes/auth.js'
import booksRouter from './routes/books.js'
import libraryRouter from './routes/library.js'
import reviewsRouter from './routes/reviews.js'
import { seedLibraryCollections } from './lib/library.js'
import { getJwtSecret } from './lib/sessionTokens.js'

const app = express()
const port = process.env.PORT === undefined ? 3000 : Number(process.env.PORT)

if (!Number.isInteger(port) || port < 1 || port > 65535) {
  throw new Error('PORT must be an integer between 1 and 65535.')
}

app.use(cors())
app.use(express.json({ limit: '6mb' }))
app.use(
  '/uploads',
  express.static(fileURLToPath(new URL('./uploads/', import.meta.url)), {
    dotfiles: 'deny',
    maxAge: '7d',
    setHeaders: (response) =>
      response.setHeader('X-Content-Type-Options', 'nosniff'),
  })
)
app.use('/api/auth', authRouter)
app.use('/api/admin', adminRouter)
app.use('/api/books', booksRouter)
app.use('/api/library', libraryRouter)
app.use('/api/reviews', reviewsRouter)

app.get('/api/health', async (_request, response) => {
  try {
    await getDatabase().command({ ping: 1 })
    response.status(200).json({ status: 'ok', database: 'connected' })
  } catch (error) {
    console.error('Health check database ping failed:', error)
    response.status(503).json({ status: 'error', database: 'disconnected' })
  }
})

app.use((error, _request, response, next) => {
  if (error.type === 'entity.too.large') {
    return response
      .status(413)
      .json({ message: 'অনুরোধের তথ্য নির্ধারিত সীমার চেয়ে বড়।' })
  }
  if (error.code === 'LIMIT_FILE_SIZE') {
    return response
      .status(413)
      .json({ message: 'প্রচ্ছদের ছবি সর্বোচ্চ ৫ MB হতে পারে।' })
  }
  if (error instanceof Error && error.name === 'BookValidationError') {
    return response.status(400).json({ message: error.message })
  }
  if (error.name === 'MulterError') {
    return response
      .status(400)
      .json({ message: 'একটি বৈধ PNG, JPEG অথবা WebP প্রচ্ছদ ছবি দিন।' })
  }
  if (error instanceof SyntaxError && error.status === 400 && 'body' in error) {
    return response.status(400).json({ message: 'JSON তথ্য সঠিক নয়।' })
  }
  if (response.headersSent) {
    return next(error)
  }
  console.error('Unhandled request error:', error)
  return response
    .status(500)
    .json({ message: 'সার্ভারে সমস্যা হয়েছে। পরে আবার চেষ্টা করুন।' })
})

async function startServer() {
  try {
    getJwtSecret()
    await connectToDatabase()
    await getDatabase()
      .collection('users')
      .createIndex({ email: 1 }, { unique: true })
    await getDatabase()
      .collection('users')
      .createIndex({ googleSub: 1 }, { unique: true, sparse: true })
    await getDatabase()
      .collection('sessions')
      .createIndex({ tokenHash: 1 }, { unique: true })
    await getDatabase()
      .collection('sessions')
      .createIndex({ expiresAt: 1 }, { expireAfterSeconds: 0 })
    await getDatabase()
      .collection('registration_otps')
      .createIndex({ email: 1 }, { unique: true })
    await getDatabase()
      .collection('registration_otps')
      .createIndex({ expiresAt: 1 }, { expireAfterSeconds: 0 })
    await getDatabase()
      .collection('books')
      .createIndex({ id: 1 }, { unique: true })
    await getDatabase()
      .collection('books')
      .createIndex({ ownerId: 1, updatedAt: -1 })
    await getDatabase()
      .collection('users')
      .createIndex({ role: 1, status: 1, createdAt: -1 })
    await getDatabase()
      .collection('books')
      .createIndex({ status: 1, updatedAt: -1 })
    await getDatabase().collection('books').createIndex({ publishedAt: -1 })
    await getDatabase()
      .collection('reviews')
      .createIndex({ bookId: 1, userId: 1 }, { unique: true })
    await getDatabase()
      .collection('reviews')
      .createIndex({ status: 1, createdAt: -1 })
    await getDatabase()
      .collection('reports')
      .createIndex({ status: 1, createdAt: -1 })
    await getDatabase()
      .collection('reports')
      .createIndex(
        { reporterId: 1, targetType: 1, targetId: 1, status: 1 },
        { unique: true, partialFilterExpression: { status: 'open' } }
      )
    await getDatabase().collection('activities').createIndex({ createdAt: -1 })
    await getDatabase()
      .collection('settings')
      .createIndex({ key: 1 }, { unique: true })
    await seedLibraryCollections()
    await new Promise((resolve, reject) => {
      const server = app.listen(port, () => {
        console.log(`Granthoneer backend listening on port ${port}`)
        resolve()
      })
      server.once('error', reject)
    })
  } catch (error) {
    if (error.code === 'EADDRINUSE') {
      console.error(
        `Port ${port} is already in use. Stop the process using it or set PORT to another available port.`
      )
    } else {
      console.error('Failed to initialize the backend:', error)
    }
    try {
      await closeDatabaseConnection()
    } catch (closeError) {
      console.error(
        'Failed to close the backend database connection:',
        closeError
      )
    }
    process.exitCode = 1
  }
}

process.on('SIGINT', async () => {
  await closeDatabaseConnection()
  process.exit()
})

process.on('SIGTERM', async () => {
  await closeDatabaseConnection()
  process.exit()
})

await startServer()
