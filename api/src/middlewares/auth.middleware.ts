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
 * Middleware for endpoints that may receive token in body (e.g., sendBeacon requests)
 * Tries header first, then falls back to body token
 */
export async function beaconAuthMiddleware(c: Context, next: Next) {
  // First, try to get token from Authorization header
  const authHeader = c.req.header("Authorization");
  if (authHeader?.startsWith("Bearer ")) {
    const token = authHeader.substring(7);

    try {
      const payload = verifyToken(token);
      c.set("userId", payload.userId);
      c.set("email", payload.email);
      await next();
      return;
    } catch (error) {
      throw new UnauthorizedError("Invalid or expired token");
    }
  }

  // If no header token, try to get from request body (for sendBeacon support)
  try {
    const body = await c.req.json();

    if (body._token) {
      const token = body._token;
      delete body._token;

      // Store cleaned body in context for route handler to use
      c.set("requestBody", body);

      const payload = verifyToken(token);
      c.set("userId", payload.userId);
      c.set("email", payload.email);

      await next();
      return;
    }
  } catch {
    // Body parsing failed or no _token field
  }

  throw new UnauthorizedError("Missing or invalid authorization");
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
