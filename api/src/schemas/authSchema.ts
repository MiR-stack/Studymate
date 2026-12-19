import { z } from "zod";

export const OAuthProviderSchema = z.enum(["google", "facebook"]);

export const OAuthProfileSchema = z.object({
  id: z.string(),
  email: z.string().email(),
  displayName: z.string(),
  avatarUrl: z.string().url().optional(),
  locale: z.string().optional(),
});

export const AuthTokensSchema = z.object({
  accessToken: z.string(),
  refreshToken: z.string().optional(),
  expiresIn: z.number().optional(),
});

export const LoginResponseSchema = z.object({
  user: z.object({
    id: z.string(),
    username: z.string(),
    displayName: z.string(),
    email: z.string().email(),
    avatarUrl: z.string().url().optional(),
  }),
  token: z.string(),
  expiresIn: z.string(),
});

// Type exports
export type OAuthProvider = z.infer<typeof OAuthProviderSchema>;
export type OAuthProfile = z.infer<typeof OAuthProfileSchema>;
export type AuthTokens = z.infer<typeof AuthTokensSchema>;
export type LoginResponse = z.infer<typeof LoginResponseSchema>;
