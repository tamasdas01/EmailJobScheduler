// Shared TypeScript types used across frontend components

export type EmailStatus = 'SCHEDULED' | 'QUEUED' | 'SENDING' | 'SENT' | 'FAILED' | 'RATE_LIMITED';

export interface EmailRecord {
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

export interface Sender {
    id: string;
    name: string;
    email: string;
    createdAt: string;
    _count: { emails: number };
}

export interface ApiResponse<T> {
    success: boolean;
    data?: T;
    error?: string;
    message?: string;
}

export interface ScheduleEmailPayload {
    to: string[];
    subject: string;
    body: string;
    scheduledAt: string;
    senderId: string;
    delayBetweenMs?: number;
    maxPerHour?: number;
}
