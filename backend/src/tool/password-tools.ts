import * as crypto from 'node:crypto'

const LEGACY_SALT = 'random_salt'

const SCRYPT_PARAMS = {
  N: 16384,
  r: 8,
  p: 1,
  keylen: 64,
  maxmem: 64 * 1024 * 1024,
} as const

function scryptAsync(
  password: string,
  salt: string,
  keylen: number,
  options: crypto.ScryptOptions,
): Promise<Buffer> {
  return new Promise((resolve, reject) => {
    crypto.scrypt(password, salt, keylen, options, (err, derivedKey) => {
      if (err) reject(err)
      else resolve(derivedKey)
    })
  })
}

export async function hashPassword(password: string): Promise<string> {
  if (typeof password !== 'string' || !password) {
    throw new Error('Password must be a non-empty string')
  }

  const salt = crypto.randomBytes(16).toString('hex')
  const { N, r, p, keylen, maxmem } = SCRYPT_PARAMS
  const derivedKey = await scryptAsync(password, salt, keylen, { N, r, p, maxmem })
  return `scrypt$${N}$${r}$${p}$${salt}$${derivedKey.toString('hex')}`
}

export async function verifyPassword(
  password: string,
  storedHash: string,
): Promise<{ valid: boolean; needsRehash: boolean }> {
  if (
    typeof password !== 'string' ||
    typeof storedHash !== 'string' ||
    !password ||
    !storedHash
  ) {
    return { valid: false, needsRehash: false }
  }

  if (storedHash.startsWith('scrypt$')) {
    const parts = storedHash.split('$')
    if (parts.length !== 6) {
      return { valid: false, needsRehash: false }
    }

    const [, nStr, rStr, pStr, salt, keyHex] = parts
    const N = Number(nStr)
    const r = Number(rStr)
    const p = Number(pStr)
    const isPowerOfTwo = Number.isInteger(N) && N >= 2 && (N & (N - 1)) === 0

    if (
      !isPowerOfTwo ||
      !Number.isInteger(r) ||
      r < 1 ||
      !Number.isInteger(p) ||
      p < 1 ||
      !salt ||
      !/^[0-9a-f]+$/i.test(keyHex) ||
      keyHex.length % 2 !== 0
    ) {
      return { valid: false, needsRehash: false }
    }

    const storedKey = Buffer.from(keyHex, 'hex')
    if (storedKey.length === 0) {
      return { valid: false, needsRehash: false }
    }

    let derivedKey: Buffer
    try {
      derivedKey = await scryptAsync(password, salt, storedKey.length, {
        N,
        r,
        p,
        maxmem: SCRYPT_PARAMS.maxmem,
      })
    } catch {
      return { valid: false, needsRehash: false }
    }

    if (storedKey.length !== derivedKey.length) {
      return { valid: false, needsRehash: false }
    }

    const valid = crypto.timingSafeEqual(storedKey, derivedKey)
    const needsRehash =
      valid && (N < SCRYPT_PARAMS.N || r < SCRYPT_PARAMS.r || p < SCRYPT_PARAMS.p)
    return { valid, needsRehash }
  }

  const legacyHash = crypto.createHmac('sha256', LEGACY_SALT).update(password).digest('hex')
  const a = Buffer.from(storedHash, 'utf8')
  const b = Buffer.from(legacyHash, 'utf8')
  if (a.length !== b.length) {
    return { valid: false, needsRehash: false }
  }

  const valid = crypto.timingSafeEqual(a, b)
  return { valid, needsRehash: valid }
}

export function timingSafeCompare(input: unknown, expected: string): boolean {
  if (typeof input !== 'string' || typeof expected !== 'string' || !expected) {
    return false
  }
  const a = crypto.createHash('sha256').update(input, 'utf8').digest()
  const b = crypto.createHash('sha256').update(expected, 'utf8').digest()
  return crypto.timingSafeEqual(a, b)
}
  