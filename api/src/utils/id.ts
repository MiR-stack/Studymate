import { randomBytes } from "crypto";

/**
 * Generate a random ID using crypto.randomBytes
 * Format: prefix_base62randomstring
 */
export function generateId(prefix: string): string {
  const bytes = randomBytes(12);
  const base62 = bytes.toString("base64url").replace(/[^a-zA-Z0-9]/g, "").slice(0, 16);
  return `${prefix}_${base62}`;
}

export const createUserId = () => generateId("usr");
export const createSetId = () => generateId("set");
export const createCardId = () => generateId("crd");
export const createFolderId = () => generateId("fld");
export const createClassId = () => generateId("cls");
export const createSessionId = () => generateId("ssn");
export const createReviewLogId = () => generateId("rvw");
