import { env } from './env';

// Redis connection config object
// We use a plain config object instead of an IORedis instance because
// BullMQ bundles its own version of ioredis internally, and passing
// an external IORedis instance can cause version mismatch type errors.
// Check if we're using Upstash (they require TLS)
const isUpstash = env.REDIS_HOST.includes('upstash.io');

export const redisConnectionConfig = {
    host: env.REDIS_HOST,
    port: env.REDIS_PORT,
    password: env.REDIS_PASSWORD,
    tls: isUpstash ? {} : undefined,
    maxRetriesPerRequest: null as null, // Required by BullMQ
};

// For non-BullMQ Redis operations (rate limiting, etc.)
// We use dynamic import to get ioredis from bullmq's dependencies
import IORedis from 'ioredis';
export const redis = new IORedis({
    host: env.REDIS_HOST,
    port: env.REDIS_PORT,
    password: env.REDIS_PASSWORD,
    tls: isUpstash ? {} : undefined,
});
