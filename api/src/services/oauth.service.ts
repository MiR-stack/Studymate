import type { OAuthProfile } from "./auth.service";

const GOOGLE_CLIENT_ID = process.env.GOOGLE_CLIENT_ID!;
const GOOGLE_CLIENT_SECRET = process.env.GOOGLE_CLIENT_SECRET!;
const FACEBOOK_APP_ID = process.env.FACEBOOK_APP_ID!;
const FACEBOOK_APP_SECRET = process.env.FACEBOOK_APP_SECRET!;

function stripTrailingSlash(url: string) {
  return url.replace(/\/+$/, "");
}

const API_URL = stripTrailingSlash(process.env.API_URL || "http://localhost:3001");

function googleRedirectUri() {
  return stripTrailingSlash(
    process.env.GOOGLE_CALLBACK_URL || `${API_URL}/api/auth/google/callback`,
  );
}

function facebookRedirectUri() {
  return stripTrailingSlash(
    process.env.FACEBOOK_CALLBACK_URL || `${API_URL}/api/auth/facebook/callback`,
  );
}

if (process.env.NODE_ENV === "production" && /localhost|127\.0\.0\.1/.test(API_URL)) {
  console.error(
    "[oauth] API_URL is still a local address. Google will reject sign-in with redirect_uri_mismatch. Set API_URL to the public API origin (no trailing slash), e.g. https://api.yourdomain.com",
  );
}

console.info("[oauth] Google redirect_uri:", googleRedirectUri());
console.info("[oauth] Facebook redirect_uri:", facebookRedirectUri());

const RETRYABLE_NETWORK_CODES = new Set([
  "ECONNRESET",
  "ECONNREFUSED",
  "ETIMEDOUT",
  "UND_ERR_SOCKET",
  "ConnectionReset",
  "ConnectionRefused",
]);

function networkCode(error: unknown): string | undefined {
  if (!error || typeof error !== "object") return undefined;
  const err = error as { code?: string; cause?: { code?: string } };
  return err.code || err.cause?.code;
}

async function fetchWithRetry(
  url: string,
  init: RequestInit,
  attempts = 3,
): Promise<Response> {
  let lastError: unknown;
  for (let attempt = 1; attempt <= attempts; attempt++) {
    try {
      return await fetch(url, {
        ...init,
        keepalive: false,
      });
    } catch (error) {
      lastError = error;
      const code = networkCode(error);
      if (!code || !RETRYABLE_NETWORK_CODES.has(code) || attempt === attempts) {
        throw error;
      }
      await new Promise((resolve) => setTimeout(resolve, 200 * attempt));
    }
  }
  throw lastError;
}

export class OAuthService {
  /**
   * Get Google OAuth authorization URL
   */
  getGoogleAuthUrl(state?: string): string {
    const redirectUri = googleRedirectUri();
    const scope = "openid profile email";

    const params = new URLSearchParams({
      client_id: GOOGLE_CLIENT_ID,
      redirect_uri: redirectUri,
      response_type: "code",
      scope,
      access_type: "offline",
      prompt: "consent",
      ...(state && { state }),
    });

    return `https://accounts.google.com/o/oauth2/v2/auth?${params.toString()}`;
  }

  /**
   * Exchange Google authorization code for access token and get user profile
   */
  async getGoogleProfile(code: string): Promise<OAuthProfile> {
    const redirectUri = googleRedirectUri();

    // Exchange code for token - Google expects form-urlencoded, not JSON
    const tokenParams = new URLSearchParams({
      client_id: GOOGLE_CLIENT_ID,
      client_secret: GOOGLE_CLIENT_SECRET,
      code,
      redirect_uri: redirectUri,
      grant_type: "authorization_code",
    });

    const tokenResponse = await fetchWithRetry("https://oauth2.googleapis.com/token", {
      method: "POST",
      headers: { "Content-Type": "application/x-www-form-urlencoded" },
      body: tokenParams.toString(),
    });

    if (!tokenResponse.ok) {
      const errorData = await tokenResponse.json();
      console.error("Google token exchange error:", errorData);
      throw new Error(
        `Failed to exchange Google authorization code: ${errorData.error_description || errorData.error || tokenResponse.statusText}`,
      );
    }

    const { access_token } = await tokenResponse.json();

    // Get user profile
    const profileResponse = await fetchWithRetry(
      "https://www.googleapis.com/oauth2/v2/userinfo",
      {
        headers: { Authorization: `Bearer ${access_token}` },
      },
    );

    if (!profileResponse.ok) {
      throw new Error("Failed to fetch Google user profile");
    }

    const profileData = await profileResponse.json();

    return {
      provider: "google",
      providerUserId: profileData.id,
      email: profileData.email,
      displayName: profileData.name,
      avatarUrl: profileData.picture,
      locale: profileData.locale,
    };
  }

  /**
   * Get Facebook OAuth authorization URL
   */
  getFacebookAuthUrl(state?: string): string {
    const redirectUri = facebookRedirectUri();
    const scope = "email,public_profile";

    const params = new URLSearchParams({
      client_id: FACEBOOK_APP_ID,
      redirect_uri: redirectUri,
      scope,
      response_type: "code",
      ...(state && { state }),
    });

    return `https://www.facebook.com/v18.0/dialog/oauth?${params.toString()}`;
  }

  /**
   * Exchange Facebook authorization code for access token and get user profile
   */
  async getFacebookProfile(code: string): Promise<OAuthProfile> {
    const redirectUri = facebookRedirectUri();

    // Exchange code for token
    const tokenResponse = await fetch(
      `https://graph.facebook.com/v18.0/oauth/access_token?` +
        `client_id=${FACEBOOK_APP_ID}&` +
        `client_secret=${FACEBOOK_APP_SECRET}&` +
        `code=${code}&` +
        `redirect_uri=${encodeURIComponent(redirectUri)}`,
    );

    if (!tokenResponse.ok) {
      throw new Error("Failed to exchange Facebook authorization code");
    }

    const { access_token } = await tokenResponse.json();

    // Get user profile
    const profileResponse = await fetch(
      `https://graph.facebook.com/me?fields=id,name,email,picture&access_token=${access_token}`,
    );

    if (!profileResponse.ok) {
      throw new Error("Failed to fetch Facebook user profile");
    }

    const profileData = await profileResponse.json();

    return {
      provider: "facebook",
      providerUserId: profileData.id,
      email: profileData.email,
      displayName: profileData.name,
      avatarUrl: profileData.picture?.data?.url,
    };
  }
}

export const oauthService = new OAuthService();
