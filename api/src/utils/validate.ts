import type { z } from "zod";
import { ValidationError } from "./errors";

export function parseBody<T>(schema: z.ZodType<T>, data: unknown): T {
  const result = schema.safeParse(data);
  if (!result.success) {
    const issue = result.error.issues[0];
    const path = issue?.path?.length ? `${issue.path.join(".")}: ` : "";
    throw new ValidationError(`${path}${issue?.message ?? "Validation failed"}`);
  }
  return result.data;
}
