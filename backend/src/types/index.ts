import { EmailStatus } from '@prisma/client';

// ---- API Request Types ----

export interface ScheduleEmailRequest {
    to: string[];              // Array of recipient emails
    subject: string;
    body: string;
    scheduledAt: string;       // ISO 8601 date string
    senderId: string;          // Which sender account to use
    delayBetweenMs?: number;   // Override delay between emails
    maxPerHour?: number;       // Override hourly rate limit
}

export interface CreateSenderRequest {
    name: string;
    email: string;
    smtpUser: string;
    smtpPass: string;
}

// ---- API Response Types ----

export interface EmailResponse {
    id: string;
    toAddress: string;
    subject: string;
    body: string;
    status: EmailStatus;
    scheduledAt: string;
    sentAt: string | null;
    failReason: string | null;
    previewUrl: string | null;
    senderEmail: string;
    senderName: string;
    batchId: string | null;
    createdAt: string;
}

export interface ApiResponse<T> {
    success: boolean;
    data?: T;
    error?: string;
    message?: string;
}

// ---- BullMQ Job Types ----

export interface EmailJobData {
    emailId: string;           // Database record ID
    toAddress: string;
    subject: string;
    body: string;
    senderId: string;
    senderEmail: string;
    smtpUser: string;
    smtpPass: string;
    batchId: string | null;
}
