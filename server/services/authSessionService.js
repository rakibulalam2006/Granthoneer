import { createHash } from 'node:crypto'
import { getDatabase } from '../config/db.js'
import { createSessionToken } from '../lib/sessionTokens.js'

export function publicUser(user) {
  return {
    id: user._id.toString(),
    name: user.name,
    email: user.email,
    role: user.role,
    status: user.status || 'active',
    penName: user.penName,
    bio: user.bio,
    profileImage: user.profileImage,
    createdAt: user.createdAt,
  }
}

export async function createSession(user) {
  const token = createSessionToken(user._id)
  await getDatabase()
    .collection('sessions')
    .insertOne({
      userId: user._id,
      tokenHash: createHash('sha256').update(token).digest('hex'),
      createdAt: new Date(),
      expiresAt: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000),
    })
  return token
}
