'use client';

import { EmailStatus } from '@/types';

const statusConfig: Record<EmailStatus, { label: string; color: string; bg: string }> = {
    SCHEDULED: { label: 'Scheduled', color: 'text-blue-700', bg: 'bg-blue-100' },
    QUEUED: { label: 'Queued', color: 'text-yellow-700', bg: 'bg-yellow-100' },
    SENDING: { label: 'Sending', color: 'text-orange-700', bg: 'bg-orange-100' },
    SENT: { label: 'Sent', color: 'text-green-700', bg: 'bg-green-100' },
    FAILED: { label: 'Failed', color: 'text-red-700', bg: 'bg-red-100' },
    RATE_LIMITED: { label: 'Rate Limited', color: 'text-purple-700', bg: 'bg-purple-100' },
};

export default function StatusBadge({ status }: { status: EmailStatus }) {
    const config = statusConfig[status] || statusConfig.SCHEDULED;

    return (
        <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${config.color} ${config.bg}`}>
            {status === 'SENDING' && (
                <span className="w-1.5 h-1.5 bg-orange-500 rounded-full mr-1.5 animate-pulse" />
            )}
            {config.label}
        </span>
    );
}
