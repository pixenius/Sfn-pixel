import { randomInt } from "node:crypto";

export function generateId(): string {
  // Generate a unique ID using crypto random (URL-safe base64)
  const bytes = new Uint8Array(12);
  if (typeof window !== "undefined" && window.crypto) {
    window.crypto.getRandomValues(bytes);
  } else {
    for (let i = 0; i < bytes.length; i++) {
      bytes[i] = randomInt(256);
    }
  }

  return Array.from(bytes)
    .map((b) => b.toString(16).padStart(2, "0"))
    .join("");
}
