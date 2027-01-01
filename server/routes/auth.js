import { Router } from 'express'
import { OAuth2Client } from 'google-auth-library'
import { getDatabase } from '../config/db.js'
import { recordActivity } from '../lib/activity.js'
import { hashPassword, verifyPassword } from '../lib/passwords.js'
import { requireAuth } from '../middleware/auth.js'
import {
  requestRegistrationOtp,
  resendRegistrationOtp,
  verifyRegistrationOtp,
} from '../controllers/registrationController.js'
import { createSession, publicUser } from '../services/authSessionService.js'
import { validateRegistration } from '../services/registrationValidation.js'

const router = Router()
const collectionName = 'users'
const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
const dummyPasswordHash = `scrypt$${'0'.repeat(32)}$${'0'.repeat(128)}`

export { validateRegistration }

function normalizeEmail(email) {
  return email.trim().toLowerCase()
}

router.post('/register/request-otp', requestRegistrationOtp)
router.post('/register/resend-otp', resendRegistrationOtp)
router.post('/register/verify-otp', verifyRegistrationOtp)

router.post('/google', async (request, response) => {
  const { credential } = request.body ?? {}
  if (typeof credential !== 'string' || credential.length > 8192) {
    return response
      .status(400)
      .json({ message: 'Google sign-in তথ্য সঠিক নয়।' })
  }
  const clientId = process.env.GOOGLE_CLIENT_ID
  if (!clientId) {
    return response
      .status(503)
      .json({ message: 'Google sign-in এখনো কনফিগার করা হয়নি।' })
  }

  let payload
  try {
    const ticket = await new OAuth2Client(clientId).verifyIdToken({
      idToken: credential,
      audience: clientId,
    })
    payload = ticket.getPayload()
  } catch (error) {
    console.error('Google credential verification failed:', error)
    return response
      .status(401)
      .json({ message: 'Google account যাচাই করা যায়নি। আবার চেষ্টা করুন।' })
  }
  if (
    typeof payload?.sub !== 'string' ||
    typeof payload.email !== 'string' ||
    !emailPattern.test(payload.email) ||
    payload.email_verified !== true
  ) {
    return response
      .status(401)
      .json({ message: 'যাচাইকৃত Google account ব্যবহার করুন।' })
  }

  try {
    const users = getDatabase().collection(collectionName)
    const normalizedEmail = normalizeEmail(payload.email)
    let user =
      (await users.findOne({ googleSub: payload.sub })) ||
      (await users.findOne({ email: normalizedEmail }))
    let isNewUser = false

    if (user?.googleSub && user.googleSub !== payload.sub) {
      return response
        .status(409)
        .json({ message: 'এই ইমেইলটি অন্য Google account-এর সাথে যুক্ত।' })
    }
    if (!user) {
      const settings = await getDatabase()
        .collection('settings')
        .findOne({ key: 'platform' })
      if (settings?.readerRegistrationEnabled === false) {
        return response
          .status(403)
          .json({ message: 'নতুন পাঠক account registration আপাতত বন্ধ আছে।' })
      }
      const newUser = {
        name:
          (typeof payload.name === 'string' && payload.name.trim()) ||
          normalizedEmail.split('@')[0],
        email: normalizedEmail,
        googleSub: payload.sub,
        role: 'reader',
        status: 'active',
        penName: '',
        bio: '',
        profileImage: payload.picture || '',
        createdAt: new Date(),
      }
      const result = await users.insertOne(newUser)
      user = { ...newUser, _id: result.insertedId }
      isNewUser = true
    } else if (user.status && user.status !== 'active') {
      return response
        .status(403)
        .json({ message: 'এই অ্যাকাউন্টটি সক্রিয় নয়।' })
    } else if (!user.googleSub) {
      await users.updateOne(
        { _id: user._id },
        { $set: { googleSub: payload.sub } }
      )
      user = { ...user, googleSub: payload.sub }
    }

    const token = await createSession(user)
    if (isNewUser) {
      await recordActivity({
        actor: user,
        action: 'user.registered',
        targetType: 'user',
        targetId: user._id,
        targetLabel: user.name,
      })
    }
    return response
      .status(isNewUser ? 201 : 200)
      .json({ user: publicUser(user), token })
  } catch (error) {
    console.error('Google sign-in failed:', error)
    return response
      .status(error.code === 11000 ? 409 : 500)
      .json({
        message:
          error.code === 11000
            ? 'এই ইমেইলে অ্যাকাউন্ট আছে। আবার Google দিয়ে প্রবেশ করুন।'
            : 'Google দিয়ে প্রবেশ করা যায়নি। পরে আবার চেষ্টা করুন।',
      })
  }
})

