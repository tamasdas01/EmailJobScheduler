'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { EmailRecord } from '@/types';
import { getScheduledEmails } from '@/lib/api';
import Spinner from './ui/Spinner';
import EmptyState from './ui/EmptyState';
import StatusBadge from './ui/StatusBadge';
import { format } from 'date-fns';

export default function ScheduledEmails() {
    const [emails, setEmails] = useState<EmailRecord[]>([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState<string | null>(null);

    const fetchEmails = async () => {
        try {
            setLoading(true);
            const data = await getScheduledEmails();
            setEmails(data);
            setError(null);
        } catch (err) {
            setError('Failed to load scheduled emails');
            console.error(err);
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        fetchEmails();
        // Auto-refresh every 10 seconds
        const interval = setInterval(fetchEmails, 10000);
        return () => clearInterval(interval);
    }, []);

    if (loading && emails.length === 0) return <Spinner />;

    if (error) {
        return (
            <div className="text-center py-8 text-red-500">
                <p>{error}</p>
                <button onClick={fetchEmails} className="mt-2 text-sm text-[#22c55e] hover:underline">
                    Try again
                </button>
            </div>
        );
    }

    if (emails.length === 0) {
        return (
            <EmptyState
                title="No scheduled emails"
                description="Schedule new emails using the 'Compose New Email' button above."
            />
        );
    }

    return (
        <div className="overflow-x-auto">
            <table className="w-full">
                <thead>
                    <tr className="border-b border-gray-200">
                        <th className="text-left py-3 px-4 text-xs font-semibold text-gray-500 uppercase tracking-wider">To</th>
                        <th className="text-left py-3 px-4 text-xs font-semibold text-gray-500 uppercase tracking-wider">Subject</th>
                        <th className="text-left py-3 px-4 text-xs font-semibold text-gray-500 uppercase tracking-wider">Scheduled</th>
                        <th className="text-left py-3 px-4 text-xs font-semibold text-gray-500 uppercase tracking-wider">Sender</th>
                        <th className="text-left py-3 px-4 text-xs font-semibold text-gray-500 uppercase tracking-wider">Status</th>
                        <th className="text-left py-3 px-4 text-xs font-semibold text-gray-500 uppercase tracking-wider">Preview</th>
                    </tr>
                </thead>
                <tbody className="divide-y divide-gray-100">
                    {emails.map((email) => (
                        <tr key={email.id} className="hover:bg-gray-50 transition-colors">
                            <td className="py-3 px-4 text-sm text-gray-900">{email.toAddress}</td>
                            <td className="py-3 px-4 text-sm text-gray-700 max-w-xs truncate">{email.subject}</td>
                            <td className="py-3 px-4 text-sm text-gray-500">
                                {format(new Date(email.scheduledAt), 'MMM d, yyyy h:mm a')}
                            </td>
                            <td className="py-3 px-4 text-sm text-gray-500">{email.senderName}</td>
                            <td className="py-3 px-4">
                                <StatusBadge status={email.status} />
                            </td>
                            <td className="py-3 px-4">
                                <Link
                                    href={`/dashboard/email/${email.id}`}
                                    className="text-sm text-[#22c55e] hover:underline"
                                >
                                    View →
                                </Link>
                            </td>
                        </tr>
                    ))}
                </tbody>
            </table>
            {loading && (
                <div className="text-center py-2 text-xs text-gray-400">Refreshing...</div>
            )}
        </div>
    );
}
