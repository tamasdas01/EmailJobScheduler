'use client';

import { useSession } from 'next-auth/react';
import { useRouter } from 'next/navigation';
import { useEffect, useState } from 'react';
import Header from '@/components/Header';
import ScheduledEmails from '@/components/ScheduledEmails';
import SentEmails from '@/components/SentEmails';
import ComposeEmail from '@/components/ComposeEmail';
import Button from '@/components/ui/Button';

type Tab = 'scheduled' | 'sent';

export default function DashboardPage() {
    const { data: session, status } = useSession();
    const router = useRouter();
    const [activeTab, setActiveTab] = useState<Tab>('scheduled');
    const [composeOpen, setComposeOpen] = useState(false);
    const [refreshKey, setRefreshKey] = useState(0);

    // Redirect to login if not authenticated
    useEffect(() => {
        if (status === 'unauthenticated') {
            router.push('/');
        }
    }, [status, router]);

    if (status === 'loading') {
        return (
            <div className="min-h-screen flex items-center justify-center bg-gray-50">
                <div className="animate-spin h-8 w-8 border-4 border-[#22c55e] border-t-transparent rounded-full" />
            </div>
        );
    }

    if (!session) return null;

    const triggerRefresh = () => {
        setRefreshKey((k) => k + 1);
    };

    return (
        <div className="min-h-screen bg-gray-50">
            <Header />

            <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
                {/* Top Bar */}
                <div className="flex items-center justify-between mb-6">
                    <div>
                        <h1 className="text-2xl font-bold text-gray-900">Email Scheduler</h1>
                        <p className="text-sm text-gray-500 mt-1">Manage and schedule your email campaigns</p>
                    </div>
                    <Button onClick={() => setComposeOpen(true)} size="lg">
                        <svg className="w-5 h-5 mr-2" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
                        </svg>
                        Compose New Email
                    </Button>
                </div>

                {/* Tabs */}
                <div className="bg-white rounded-xl shadow-sm border border-gray-200 overflow-hidden">
                    <div className="flex border-b border-gray-200">
                        <button
                            onClick={() => setActiveTab('scheduled')}
                            className={`flex-1 px-6 py-3.5 text-sm font-medium transition-colors relative
                ${activeTab === 'scheduled'
                                    ? 'text-[#22c55e]'
                                    : 'text-gray-500 hover:text-gray-700'
                                }`}
                        >
                            Scheduled Emails
                            {activeTab === 'scheduled' && (
                                <div className="absolute bottom-0 left-0 right-0 h-0.5 bg-[#22c55e]" />
                            )}
                        </button>
                        <button
                            onClick={() => setActiveTab('sent')}
                            className={`flex-1 px-6 py-3.5 text-sm font-medium transition-colors relative
                ${activeTab === 'sent'
                                    ? 'text-[#22c55e]'
                                    : 'text-gray-500 hover:text-gray-700'
                                }`}
                        >
                            Sent Emails
                            {activeTab === 'sent' && (
                                <div className="absolute bottom-0 left-0 right-0 h-0.5 bg-[#22c55e]" />
                            )}
                        </button>
                    </div>

                    {/* Tab Content */}
                    <div className="p-0" key={refreshKey}>
                        {activeTab === 'scheduled' && <ScheduledEmails />}
                        {activeTab === 'sent' && <SentEmails />}
                    </div>
                </div>
            </main>

            {/* Compose Modal */}
            <ComposeEmail
                isOpen={composeOpen}
                onClose={() => setComposeOpen(false)}
                onScheduled={triggerRefresh}
            />
        </div>
    );
}
