import argon2 from 'argon2';

/**
 * Argon2id configuration for secure password hashing
 * - memoryCost: 64 MB (65536 KB)
 * - timeCost: 3 iterations
 * - parallelism: 4 threads
 * - type: argon2id (hybrid variant, resistant to GPU attacks)
 */
const ARGON2_CONFIG = {
  type: argon2.argon2id,
  memoryCost: 65536,
  timeCost: 3,
  parallelism: 4,
};

/**
 * Hash a plain text password using Argon2id
 * @param password - Plain text password to hash
 * @returns Hashed password string
 */
export async function hashPassword(password: string): Promise<string> {
  return await argon2.hash(password, ARGON2_CONFIG);
}

/**
 * Verify a plain text password against a hashed password
 * @param password - Plain text password to verify
 * @param hash - Hashed password to verify against
 * @returns True if password matches, false otherwise
 */
export async function verifyPassword(password: string, hash: string): Promise<boolean> {
  try {
    return await argon2.verify(hash, password);
  } catch (error) {
    return false;
  }
}
