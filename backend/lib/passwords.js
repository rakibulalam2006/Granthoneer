import {
  randomBytes,
  scrypt as scryptCallback,
  timingSafeEqual,
} from 'node:crypto'
import { promisify } from 'node:util'

const scrypt = promisify(scryptCallback)
const saltLength = 16
const keyLength = 64

export async function hashPassword(password) {
  const salt = randomBytes(saltLength)
  const key = await scrypt(password, salt, keyLength)
  return `scrypt$${salt.toString('hex')}$${key.toString('hex')}`
}

export async function verifyPassword(password, storedHash) {
  if (typeof storedHash !== 'string') return false

  const [algorithm, saltHex, keyHex, ...extra] = storedHash.split('$')
  if (
    algorithm !== 'scrypt' ||
    typeof saltHex !== 'string' ||
    typeof keyHex !== 'string' ||
    extra.length > 0
  ) {
    return false
  }

  const salt = Buffer.from(saltHex, 'hex')
  const expectedKey = Buffer.from(keyHex, 'hex')
  if (salt.length !== saltLength || expectedKey.length !== keyLength)
    return false

  const actualKey = await scrypt(password, salt, keyLength)
  return timingSafeEqual(actualKey, expectedKey)
}