router.post('/login', async (request, response) => {
  const { email, password } = request.body ?? {}
  if (
    typeof email !== 'string' ||
    email.trim().length > 254 ||
    !emailPattern.test(email.trim()) ||
    typeof password !== 'string' ||
    password.length < 6 ||
    password.length > 128
  ) {
    return response
      .status(400)
      .json({ message: 'সঠিক ইমেইল ও পাসওয়ার্ড দিন।' })
  }

  try {
    const user = await getDatabase().collection(collectionName).findOne({
      email: normalizeEmail(email),
    })
    const passwordMatches = await verifyPassword(
      password,
      user?.passwordHash ?? dummyPasswordHash
    )
    if (!user || !passwordMatches) {
      return response
        .status(401)
        .json({ message: 'ইমেইল বা পাসওয়ার্ড সঠিক নয়।' })
    }
    if (user.status && user.status !== 'active') {
      return response
        .status(403)
        .json({ message: 'এই অ্যাকাউন্টটি সক্রিয় নয়।' })
    }
    const token = await createSession(user)
    return response.status(200).json({ user: publicUser(user), token })
  } catch (error) {
    console.error('User login failed:', error)
    return response
      .status(500)
      .json({ message: 'প্রবেশ করা যায়নি। পরে আবার চেষ্টা করুন।' })
  }
})

router.patch('/password', requireAuth, async (request, response, next) => {
  const { currentPassword, newPassword } = request.body ?? {}
  if (
    typeof currentPassword !== 'string' ||
    currentPassword.length < 6 ||
    currentPassword.length > 128 ||
    typeof newPassword !== 'string' ||
    newPassword.length < 6 ||
    newPassword.length > 128
  ) {
    return response.status(400).json({
      message: 'বর্তমান পাসওয়ার্ড ও ৬–১২৮ অক্ষরের নতুন পাসওয়ার্ড দিন।',
    })
  }

  try {
    const matches = await verifyPassword(
      currentPassword,
      request.authUser.passwordHash
    )
    if (!matches) {
      return response
        .status(401)
        .json({ message: 'বর্তমান পাসওয়ার্ড সঠিক নয়।' })
    }

    const passwordHash = await hashPassword(newPassword)
    await getDatabase()
      .collection(collectionName)
      .updateOne(
        { _id: request.authUser._id },
        { $set: { passwordHash, updatedAt: new Date() } }
      )
    await getDatabase()
      .collection('sessions')
      .deleteMany({
        userId: request.authUser._id,
        tokenHash: { $ne: request.authTokenHash },
      })
    return response.status(200).json({ message: 'পাসওয়ার্ড পরিবর্তন হয়েছে।' })
  } catch (error) {
    return next(error)
  }
})

router.post('/logout', requireAuth, async (request, response, next) => {
  try {
    await getDatabase()
      .collection('sessions')
      .deleteOne({ tokenHash: request.authTokenHash })
    return response.status(200).json({ message: 'সফলভাবে বের হয়েছেন।' })
  } catch (error) {
    return next(error)
  }
})

router.get('/session', requireAuth, (request, response) => {
  return response.status(200).json({ user: publicUser(request.authUser) })
})

export default router
