import assert from 'node:assert/strict'
import { test } from 'node:test'
import { requireAdmin, requireAuth } from '../middleware/auth.js'
import { validateRegistration } from '../routes/auth.js'
import {
  createSessionToken,
  getJwtSecret,
  verifySessionToken,
} from '../lib/sessionTokens.js'
import {
  generateRegistrationOtp,
  isRegistrationOtpExpired,
} from '../services/registrationService.js'

function createResponse() {
  return {
    statusCode: 200,
    body: null,
    status(statusCode) {
      this.statusCode = statusCode
      return this
    },
    json(body) {
      this.body = body
      return this
    },
  }
}

test('admin authorization rejects non-admin users', () => {
  const response = createResponse()
  let passed = false

  requireAdmin({ authUser: { role: 'writer' } }, response, () => {
    passed = true
  })

  assert.equal(response.statusCode, 403)
  assert.equal(passed, false)
})

test('admin authorization accepts users with the admin role', () => {
  const response = createResponse()
  let passed = false

  requireAdmin({ authUser: { role: 'admin' } }, response, () => {
    passed = true
  })

  assert.equal(response.statusCode, 200)
  assert.equal(passed, true)
})

test('public registration never accepts the admin role', () => {
  assert.match(
    validateRegistration({
      name: 'Site Admin',
      email: 'admin@example.com',
      password: 'strong-enough',
      role: 'admin',
    }),
    /অ্যাকাউন্টের ধরন/
  )
})

test('registration OTPs are six digits and expire after five minutes', () => {
  const now = new Date('2027-01-01T12:00:00.000Z')
  const notExpired = {
    createdAt: new Date(now.getTime() - 299_000),
    expiresAt: new Date(now.getTime() + 301_000),
  }
  const expiredLegacyOtp = {
    createdAt: new Date(now.getTime() - 300_000),
    expiresAt: new Date(now.getTime() + 300_000),
  }

  assert.match(generateRegistrationOtp(), /^\d{6}$/)
  assert.equal(isRegistrationOtpExpired(notExpired, now), false)
  assert.equal(isRegistrationOtpExpired(expiredLegacyOtp, now), true)
})

test('authentication rejects malformed bearer tokens', async () => {
  const response = createResponse()
  let passed = false

  await requireAuth(
    { get: () => 'Bearer malformed-token' },
    response,
    () => {
      passed = true
    }
  )

  assert.equal(response.statusCode, 401)
  assert.equal(passed, false)
})

test('JWT session tokens are signed, scoped, and time limited', () => {
  const previousSecret = process.env.JWT_SECRET
  process.env.JWT_SECRET = 'test-secret-with-at-least-thirty-two-bytes'

  try {
    const token = createSessionToken('user-123')
    const claims = verifySessionToken(token)

    assert.match(token, /^[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+$/)
    assert.equal(claims.sub, 'user-123')
    assert.equal(claims.iss, 'granthoneer-api')
    assert.equal(claims.aud, 'granthoneer-web')
    assert.ok(claims.exp > claims.iat)
    const [header, payload, signature] = token.split('.')
    const changedSignature = `${
      signature[0] === 'a' ? 'b' : 'a'
    }${signature.slice(1)}`
    assert.throws(() =>
      verifySessionToken(`${header}.${payload}.${changedSignature}`)
    )
  } finally {
    if (previousSecret === undefined) delete process.env.JWT_SECRET
    else process.env.JWT_SECRET = previousSecret
  }
})

test('JWT configuration rejects secrets shorter than 32 bytes', () => {
  const previousSecret = process.env.JWT_SECRET
  process.env.JWT_SECRET = 'too-short'

  try {
    assert.throws(getJwtSecret, /at least 32 bytes/)
  } finally {
    if (previousSecret === undefined) delete process.env.JWT_SECRET
    else process.env.JWT_SECRET = previousSecret
  }
})
