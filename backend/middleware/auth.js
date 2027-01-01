import { createHash } from 'node:crypto'
import { getDatabase } from '../config/db.js'
import { verifySessionToken } from '../lib/sessionTokens.js'

export async function requireAuth(request, response, next) {
  const token = request.get('authorization')?.match(/^Bearer (.+)$/i)?.[1]
  if (!token || token.length > 2048) {
    return response.status(401).json({ message: 'এই কাজের জন্য প্রবেশ করুন।' })
  }

  const isLegacyToken = /^[a-f\d]{64}$/i.test(token)
  let claims
  if (!isLegacyToken) {
    if (!/^[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+$/.test(token)) {
      return response
        .status(401)
        .json({ message: 'আপনার সেশন শেষ হয়েছে। আবার প্রবেশ করুন।' })
    }
    try {
      claims = verifySessionToken(token)
    } catch {
      return response
        .status(401)
        .json({ message: 'আপনার সেশন শেষ হয়েছে। আবার প্রবেশ করুন।' })
    }
    if (
      !claims ||
      typeof claims !== 'object' ||
      typeof claims.sub !== 'string'
    ) {
      return response
        .status(401)
        .json({ message: 'আপনার সেশন শেষ হয়েছে। আবার প্রবেশ করুন।' })
    }
  }

  try {
    const tokenHash = createHash('sha256').update(token).digest('hex')
    const session = await getDatabase()
      .collection('sessions')
      .findOne({
        tokenHash,
        expiresAt: { $gt: new Date() },
      })
    if (!session || (claims && session.userId.toString() !== claims.sub)) {
      return response
        .status(401)
        .json({ message: 'আপনার সেশন শেষ হয়েছে। আবার প্রবেশ করুন।' })
    }

    const user = await getDatabase()
      .collection('users')
      .findOne({ _id: session.userId })
    if (!user) {
      return response
        .status(401)
        .json({ message: 'অ্যাকাউন্টটি পাওয়া যায়নি। আবার প্রবেশ করুন।' })
    }
    if (user.status && user.status !== 'active') {
      return response
        .status(401)
        .json({ message: 'এই অ্যাকাউন্টটি সক্রিয় নয়।' })
    }

    request.authUser = user
    request.authTokenHash = tokenHash
    return next()
  } catch (error) {
    return next(error)
  }
}

export function requireWriter(request, response, next) {
  if (request.authUser?.role !== 'writer') {
    return response
      .status(403)
      .json({ message: 'শুধু লেখক এই কাজটি করতে পারবেন।' })
  }
  return next()
}

export function requireAdmin(request, response, next) {
  if (request.authUser?.role !== 'admin') {
    return response
      .status(403)
      .json({ message: 'শুধু প্রশাসক এই কাজটি করতে পারবেন।' })
  }
  return next()
}
