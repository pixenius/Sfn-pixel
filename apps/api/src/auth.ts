import { pbkdf2Sync, randomBytes, randomUUID, timingSafeEqual } from "crypto";
import type { AuthUser, RegisterInput } from "@sfn-ink-suite/contracts";
import type { StoredSession, StoredUser } from "./store";

const PBKDF2_ITERATIONS = 120_000;
const PBKDF2_KEY_LENGTH = 32;
const PBKDF2_DIGEST = "sha256";

export class ApiError extends Error {
  constructor(
    public readonly statusCode: number,
    public readonly errors: Record<string, string[]>,
  ) {
    super(Object.values(errors)[0]?.[0] ?? "API.SOMETHING_WRONG");
  }
}

export function normalizeEmail(email: string): string {
  return email.trim().toLowerCase();
}

export function validateRegisterInput(input: Partial<RegisterInput>): RegisterInput {
  const errors: Record<string, string[]> = {};
  const name = String(input.name ?? "").trim();
  const email = normalizeEmail(String(input.email ?? ""));
  const password = String(input.password ?? "");
  const passwordConfirmation = String(input.password_confirmation ?? "");

  if (!name) {
    errors.name = ["API.NAME.REQUIRED"];
  }
  if (!email || !email.includes("@")) {
    errors.email = ["API.EMAIL.FORMAT"];
  }
  if (password.length < 6) {
    errors.password = ["API.MIN_6"];
  }
  if (passwordConfirmation !== password) {
    errors.password_confirmation = ["API.PASSWORD.MATCH"];
  }

  if (Object.keys(errors).length > 0) {
    throw new ApiError(422, errors);
  }

  return {
    name,
    email,
    password,
    password_confirmation: passwordConfirmation,
    newsletter: Boolean(input.newsletter),
  };
}

export function hashPassword(password: string): string {
  const salt = randomBytes(16).toString("hex");
  const hash = pbkdf2Sync(password, salt, PBKDF2_ITERATIONS, PBKDF2_KEY_LENGTH, PBKDF2_DIGEST).toString("hex");
  return `pbkdf2:${PBKDF2_ITERATIONS}:${salt}:${hash}`;
}

export function verifyPassword(password: string, encoded: string): boolean {
  const [scheme, iterationsText, salt, hash] = encoded.split(":");

  if (scheme !== "pbkdf2" || !iterationsText || !salt || !hash) {
    return false;
  }

  const actual = pbkdf2Sync(password, salt, Number(iterationsText), PBKDF2_KEY_LENGTH, PBKDF2_DIGEST);
  const expected = Buffer.from(hash, "hex");

  return expected.length === actual.length && timingSafeEqual(expected, actual);
}

export function toPublicUser(user: StoredUser): AuthUser {
  return {
    id: user.id,
    name: user.name,
    email: user.email,
    newsletter: user.newsletter,
    createdAt: user.createdAt,
  };
}

export function createStoredUser(input: RegisterInput): StoredUser {
  return {
    id: randomUUID(),
    name: input.name,
    email: input.email,
    passwordHash: hashPassword(input.password),
    newsletter: input.newsletter,
    createdAt: new Date().toISOString(),
  };
}

export function createSession(userId: string, tokenTtlMs: number): StoredSession {
  return {
    token: randomBytes(32).toString("base64url"),
    userId,
    createdAt: new Date().toISOString(),
    expiresAt: new Date(Date.now() + tokenTtlMs).toISOString(),
  };
}
