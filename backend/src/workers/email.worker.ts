import { Worker, Job } from 'bullmq';
import { redisConnectionConfig } from '../config/redis';
import { env } from '../config/env';
import prisma from '../config/database';
import { sendEmail } from '../services/smtp.service';
import { checkRateLimit, incrementRateLimit } from '../services/rateLimit.service';
import { EmailJobData } from '../types';

/**
 * BullMQ Email Worker
 *
 * This is the "engine" of the scheduler. It:
 * 1. Picks up jobs from the email queue
 * 2. Checks if the sender has hit their hourly rate limit
 * 3. If rate-limited → delays the job to the next available window
 * 4. If allowed → sends the email via Ethereal SMTP
 * 5. Updates the database with the result (sent/failed)
 * 6. Adds a minimum delay between consecutive sends
 *
 * KEY PROPERTY: PERSISTENCE
 * - Jobs are stored in Redis (which has persistence enabled via docker-compose)
 * - If the server restarts, the worker reconnects and picks up where it left off
 * - Jobs are NOT lost — BullMQ handles this automatically
 *
 * KEY PROPERTY: IDEMPOTENCY
 * - Each email in the DB has a unique jobId
 * - Before processing, we check if the email is still in SCHEDULED/QUEUED status
 * - If it's already SENT, we skip it (no duplicate sends)
 */

async function processEmailJob(job: Job<EmailJobData>): Promise<void> {
    const { emailId, toAddress, subject, body, senderId, senderEmail, smtpUser, smtpPass } = job.data;

    console.log(`📧 Processing job ${job.id} — sending to ${toAddress}`);

    // ---- IDEMPOTENCY CHECK ----
    // Make sure this email hasn't already been sent (e.g., after a restart)
    const email = await prisma.email.findUnique({ where: { id: emailId } });
    if (!email) {
        console.log(`⚠️ Email ${emailId} not found in DB — skipping`);
        return;
    }
    if (email.status === 'SENT') {
        console.log(`✅ Email ${emailId} already sent — skipping (idempotent)`);
        return;
    }
    if (email.status === 'FAILED' && !job.attemptsMade) {
        console.log(`❌ Email ${emailId} already failed — skipping`);
        return;
    }

    // ---- RATE LIMIT CHECK ----
    const rateCheck = await checkRateLimit(senderId);
    if (!rateCheck.allowed) {
        console.log(
            `⏳ Rate limit hit for sender ${senderId} (${rateCheck.currentCount} sent this hour). ` +
            `Rescheduling in ${Math.round(rateCheck.retryAfterMs / 1000)}s`
        );

        // Update status to RATE_LIMITED
        await prisma.email.update({
            where: { id: emailId },
            data: { status: 'RATE_LIMITED' },
        });

        // Delay this job until the next hour window
        // moveToDelayed is the BullMQ way to reschedule a job
        await job.moveToDelayed(Date.now() + rateCheck.retryAfterMs);
        // Throw a special error to tell BullMQ to NOT count this as a failed attempt
        throw new Error(`RATE_LIMITED: Rescheduled for ${Math.round(rateCheck.retryAfterMs / 1000)}s`);
    }

    // ---- SEND THE EMAIL ----
    try {
        // Mark as SENDING
        await prisma.email.update({
            where: { id: emailId },
            data: { status: 'SENDING' },
        });

        // Actually send via Ethereal SMTP
        const result = await sendEmail({
            from: senderEmail,
            to: toAddress,
            subject,
            body,
            smtpUser,
            smtpPass,
        });

        // Increment the rate limit counter (this sender sent one more email this hour)
        await incrementRateLimit(senderId);

        // Mark as SENT in the database
        await prisma.email.update({
            where: { id: emailId },
            data: {
                status: 'SENT',
                sentAt: new Date(),
                previewUrl: result.previewUrl ? String(result.previewUrl) : null,
            },
        });

        console.log(`✅ Email ${emailId} sent to ${toAddress} — Preview: ${result.previewUrl}`);

        // ---- MINIMUM DELAY ----
        // Wait between sends to mimic real-world SMTP provider throttling
        await sleep(env.MIN_DELAY_BETWEEN_EMAILS_MS);

    } catch (error) {
        const errorMessage = error instanceof Error ? error.message : String(error);

        // Don't mark as FAILED if it's a rate limit reschedule
        if (errorMessage.startsWith('RATE_LIMITED:')) {
            throw error; // Let BullMQ handle the delay
        }

        // Mark as FAILED in the database
        await prisma.email.update({
            where: { id: emailId },
            data: {
                status: 'FAILED',
                failReason: errorMessage,
            },
        });

        console.error(`❌ Failed to send email ${emailId}: ${errorMessage}`);
        throw error; // BullMQ will retry based on attempts config
    }
}

function sleep(ms: number): Promise<void> {
    return new Promise((resolve) => setTimeout(resolve, ms));
}

/**
 * Start the BullMQ worker.
 * Called once when the server starts.
 */
export function startEmailWorker(): Worker {
    const worker = new Worker('email-queue', processEmailJob, {
        connection: redisConnectionConfig,
        concurrency: env.WORKER_CONCURRENCY, // Process N jobs in parallel
    });

    worker.on('completed', (job) => {
        console.log(`✅ Job ${job.id} completed`);
    });

    worker.on('failed', (job, error) => {
        if (error.message.startsWith('RATE_LIMITED:')) {
            console.log(`⏳ Job ${job?.id} delayed (rate limited)`);
        } else {
            console.error(`❌ Job ${job?.id} failed: ${error.message}`);
        }
    });

    worker.on('error', (error) => {
        console.error('Worker error:', error);
    });

    console.log(`🚀 Email worker started with concurrency: ${env.WORKER_CONCURRENCY}`);
    return worker;
}
