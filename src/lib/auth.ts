import { CONFIG } from "./config";

const encoder = new TextEncoder();

function toHex(buffer: ArrayBuffer): string {
  return Array.from(new Uint8Array(buffer))
    .map((b) => b.toString(16).padStart(2, "0"))
    .join("");
}

/**
 * Constant-time string comparison using SHA-256 digests via Web Crypto API.
 * Safe in both Edge middleware and Node.js route handlers.
 */
export async function constantTimeEqual(a: string, b: string): Promise<boolean> {
  const [hashA, hashB] = await Promise.all([
    crypto.subtle.digest("SHA-256", encoder.encode(a)),
    crypto.subtle.digest("SHA-256", encoder.encode(b)),
  ]);
  const bytesA = new Uint8Array(hashA);
  const bytesB = new Uint8Array(hashB);
  let diff = 0;
  for (let i = 0; i < bytesA.length; i++) {
    diff |= bytesA[i] ^ bytesB[i];
  }
  return diff === 0;
}

async function signPayload(payload: string, secret: string): Promise<string> {
  const key = await crypto.subtle.importKey(
    "raw",
    encoder.encode(secret),
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["sign"]
  );
  const signature = await crypto.subtle.sign(
    "HMAC",
    key,
    encoder.encode(payload)
  );
  return toHex(signature);
}

export async function createSessionToken(secret: string): Promise<string> {
  const issuedAt = Math.floor(Date.now() / 1000);
  const nonceBytes = new Uint8Array(16);
  crypto.getRandomValues(nonceBytes);
  const nonce = toHex(nonceBytes.buffer);
  const payload = `officer.${issuedAt}.${nonce}`;
  const sig = await signPayload(payload, secret);
  return `${payload}.${sig}`;
}

export async function verifySessionToken(
  token: string | undefined,
  secret: string | undefined
): Promise<boolean> {
  if (!token || !secret) {
    return false;
  }

  const parts = token.split(".");
  if (parts.length !== 4 || parts[0] !== "officer") {
    return false;
  }

  const issuedAt = Number(parts[1]);
  if (!Number.isFinite(issuedAt)) {
    return false;
  }

  const nowSec = Math.floor(Date.now() / 1000);
  if (nowSec - issuedAt > CONFIG.AUTH_SESSION_MAX_AGE_S || issuedAt > nowSec + 60) {
    return false;
  }

  const payload = `${parts[0]}.${parts[1]}.${parts[2]}`;
  const expectedSig = await signPayload(payload, secret);
  return constantTimeEqual(parts[3], expectedSig);
}
