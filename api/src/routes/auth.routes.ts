import { Hono } from "hono";
import { authService } from "../services/auth.service";
import { oauthService } from "../services/oauth.service";
import { authMiddleware } from "../middlewares/auth.middleware";

const auth = new Hono();

const FRONTEND_URL = process.env.FRONTEND_URL || "http://localhost:5173";

// ==================== Google OAuth ====================

/**
 * GET /api/auth/google
 * Redirect to Google OAuth consent screen
 */
auth.get("/google", (c) => {
  const state = crypto.randomUUID(); // Use for CSRF protection in production
  const authUrl = oauthService.getGoogleAuthUrl(state);
  
  return c.redirect(authUrl);
});

/**
 * GET /api/auth/google/callback
 * Handle Google OAuth callback
 */
auth.get("/google/callback", async (c) => {
  try {
    const code = c.req.query("code");
    const error = c.req.query("error");

    if (error) {
      return c.redirect(`${FRONTEND_URL}/auth/error?error=${error}`);
    }

    if (!code) {
      return c.redirect(`${FRONTEND_URL}/auth/error?error=missing_code`);
    }

    const profile = await oauthService.getGoogleProfile(code);

    let authResult;
    try {
      authResult = await authService.authenticateWithOAuth(profile);
    } catch (error) {
      console.error("Google OAuth database error:", error);
      return c.redirect(`${FRONTEND_URL}/auth/error?error=auth_failed`);
    }

    // Redirect to frontend with token
    const params = new URLSearchParams({
      token: authResult.token,
      isNewUser: authResult.isNewUser.toString(),
    });

    return c.redirect(`${FRONTEND_URL}/auth/callback?${params.toString()}`);
  } catch (error) {
    console.error("Google OAuth error:", error);
    return c.redirect(`${FRONTEND_URL}/auth/error?error=auth_failed`);
  }
});

// ==================== Facebook OAuth ====================

/**
 * GET /api/auth/facebook
 * Redirect to Facebook OAuth consent screen
 */
auth.get("/facebook", (c) => {
  const state = crypto.randomUUID(); // Use for CSRF protection in production
  const authUrl = oauthService.getFacebookAuthUrl(state);
  
  return c.redirect(authUrl);
});

/**
 * GET /api/auth/facebook/callback
 * Handle Facebook OAuth callback
 */
auth.get("/facebook/callback", async (c) => {
  try {
    const code = c.req.query("code");
    const error = c.req.query("error");

    if (error) {
      return c.redirect(`${FRONTEND_URL}/auth/error?error=${error}`);
    }

    if (!code) {
      return c.redirect(`${FRONTEND_URL}/auth/error?error=missing_code`);
    }

    // Get user profile from Facebook
    const profile = await oauthService.getFacebookProfile(code);

    // Authenticate or create user
    const authResult = await authService.authenticateWithOAuth(profile);

    // Redirect to frontend with token
    const params = new URLSearchParams({
      token: authResult.token,
      isNewUser: authResult.isNewUser.toString(),
    });

    return c.redirect(`${FRONTEND_URL}/auth/callback?${params.toString()}`);
  } catch (error) {
    console.error("Facebook OAuth error:", error);
    return c.redirect(`${FRONTEND_URL}/auth/error?error=auth_failed`);
  }
});

// ==================== User Info ====================

/**
 * GET /api/auth/me
 * Get current authenticated user
 */
auth.get("/me", authMiddleware, async (c) => {
  const userId = c.get("userId") as string;
  
  const user = await authService.getUserById(userId);

  return c.json({
    user: {
      id: user.id,
      username: user.username,
      displayName: user.displayName,
      email: user.email,
      avatarUrl: user.avatarUrl,
      locale: user.locale,
      timeZone: user.timeZone,
      settings: {
        dailyGoalCards: user.dailyGoalCards,
        defaultStudyMode: user.defaultStudyMode,
        shuffleByDefault: user.shuffleByDefault,
        startWith: user.startWith,
      },
    },
  });
});

/**
 * POST /api/auth/logout
 * Logout (client should delete token)
 */
auth.post("/logout", authMiddleware, (c) => {
  return c.json({ message: "Logged out successfully" });
});

export default auth;
