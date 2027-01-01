import { randomBytes } from 'node:crypto'
import jwt from 'jsonwebtoken'

const issuer = 'granthoneer-api'
const audience = 'granthoneer-web'
const lifetimeSeconds = 7 * 24 * 60 * 60

export function getJwtSecret() {
  const secret = process.env.JWT_SECRET
  if (!secret || Buffer.byteLength(secret) < 32) {
    throw new Error('JWT_SECRET must be configured with at least 32 bytes.')
  }
  return secret
}

export function createSessionToken(userId) {
  return jwt.sign({}, getJwtSecret(), {
    algorithm: 'HS256',
    audience,
    expiresIn: lifetimeSeconds,
    issuer,
    jwtid: randomBytes(16).toString('hex'),
    subject: userId.toString(),
  })
}

export function verifySessionToken(token) {
  return jwt.verify(token, getJwtSecret(), {
    algorithms: ['HS256'],
    audience,
    issuer,
  })
}
