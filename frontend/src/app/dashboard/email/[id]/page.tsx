'use client';

import { useSession } from 'next-auth/react';
import { useRouter, useParams } from 'next/navigation';
import { useEffect } from 'react';
import Header from '@/components/Header';
import EmailDetail from '@/components/EmailDetail';

export default function EmailDetailPage() {
    const { data: session, status } = useSession();
    const router = useRouter();
    const params = useParams();
    const emailId = params.id as string;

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

    return (
        <div className="min-h-screen bg-gray-50">
            <Header />
            <main>
                <EmailDetail emailId={emailId} />
            </main>
        </div>
    );
}
