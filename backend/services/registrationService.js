import { randomBytes, randomInt } from 'node:crypto'
import { getDatabase } from '../config/db.js'
import { recordActivity } from '../lib/activity.js'
import { hashPassword, verifyPassword } from '../lib/passwords.js'
import { createSession, publicUser } from './authSessionService.js'
import { sendRegistrationOtp } from './emailService.js'

const otpLifetimeMs = 5 * 60 * 1000
const otpResendDelayMs = 60 * 1000
const maxOtpAttempts = 5

export class RegistrationFlowError extends Error {
  constructor(message, status, code) {
    super(message)
    this.name = 'RegistrationFlowError'
    this.status = status
    this.code = code
  }
}

function normalizeEmail(email) {
  return email.trim().toLowerCase()
}

function isDuplicateKeyError(error) {
  return error?.code === 11000
}

export function generateRegistrationOtp() {
  return String(randomInt(100000, 1000000))
}

export function isRegistrationOtpExpired(pending, now) {
  if (!pending || pending.expiresAt <= now) return true
  return (
    pending.createdAt instanceof Date &&
    pending.createdAt.getTime() + otpLifetimeMs <= now.getTime()
  )
}

export async function requestRegistrationOtp(data) {
  const email = normalizeEmail(data.email)
  const database = getDatabase()

  if (await database.collection('users').findOne({ email })) {
    throw new RegistrationFlowError(
      'এই ইমেইলে অ্যাকাউন্ট আছে। নতুন করে নিবন্ধন না করে প্রবেশ করুন।',
      409,
      'ACCOUNT_EXISTS'
    )
  }

  const settings = await database
    .collection('settings')
    .findOne({ key: 'platform' })
  if (settings?.[`${data.role}RegistrationEnabled`] === false) {
    throw new RegistrationFlowError(
      'এই ধরনের নতুন account registration আপাতত বন্ধ আছে।',
      403,
      'REGISTRATION_DISABLED'
    )
  }

  const pendingRegistrations = database.collection('registration_otps')
  const now = new Date()
  const existing = await pendingRegistrations.findOne({ email })
  if (existing?.resendAfter > now && existing.expiresAt > now) {
    throw new RegistrationFlowError(
      'নতুন কোড পাঠানোর আগে এক মিনিট অপেক্ষা করুন।',
      429,
      'OTP_RATE_LIMITED'
    )
  }

  const code = generateRegistrationOtp()
  const challengeId = randomBytes(16).toString('hex')
  const pendingRegistration = {
    email,
    codeHash: await hashPassword(code),
    challengeId,
    registration: {
      name: data.name.trim(),
      passwordHash: await hashPassword(data.password),
      role: data.role,
      penName: data.role === 'writer' ? data.penName.trim() : '',
      bio: data.role === 'writer' ? (data.bio || '').trim() : '',
      profileImage: data.profileImage || '',
    },
    attempts: 0,
    createdAt: now,
    expiresAt: new Date(now.getTime() + otpLifetimeMs),
    resendAfter: new Date(now.getTime() + otpResendDelayMs),
  }

  try {
    await pendingRegistrations.updateOne(
      {
        email,
        $or: [
          { resendAfter: { $lte: now } },
          { resendAfter: { $exists: false } },
          { expiresAt: { $lte: now } },
        ],
      },
      { $set: pendingRegistration },
      { upsert: true }
    )
  } catch (error) {
    if (isDuplicateKeyError(error)) {
      throw new RegistrationFlowError(
        'নতুন কোড পাঠানোর আগে এক মিনিট অপেক্ষা করুন।',
        429,
        'OTP_RATE_LIMITED'
      )
    }
    throw error
  }

  try {
    await sendRegistrationOtp({
      email,
      name: pendingRegistration.registration.name,
      code,
    })
  } catch (error) {
    try {
      await pendingRegistrations.deleteOne({ email, challengeId })
    } catch (cleanupError) {
      console.error('Failed to remove undelivered registration OTP:', cleanupError)
    }
    if (error.code === 'SMTP_NOT_CONFIGURED') {
      throw new RegistrationFlowError(
        'Gmail SMTP কনফিগার করা হয়নি। backend/.env-এ SMTP credentials দিন।',
        503,
        error.code
      )
    }
    console.error('Registration OTP email delivery failed:', error)
    throw new RegistrationFlowError(
      'ইমেইলে কোড পাঠানো যায়নি। SMTP সেটিংস যাচাই করে আবার চেষ্টা করুন।',
      502,
      'SMTP_DELIVERY_FAILED'
    )
  }

  return { expiresInSeconds: otpLifetimeMs / 1000 }
}

