import { getDatabase } from '../config/db.js'
import { books, categories, writers } from '../seed/libraryData.js'

async function seedCollection(collectionName, records, key) {
  const collection = getDatabase().collection(collectionName)
  await collection.createIndex({ [key]: 1 }, { unique: true })

  await Promise.all(
    records.map((record, position) =>
      collection.updateOne(
        { [key]: record[key] },
        { $setOnInsert: { ...record, position } },
        { upsert: true }
      )
    )
  )
}

export async function seedLibraryCollections() {
  await Promise.all([
    seedCollection('books', books, 'id'),
    seedCollection('writers', writers, 'id'),
    seedCollection('categories', categories, 'name'),
  ])
}

export async function readLibraryCollections() {
  const database = getDatabase()
  const [bookRecords, writerRecords, categoryRecords, writerUsers] =
    await Promise.all([
      database
        .collection('books')
        .find(
          { $or: [{ status: { $exists: false } }, { status: 'published' }] },
          { projection: { _id: 0, ownerId: 0, position: 0 } }
        )
        .sort({ position: 1 })
        .toArray(),
      database
        .collection('writers')
        .find({}, { projection: { _id: 0, position: 0 } })
        .sort({ position: 1 })
        .toArray(),
      database
        .collection('categories')
        .find(
          { deletedAt: { $exists: false } },
          { projection: { _id: 0, position: 0, deletedAt: 0 } }
        )
        .sort({ position: 1 })
        .toArray(),
      database
        .collection('users')
        .find({ role: 'writer', status: { $ne: 'deactivated' } })
        .project({ name: 1, penName: 1, bio: 1, profileImage: 1 })
        .toArray(),
    ])

  const dynamicWriters = writerUsers.map((user) => ({
    id: user._id.toString(),
    name: user.penName || user.name,
    years: 'লেখক',
    bio: user.bio || '',
    profileImage: user.profileImage || '',
    featured: false,
  }))
  return {
    books: bookRecords,
    writers: [...writerRecords, ...dynamicWriters],
    categories: categoryRecords,
  }
}
