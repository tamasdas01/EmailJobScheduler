'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { EmailRecord } from '@/types';
import { getEmailById } from '@/lib/api';
import Spinner from './ui/Spinner';
import StatusBadge from './ui/StatusBadge';
import { format } from 'date-fns';

interface EmailDetailProps {
    emailId: string;
}

export default function EmailDetail({ emailId }: EmailDetailProps) {
    const router = useRouter();
    const [email, setEmail] = useState<EmailRecord | null>(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState<string | null>(null);

    useEffect(() => {
        const fetchEmail = async () => {
            try {
                setLoading(true);
                const data = await getEmailById(emailId);
                setEmail(data);
                setError(null);
            } catch (err) {
                setError('Failed to load email details');
                console.error(err);
            } finally {
                setLoading(false);
            }
        };
        fetchEmail();
    }, [emailId]);

    if (loading) {
        return (
            <div className="flex items-center justify-center py-20">
                <Spinner />
            </div>
        );
    }

    if (error || !email) {
        return (
            <div className="max-w-4xl mx-auto px-4 py-12 text-center">
                <div className="bg-white rounded-2xl shadow-sm border border-gray-200 p-12">
                    <svg className="w-16 h-16 text-gray-300 mx-auto mb-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M3 8l7.89 5.26a2 2 0 002.22 0L21 8M5 19h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z" />
                    </svg>
                    <p className="text-gray-500 text-lg">{error || 'Email not found'}</p>
                    <button
                        onClick={() => router.push('/dashboard')}
                        className="mt-4 text-sm text-[#22c55e] hover:underline"
                    >
                        ← Back to Dashboard
                    </button>
                </div>
            </div>
        );
    }

    // Get sender initials for avatar
    const senderInitial = email.senderName?.charAt(0)?.toUpperCase() || 'S';

    // Generate a stable color from sender name
    const avatarColors = [
        'bg-emerald-500', 'bg-blue-500', 'bg-purple-500',
        'bg-orange-500', 'bg-pink-500', 'bg-teal-500',
    ];
    const colorIndex = email.senderName
        ? email.senderName.charCodeAt(0) % avatarColors.length
        : 0;
    const avatarColor = avatarColors[colorIndex];

    // Format the date
    const displayDate = email.sentAt
        ? format(new Date(email.sentAt), 'MMM d, h:mm a')
        : email.scheduledAt
            ? format(new Date(email.scheduledAt), 'MMM d, h:mm a')
            : '';

    return (
        <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
            {/* Email Card */}
            <div className="bg-white rounded-2xl shadow-sm border border-gray-200 overflow-hidden">

                {/* Top Bar — Subject + Actions */}
                <div className="flex items-center justify-between px-6 py-4 border-b border-gray-100">
                    <div className="flex items-center gap-3 min-w-0">
                        <button
                            onClick={() => router.push('/dashboard')}
                            className="flex-shrink-0 p-1.5 -ml-1.5 rounded-lg hover:bg-gray-100 transition-colors"
                            title="Back to Dashboard"
                        >
                            <svg className="w-5 h-5 text-gray-600" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10 19l-7-7m0 0l7-7m-7 7h18" />
                            </svg>
                        </button>
                        <h1 className="text-lg font-semibold text-gray-900 truncate">
                            {email.subject}
                        </h1>
                    </div>

                    {/* Action Buttons */}
                    <div className="flex items-center gap-1 flex-shrink-0 ml-4">
                        {/* Star */}
                        <button className="p-2 rounded-lg hover:bg-gray-100 transition-colors" title="Star">
                            <svg className="w-5 h-5 text-gray-400 hover:text-yellow-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M11.049 2.927c.3-.921 1.603-.921 1.902 0l1.519 4.674a1 1 0 00.95.69h4.915c.969 0 1.371 1.24.588 1.81l-3.976 2.888a1 1 0 00-.363 1.118l1.518 4.674c.3.922-.755 1.688-1.538 1.118l-3.976-2.888a1 1 0 00-1.176 0l-3.976 2.888c-.783.57-1.838-.197-1.538-1.118l1.518-4.674a1 1 0 00-.363-1.118l-3.976-2.888c-.784-.57-.38-1.81.588-1.81h4.914a1 1 0 00.951-.69l1.519-4.674z" />
                            </svg>
                        </button>
                        {/* Archive */}
                        <button className="p-2 rounded-lg hover:bg-gray-100 transition-colors" title="Archive">
                            <svg className="w-5 h-5 text-gray-400 hover:text-gray-600" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 8h14M5 8a2 2 0 110-4h14a2 2 0 110 4M5 8v10a2 2 0 002 2h10a2 2 0 002-2V8m-9 4h4" />
                            </svg>
                        </button>
                        {/* Delete */}
                        <button className="p-2 rounded-lg hover:bg-gray-100 transition-colors" title="Delete">
                            <svg className="w-5 h-5 text-gray-400 hover:text-red-500" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                            </svg>
                        </button>
                    </div>
                </div>

                {/* Sender Info */}
                <div className="px-6 py-4 border-b border-gray-50">
                    <div className="flex items-start justify-between">
                        <div className="flex items-center gap-3">
                            {/* Avatar */}
                            <div className={`w-10 h-10 rounded-full ${avatarColor} flex items-center justify-center flex-shrink-0`}>
                                <span className="text-white font-semibold text-sm">{senderInitial}</span>
                            </div>
                            {/* Name + Email */}
                            <div>
                                <div className="flex items-center gap-2">
                                    <span className="font-semibold text-sm text-gray-900">{email.senderName}</span>
                                    <span className="text-xs text-gray-400">&lt;{email.senderEmail}&gt;</span>
                                </div>
                                <p className="text-xs text-gray-400 mt-0.5">
                                    to {email.toAddress}
                                </p>
                            </div>
                        </div>
                        {/* Date + Status */}
                        <div className="flex items-center gap-3 flex-shrink-0">
                            <StatusBadge status={email.status} />
                            <span className="text-xs text-gray-400">{displayDate}</span>
                        </div>
                    </div>
                </div>

                {/* Email Body */}
                <div className="px-6 py-6">
                    <div
                        className="prose prose-sm max-w-none text-gray-700
                            prose-headings:text-gray-900 prose-a:text-[#22c55e]
                            prose-blockquote:border-l-yellow-400 prose-blockquote:bg-yellow-50
                            prose-blockquote:py-2 prose-blockquote:px-4 prose-blockquote:rounded-r-lg
                            prose-blockquote:not-italic prose-blockquote:text-gray-700
                            prose-img:rounded-lg prose-img:shadow-sm"
                        dangerouslySetInnerHTML={{ __html: email.body }}
                    />
                </div>

                {/* Footer — Ethereal Preview Link */}
                {email.previewUrl && (
                    <div className="px-6 py-3 bg-gray-50 border-t border-gray-100">
                        <a
                            href={email.previewUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center gap-1.5 text-xs text-[#22c55e] hover:underline"
                        >
                            <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10 6H6a2 2 0 00-2 2v10a2 2 0 002 2h10a2 2 0 002-2v-4M14 4h6m0 0v6m0-6L10 14" />
                            </svg>
                            View on Ethereal Mail
                        </a>
                    </div>
                )}

                {/* Fail Reason */}
                {email.failReason && (
                    <div className="px-6 py-3 bg-red-50 border-t border-red-100">
                        <p className="text-xs text-red-600">
                            <span className="font-medium">Error:</span> {email.failReason}
                        </p>
                    </div>
                )}
            </div>
        </div>
    );
}
