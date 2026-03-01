'use client';

import { useState, useCallback } from 'react';
import Papa from 'papaparse';
import Button from './ui/Button';
import Input from './ui/Input';
import Modal from './ui/Modal';
import { scheduleEmails, getSenders, createSender } from '@/lib/api';
import { Sender } from '@/types';
import toast from 'react-hot-toast';

interface ComposeEmailProps {
    isOpen: boolean;
    onClose: () => void;
    onScheduled: () => void;
}

export default function ComposeEmail({ isOpen, onClose, onScheduled }: ComposeEmailProps) {
    const [subject, setSubject] = useState('');
    const [body, setBody] = useState('');
    const [emailAddresses, setEmailAddresses] = useState<string[]>([]);
    const [scheduledAt, setScheduledAt] = useState('');
    const [delayBetween, setDelayBetween] = useState('2');
    const [maxPerHour, setMaxPerHour] = useState('200');
    const [senderId, setSenderId] = useState('');
    const [senders, setSenders] = useState<Sender[]>([]);
    const [loading, setLoading] = useState(false);
    const [loadingSenders, setLoadingSenders] = useState(false);
    const [csvFileName, setCsvFileName] = useState('');

    // Fetch senders when modal opens
    const fetchSenders = useCallback(async () => {
        setLoadingSenders(true);
        try {
            const data = await getSenders();
            setSenders(data);
            if (data.length > 0 && !senderId) {
                setSenderId(data[0].id);
            }
        } catch {
            toast.error('Failed to load senders');
        } finally {
            setLoadingSenders(false);
        }
    }, [senderId]);

    // Called when modal opens
    const handleOpen = () => {
        fetchSenders();
    };

    // Handle CSV file upload
    const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
        const file = e.target.files?.[0];
        if (!file) return;

        setCsvFileName(file.name);

        // Parse CSV file
        Papa.parse(file, {
            complete: (results) => {
                const emails: string[] = [];
                results.data.forEach((row: any) => {
                    // Look for email in each row (handle different column names)
                    const values = Array.isArray(row) ? row : Object.values(row);
                    values.forEach((val: any) => {
                        const str = String(val).trim();
                        // Basic email validation
                        if (str.includes('@') && str.includes('.')) {
                            emails.push(str);
                        }
                    });
                });
                const uniqueEmails = [...new Set(emails)];
                setEmailAddresses(uniqueEmails);
                toast.success(`Found ${uniqueEmails.length} email addresses`);
            },
            header: true,
            skipEmptyLines: true,
        });
    };

    // Handle creating a new sender
    const handleCreateSender = async () => {
        const name = prompt('Enter sender name (e.g., "Marketing Team"):');
        if (!name) return;

        try {
            const sender = await createSender(name);
            toast.success(`Created sender: ${sender.email}`);
            await fetchSenders();
            setSenderId(sender.id);
        } catch {
            toast.error('Failed to create sender');
        }
    };

    // Handle form submission
    const handleSubmit = async () => {
        // Validation
        if (emailAddresses.length === 0) {
            toast.error('Please upload a CSV with email addresses');
            return;
        }
        if (!subject.trim()) {
            toast.error('Subject is required');
            return;
        }
        if (!body.trim()) {
            toast.error('Body is required');
            return;
        }
        if (!scheduledAt) {
            toast.error('Scheduled time is required');
            return;
        }
        if (!senderId) {
            toast.error('Please select or create a sender');
            return;
        }

        setLoading(true);
        try {
            await scheduleEmails({
                to: emailAddresses,
                subject,
                body,
                scheduledAt: new Date(scheduledAt).toISOString(),
                senderId,
                delayBetweenMs: parseInt(delayBetween) * 1000,
                maxPerHour: parseInt(maxPerHour),
            });

            toast.success(`${emailAddresses.length} emails scheduled!`);

            // Reset form
            setSubject('');
            setBody('');
            setEmailAddresses([]);
            setCsvFileName('');
            setScheduledAt('');

            onScheduled(); // Refresh parent
            onClose();
        } catch (err: any) {
            toast.error(err?.response?.data?.error || 'Failed to schedule emails');
        } finally {
            setLoading(false);
        }
    };

    return (
        <Modal isOpen={isOpen} onClose={onClose} title="Compose New Email" size="xl">
            <div onAnimationStart={handleOpen} className="space-y-5">
                {/* Sender Selection */}
                <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">From (Sender)</label>
                    <div className="flex gap-2">
                        <select
                            value={senderId}
                            onChange={(e) => setSenderId(e.target.value)}
                            className="flex-1 px-3 py-2 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-[#22c55e]"
                            disabled={loadingSenders}
                        >
                            {loadingSenders && <option>Loading senders...</option>}
                            {!loadingSenders && senders.length === 0 && <option value="">No senders — create one →</option>}
                            {senders.map((s) => (
                                <option key={s.id} value={s.id}>{s.name} ({s.email})</option>
                            ))}
                        </select>
                        <Button variant="secondary" size="sm" onClick={handleCreateSender}>
                            + New Sender
                        </Button>
                    </div>
                </div>

                {/* Email Recipients (CSV Upload) */}
                <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                        Email Recipients (CSV Upload)
                    </label>
                    <div className="flex items-center gap-3">
                        <label className="flex items-center gap-2 px-4 py-2 bg-gray-50 border border-gray-300 border-dashed rounded-lg cursor-pointer hover:bg-gray-100 transition-colors">
                            <svg className="w-5 h-5 text-gray-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M7 16a4 4 0 01-.88-7.903A5 5 0 1115.9 6L16 6a5 5 0 011 9.9M15 13l-3-3m0 0l-3 3m3-3v12" />
                            </svg>
                            <span className="text-sm text-gray-600">
                                {csvFileName || 'Upload CSV file'}
                            </span>
                            <input
                                type="file"
                                accept=".csv,.txt"
                                onChange={handleFileUpload}
                                className="hidden"
                            />
                        </label>
                        {emailAddresses.length > 0 && (
                            <span className="text-sm font-medium text-[#22c55e]">
                                {emailAddresses.length} emails found
                            </span>
                        )}
                    </div>
                </div>

                {/* Subject */}
                <Input
                    label="Subject"
                    value={subject}
                    onChange={(e) => setSubject(e.target.value)}
                    placeholder="Enter email subject"
                />

                {/* Body */}
                <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">Body</label>
                    <textarea
                        value={body}
                        onChange={(e) => setBody(e.target.value)}
                        placeholder="Enter email body (HTML supported)"
                        rows={6}
                        className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm text-gray-900
              placeholder:text-gray-400 focus:outline-none focus:ring-2 focus:ring-[#22c55e] 
              focus:border-transparent transition-all duration-200 resize-y"
                    />
                </div>

                {/* Scheduling Options */}
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 p-4 bg-gray-50 rounded-lg">
                    <div>
                        <label className="block text-sm font-medium text-gray-700 mb-1">Start Time</label>
                        <input
                            type="datetime-local"
                            value={scheduledAt}
                            onChange={(e) => setScheduledAt(e.target.value)}
                            className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-[#22c55e]"
                        />
                    </div>
                    <Input
                        label="Delay Between (seconds)"
                        type="number"
                        min="1"
                        value={delayBetween}
                        onChange={(e) => setDelayBetween(e.target.value)}
                    />
                    <Input
                        label="Max Emails / Hour"
                        type="number"
                        min="1"
                        value={maxPerHour}
                        onChange={(e) => setMaxPerHour(e.target.value)}
                    />
                </div>

                {/* Actions */}
                <div className="flex justify-end gap-3 pt-2">
                    <Button variant="ghost" onClick={onClose}>
                        Cancel
                    </Button>
                    <Button onClick={handleSubmit} isLoading={loading}>
                        📧 Schedule {emailAddresses.length > 0 ? `(${emailAddresses.length} emails)` : ''}
                    </Button>
                </div>
            </div>
        </Modal>
    );
}
