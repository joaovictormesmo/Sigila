import { createHash } from "node:crypto";

/** Igual ao encode(digest(token, 'sha256'), 'hex') do Postgres. */
export function manageTokenHash(token: string): string {
  return createHash("sha256").update(token, "utf8").digest("hex");
}
