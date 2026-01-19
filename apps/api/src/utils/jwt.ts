import { SignJWT, jwtVerify } from 'jose';

const JWT_SECRET = new TextEncoder().encode(
  process.env.JWT_SECRET || 'your-secret-key-change-in-production'
);

const JWT_ISSUER = 'tyotrack-api';
const JWT_AUDIENCE = 'tyotrack-client';

export interface JWTPayload {
  userId: string;
  companyId: string;
  role: string;
  email: string;
}

/**
 * Sign a JWT token with user payload
 * @param payload - User information to include in token
 * @param expiresIn - Token expiration time (default: 15 minutes)
 * @returns Signed JWT token
 */
export async function signJWT(
  payload: JWTPayload,
  expiresIn: string = '15m'
): Promise<string> {
  const jwt = await new SignJWT({ ...payload })
    .setProtectedHeader({ alg: 'HS256' })
    .setIssuedAt()
    .setIssuer(JWT_ISSUER)
    .setAudience(JWT_AUDIENCE)
    .setExpirationTime(expiresIn)
    .sign(JWT_SECRET);

  return jwt;
}

/**
 * Verify and decode a JWT token
 * @param token - JWT token to verify
 * @returns Decoded payload if valid
 * @throws Error if token is invalid or expired
 */
export async function verifyJWT(token: string): Promise<JWTPayload> {
  const { payload } = await jwtVerify(token, JWT_SECRET, {
    issuer: JWT_ISSUER,
    audience: JWT_AUDIENCE,
  });

  return payload as unknown as JWTPayload;
}

/**
 * Sign a refresh token (longer expiration)
 * @param payload - User information to include in token
 * @returns Signed refresh token (7 days)
 */
export async function signRefreshToken(payload: JWTPayload): Promise<string> {
  return await signJWT(payload, '7d');
}
