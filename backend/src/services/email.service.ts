import prisma from '../config/database';
import emailQueue from '../config/bullmq';
import { v4 as uuidv4 } from 'uuid';
import { ScheduleEmailRequest, EmailJobData, EmailResponse } from '../types';
import { env } from '../config/env';

/**
 * Email Service — business logic for scheduling and querying emails.
 *
 * This service:
 * 1. Creates email records in the database
 * 2. Adds delayed jobs to the BullMQ queue
 * 3. Queries scheduled and sent emails for the dashboard
 */

/**
 * Schedule a batch of emails.
 *
 * For a CSV with 500 email addresses:
 * - 500 records are created in the database
 * - 500 BullMQ jobs are added to the queue with staggered delays
 * - The delay between each email = index * delayBetweenMs
 *
 * Example: if scheduledAt = 3 PM and delayBetween = 2 seconds:
 *   Email 1: sent at 3:00:00 PM
 *   Email 2: sent at 3:00:02 PM
 *   Email 3: sent at 3:00:04 PM
 *   ...etc
 */
export async function scheduleEmails(request: ScheduleEmailRequest): Promise<EmailResponse[]> {
    const scheduledTime = new Date(request.scheduledAt);
    const delayBetweenMs = request.delayBetweenMs || env.MIN_DELAY_BETWEEN_EMAILS_MS;
    const batchId = uuidv4(); // Group all emails from this request

    // Look up the sender
    const sender = await prisma.sender.findUnique({
        where: { id: request.senderId },
    });
    if (!sender) {
        throw new Error(`Sender not found: ${request.senderId}`);
    }

    const results: EmailResponse[] = [];

    for (let i = 0; i < request.to.length; i++) {
        const toAddress = request.to[i].trim();
        if (!toAddress) continue;

        // 1. Create the email record in the database
        const email = await prisma.email.create({
            data: {
                toAddress,
                subject: request.subject,
                body: request.body,
                scheduledAt: scheduledTime,
                senderId: sender.id,
                batchId,
                status: 'SCHEDULED',
            },
        });

        // 2. Calculate when this specific email should be sent
        //    Each email is staggered by delayBetweenMs from the previous one
        const emailSendTime = new Date(scheduledTime.getTime() + i * delayBetweenMs);
        const delayMs = Math.max(0, emailSendTime.getTime() - Date.now());

        // 3. Create the BullMQ job data
        const jobData: EmailJobData = {
            emailId: email.id,
            toAddress,
            subject: request.subject,
            body: request.body,
            senderId: sender.id,
            senderEmail: sender.email,
            smtpUser: sender.smtpUser,
            smtpPass: sender.smtpPass,
            batchId,
        };

        // 4. Add the job to the BullMQ queue with a delay
        //    BullMQ will automatically process it after the delay expires
        const job = await emailQueue.add(`send-email-${email.id}`, jobData, {
            delay: delayMs,          // Milliseconds to wait before processing
            jobId: email.id,         // Use email ID as job ID for idempotency
        });

        // 5. Update the email record with the job ID
        await prisma.email.update({
            where: { id: email.id },
            data: {
                jobId: job.id,
                status: 'QUEUED',
            },
        });

        results.push(formatEmailResponse(email, sender.email, sender.name));
    }

    console.log(
        `📋 Scheduled ${results.length} emails in batch ${batchId} ` +
        `starting at ${scheduledTime.toISOString()} ` +
        `with ${delayBetweenMs}ms between each`
    );

    return results;
}

/**
 * Get all scheduled emails (status = SCHEDULED or QUEUED or RATE_LIMITED)
 */
export async function getScheduledEmails(): Promise<EmailResponse[]> {
    const emails = await prisma.email.findMany({
        where: {
            status: { in: ['SCHEDULED', 'QUEUED', 'SENDING', 'RATE_LIMITED'] },
        },
        include: { sender: true },
        orderBy: { scheduledAt: 'asc' },
    });

    return emails.map((e) =>
        formatEmailResponse(e, e.sender.email, e.sender.name)
    );
}

/**
 * Get all sent emails (status = SENT or FAILED)
 */
export async function getSentEmails(): Promise<EmailResponse[]> {
    const emails = await prisma.email.findMany({
        where: {
            status: { in: ['SENT', 'FAILED'] },
        },
        include: { sender: true },
        orderBy: { sentAt: 'desc' },
    });

    return emails.map((e) =>
        formatEmailResponse(e, e.sender.email, e.sender.name)
    );
}

/**
 * Get a single email by ID
 */
export async function getEmailById(id: string): Promise<EmailResponse | null> {
    const email = await prisma.email.findUnique({
        where: { id },
        include: { sender: true },
    });

    if (!email) return null;
    return formatEmailResponse(email, email.sender.email, email.sender.name);
}

/**
 * Format a database email record into an API response
 */
function formatEmailResponse(
    email: any,
    senderEmail: string,
    senderName: string
): EmailResponse {
    return {
        id: email.id,
        toAddress: email.toAddress,
        subject: email.subject,
        body: email.body,
        status: email.status,
        scheduledAt: email.scheduledAt.toISOString(),
        sentAt: email.sentAt ? email.sentAt.toISOString() : null,
        failReason: email.failReason,
        previewUrl: email.previewUrl,
        senderEmail,
        senderName,
        batchId: email.batchId,
        createdAt: email.createdAt.toISOString(),
    };
}
