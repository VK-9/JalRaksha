import { CONFIG } from "./config";

const ipHits = new Map<string, number[]>();
const recentSubmissions = new Map<string, number>();

export interface RateLimitCheck {
  allowed: boolean;
  reason?: "rate_limited" | "duplicate";
}

/**
 * Tiny in-memory rate limiter (~5 submissions per IP per 10 min)
 * plus 1-minute duplicate guard on identical rounded coordinates + text.
 */
export function checkSubmissionRateLimit(
  ip: string,
  roundedLat: number,
  roundedLng: number,
  normalizedText: string,
  nowMs: number = Date.now()
): RateLimitCheck {
  // Prune and check IP sliding window
  const windowStart = nowMs - CONFIG.RATE_LIMIT_WINDOW_MS;
  const timestamps = (ipHits.get(ip) ?? []).filter((t) => t > windowStart);

  if (timestamps.length >= CONFIG.RATE_LIMIT_MAX_REQUESTS) {
    ipHits.set(ip, timestamps);
    return { allowed: false, reason: "rate_limited" };
  }

  // Check duplicate submission from same pin within 60 s
  const dedupeKey = `${roundedLat}:${roundedLng}:${normalizedText.toLowerCase()}`;
  const lastSeen = recentSubmissions.get(dedupeKey);
  if (lastSeen !== undefined && nowMs - lastSeen < CONFIG.DEDUPE_WINDOW_MS) {
    return { allowed: false, reason: "duplicate" };
  }

  timestamps.push(nowMs);
  ipHits.set(ip, timestamps);
  recentSubmissions.set(dedupeKey, nowMs);

  // Opportunistic cleanup to keep memory bounded
  if (recentSubmissions.size > 500) {
    for (const [k, ts] of recentSubmissions.entries()) {
      if (nowMs - ts >= CONFIG.DEDUPE_WINDOW_MS) {
        recentSubmissions.delete(k);
      }
    }
  }

  return { allowed: true };
}