export async function resendRegistrationOtp(data) {
  return requestRegistrationOtp(data)
}

export async function verifyRegistrationOtp(emailInput, code) {
  const email = normalizeEmail(emailInput)
  const database = getDatabase()
  const pendingRegistrations = database.collection('registration_otps')
  const pending = await pendingRegistrations.findOne({ email })
  const now = new Date()
  if (isRegistrationOtpExpired(pending, now)) {
    throw new RegistrationFlowError(
      'কোডটির মেয়াদ শেষ হয়েছে। নতুন কোড চেয়ে নিন।',
      400,
      'OTP_EXPIRED'
    )
  }
  if (pending.attempts >= maxOtpAttempts) {
    throw new RegistrationFlowError(
      'অনেকবার ভুল কোড দেওয়া হয়েছে। নতুন কোড চেয়ে নিন।',
      429,
      'OTP_ATTEMPTS_EXCEEDED'
    )
  }

  if (!(await verifyPassword(code, pending.codeHash))) {
    await pendingRegistrations.updateOne(
      {
        email,
        challengeId: pending.challengeId,
        attempts: { $lt: maxOtpAttempts },
      },
      { $inc: { attempts: 1 } }
    )
    throw new RegistrationFlowError(
      'যাচাইকরণ কোডটি সঠিক নয়।',
      400,
      'OTP_INVALID'
    )
  }

  const settings = await database
    .collection('settings')
    .findOne({ key: 'platform' })
  if (
    settings?.[`${pending.registration.role}RegistrationEnabled`] === false
  ) {
    throw new RegistrationFlowError(
      'এই ধরনের নতুন account registration আপাতত বন্ধ আছে।',
      403,
      'REGISTRATION_DISABLED'
    )
  }

  const consumed = await pendingRegistrations.deleteOne({
    email,
    challengeId: pending.challengeId,
    codeHash: pending.codeHash,
    createdAt: { $gt: new Date(now.getTime() - otpLifetimeMs) },
    expiresAt: { $gt: now },
    attempts: { $lt: maxOtpAttempts },
  })
  if (consumed.deletedCount !== 1) {
    throw new RegistrationFlowError(
      'কোডটি আর বৈধ নয়। নতুন কোড চেয়ে নিন।',
      400,
      'OTP_NO_LONGER_VALID'
    )
  }

  const user = {
    ...pending.registration,
    email,
    status: 'active',
    createdAt: new Date(),
  }
  let result
  try {
    result = await database.collection('users').insertOne(user)
  } catch (error) {
    if (isDuplicateKeyError(error)) {
      throw new RegistrationFlowError(
        'এই ইমেইলে অ্যাকাউন্ট আছে। নতুন করে নিবন্ধন না করে প্রবেশ করুন।',
        409,
        'ACCOUNT_EXISTS'
      )
    }
    throw error
  }

  const savedUser = { ...user, _id: result.insertedId }
  const token = await createSession(savedUser)
  await recordActivity({
    actor: savedUser,
    action: 'user.registered',
    targetType: 'user',
    targetId: savedUser._id,
    targetLabel: savedUser.name,
  })
  return { user: publicUser(savedUser), token }
}
