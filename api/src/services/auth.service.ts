import { eq, and } from "drizzle-orm";
import { db } from "../db";
import {
  users,
  oauthAccounts,
  userStudyProfiles,
  type InsertUser,
  type InsertOAuthAccount,
} from "../db/schema";
import { createUserId } from "../utils/id";
import { signToken } from "../utils/jwt";
import { ConflictError, NotFoundError } from "../utils/errors";

export interface OAuthProfile {
  provider: "google" | "facebook";
  providerUserId: string;
  email: string;
  displayName: string;
  avatarUrl?: string;
  locale?: string;
}

export interface AuthResult {
  user: {
    id: string;
    username: string;
    displayName: string;
    email: string;
    avatarUrl: string | null;
  };
  token: string;
  isNewUser: boolean;
}

export class AuthService {
  /**
   * Authenticate or create user via OAuth provider
   */
  async authenticateWithOAuth(profile: OAuthProfile): Promise<AuthResult> {
    // Check if OAuth account exists
    const existingAccount = await db.query.oauthAccounts.findFirst({
      where: and(
        eq(oauthAccounts.provider, profile.provider),
        eq(oauthAccounts.providerUserId, profile.providerUserId),
      ),
      with: {
        user: true,
      },
    });

    if (existingAccount) {
      // User exists, return auth result
      const token = signToken({
        userId: existingAccount.user.id,
        email: existingAccount.user.email,
      });

      return {
        user: {
          id: existingAccount.user.id,
          username: existingAccount.user.username,
          displayName: existingAccount.user.displayName,
          email: existingAccount.user.email,
          avatarUrl: existingAccount.user.avatarUrl,
        },
        token,
        isNewUser: false,
      };
    }

    // Check if email is already in use by another account
    const existingUser = await db.query.users.findFirst({
      where: eq(users.email, profile.email),
    });

    if (existingUser) {
      // Link OAuth account to existing user
      await db.insert(oauthAccounts).values({
        provider: profile.provider,
        providerUserId: profile.providerUserId,
        userId: existingUser.id,
      });

      const token = signToken({
        userId: existingUser.id,
        email: existingUser.email,
      });

      return {
        user: {
          id: existingUser.id,
          username: existingUser.username,
          displayName: existingUser.displayName,
          email: existingUser.email,
          avatarUrl: existingUser.avatarUrl,
        },
        token,
        isNewUser: false,
      };
    }

    // Create new user
    const userId = createUserId();
    const username = await this.generateUniqueUsername(profile.email);

    // Insert user
    const [newUser] = await db
      .insert(users)
      .values({
        id: userId,
        username,
        displayName: profile.displayName,
        email: profile.email,
        avatarUrl: profile.avatarUrl,
        locale: profile.locale || "en-US",
        timeZone: "UTC", // Can be updated by user later
      })
      .returning();

    // Create user study profile
    await db.insert(userStudyProfiles).values({
      userId: newUser.id,
      avgAnswerMs: null,
    });

    // Create OAuth account link
    await db.insert(oauthAccounts).values({
      provider: profile.provider,
      providerUserId: profile.providerUserId,
      userId: newUser.id,
    });

    const token = signToken({
      userId: newUser.id,
      email: newUser.email,
    });

    return {
      user: {
        id: newUser.id,
        username: newUser.username,
        displayName: newUser.displayName,
        email: newUser.email,
        avatarUrl: newUser.avatarUrl,
      },
      token,
      isNewUser: true,
    };
  }

  /**
   * Generate unique username from email
   */
  private async generateUniqueUsername(email: string): Promise<string> {
    const baseUsername = email
      .split("@")[0]
      .toLowerCase()
      .replace(/[^a-z0-9]/g, "");
    let username = baseUsername;
    let counter = 1;

    while (true) {
      const existing = await db.query.users.findFirst({
        where: eq(users.username, username),
      });

      if (!existing) {
        return username;
      }

      username = `${baseUsername}${counter}`;
      counter++;
    }
  }

  /**
   * Get user by ID
   */
  async getUserById(userId: string) {
    const user = await db.query.users.findFirst({
      where: eq(users.id, userId),
    });

    if (!user) {
      throw new NotFoundError("User not found");
    }

    return user;
  }

  /**
   * Get user by email
   */
  async getUserByEmail(email: string) {
    return db.query.users.findFirst({
      where: eq(users.email, email),
    });
  }
}

export const authService = new AuthService();
