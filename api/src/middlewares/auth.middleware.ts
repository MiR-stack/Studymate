import type { Context, Next } from "hono";
import { verifyToken } from "../utils/jwt";
import { UnauthorizedError } from "../utils/errors";

export interface AuthContext {
  userId: string;
  email: string;
}

/**
 * Middleware to authenticate requests using JWT token
 */
export async function authMiddleware(c: Context, next: Next) {
  const authHeader = c.req.header("Authorization");

  if (!authHeader?.startsWith("Bearer ")) {
    throw new UnauthorizedError("Missing or invalid authorization header");
  }

  const token = authHeader.substring(7);

  try {
    const payload = verifyToken(token);
    
    // Attach user info to context
    c.set("userId", payload.userId);
    c.set("email", payload.email);
    
    await next();
  } catch (error) {
    throw new UnauthorizedError("Invalid or expired token");
  }
}

/**
 * Optional auth middleware - doesn't throw if no token provided
 */
export async function optionalAuthMiddleware(c: Context, next: Next) {
  const authHeader = c.req.header("Authorization");

  if (authHeader?.startsWith("Bearer ")) {
    const token = authHeader.substring(7);
    
    try {
      const payload = verifyToken(token);
      c.set("userId", payload.userId);
      c.set("email", payload.email);
    } catch {
      // Invalid token, but we don't throw
    }
  }

  await next();
}
