import { Queue } from 'bullmq';
import { redisConnectionConfig } from './redis';

// The email queue — all scheduled email jobs go here
export const emailQueue = new Queue('email-queue', {
    connection: redisConnectionConfig,
    defaultJobOptions: {
        attempts: 3,                    // Retry up to 3 times on failure
        backoff: {
            type: 'exponential',          // Wait longer between each retry
            delay: 5000,                  // Start with 5 second delay
        },
        removeOnComplete: {
            count: 1000,                  // Keep last 1000 completed jobs for reference
        },
        removeOnFail: {
            count: 5000,                  // Keep last 5000 failed jobs for debugging
        },
    },
});

export default emailQueue;
