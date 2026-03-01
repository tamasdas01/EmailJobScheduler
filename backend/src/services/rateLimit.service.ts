import { redis } from '../config/redis';
import { env } from '../config/env';

/**
 * Rate Limit Service — Redis-backed per-sender hourly limiting.
 *
 * HOW IT WORKS:
 * - For each sender, we track how many emails they've sent in the current hour
 * - The "hour window" is just the current hour rounded down (e.g., 14:00-14:59)
 * - We use Redis keys like "ratelimit:sender123:2026-03-01T14" 
 * - Each key auto-expires after 2 hours (self-cleaning)
 * - When the limit is hit, we calculate how long to wait until the next hour
 *
 * WHY REDIS?
 * - Works across multiple workers/instances (shared state)
 * - Survives server restarts (persistent)
 * - Very fast (in-memory)
 */

/**
 * Get the current hour window key (e.g., "2026-03-01T14")
 */
function getHourWindow(date: Date = new Date()): string {
    return date.toISOString().slice(0, 13); // "2026-03-01T14"
}

/**
 * Get the Redis key for rate limiting a specific sender in a specific hour
 */
function getRateLimitKey(senderId: string, hourWindow?: string): string {
    const window = hourWindow || getHourWindow();
    return `ratelimit:${senderId}:${window}`;
}

/**
 * Check if a sender can send another email right now.
 * Returns { allowed: true } or { allowed: false, retryAfterMs: number }
 */
export async function checkRateLimit(
    senderId: string,
    maxPerHour?: number
): Promise<{ allowed: boolean; retryAfterMs: number; currentCount: number }> {
    const limit = maxPerHour || env.MAX_EMAILS_PER_HOUR_PER_SENDER;
    const key = getRateLimitKey(senderId);

    // Get current count for this sender in this hour window
    const currentCount = parseInt(await redis.get(key) || '0', 10);

    if (currentCount >= limit) {
        // Calculate milliseconds until the next hour starts
        const now = new Date();
        const nextHour = new Date(now);
        nextHour.setHours(nextHour.getHours() + 1, 0, 0, 0); // Next hour, 0 minutes
        const retryAfterMs = nextHour.getTime() - now.getTime();

        return {
            allowed: false,
            retryAfterMs,
            currentCount,
        };
    }

    return {
        allowed: true,
        retryAfterMs: 0,
        currentCount,
    };
}

/**
 * Increment the rate limit counter after successfully sending an email.
 * The key auto-expires after 2 hours so old data cleans itself up.
 */
export async function incrementRateLimit(senderId: string): Promise<number> {
    const key = getRateLimitKey(senderId);

    // Increment the counter
    const newCount = await redis.incr(key);

    // Set expiry to 2 hours (7200 seconds) if this is the first email in this window
    if (newCount === 1) {
        await redis.expire(key, 7200);
    }

    return newCount;
}

/**
 * Get the current rate limit status for a sender (for API/dashboard display)
 */
export async function getRateLimitStatus(senderId: string): Promise<{
    currentCount: number;
    limit: number;
    remaining: number;
    windowResetAt: string;
}> {
    const limit = env.MAX_EMAILS_PER_HOUR_PER_SENDER;
    const key = getRateLimitKey(senderId);
    const currentCount = parseInt(await redis.get(key) || '0', 10);

    const now = new Date();
    const resetAt = new Date(now);
    resetAt.setHours(resetAt.getHours() + 1, 0, 0, 0);

    return {
        currentCount,
        limit,
        remaining: Math.max(0, limit - currentCount),
        windowResetAt: resetAt.toISOString(),
    };
}
