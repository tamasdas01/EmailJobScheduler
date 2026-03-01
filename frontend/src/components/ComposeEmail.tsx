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
    const [manualEmails, setManualEmails] = useState('');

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
                const uniqueEmails = [...new Set([...emailAddresses, ...emails])];
                setEmailAddresses(uniqueEmails);
                toast.success(`Found ${emails.length} email addresses from CSV`);
            },
            header: true,
            skipEmptyLines: true,
        });
    };

    // Parse manually typed emails from the textarea
    const parseManualEmails = () => {
        if (!manualEmails.trim()) return;
        const raw = manualEmails.split(/[,;\s\n]+/).map(s => s.trim()).filter(Boolean);
        const valid = raw.filter(s => s.includes('@') && s.includes('.'));
        if (valid.length > 0) {
            const merged = [...new Set([...emailAddresses, ...valid])];
            setEmailAddresses(merged);
            setManualEmails('');
            toast.success(`Added ${valid.length} email${valid.length !== 1 ? 's' : ''}`);
        }
    };

    // Remove a single email from the list
    const removeEmail = (addr: string) => {
        setEmailAddresses(prev => prev.filter(e => e !== addr));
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
            setManualEmails('');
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

                {/* To — inline row */}
                <div className="border-b border-gray-200 pb-1">
                    <div className="flex items-center gap-3">
                        <span className="text-sm font-medium text-gray-500 w-14 flex-shrink-0">To</span>
                        <input
                            type="text"
                            value={manualEmails}
                            onChange={(e) => setManualEmails(e.target.value)}
                            onBlur={parseManualEmails}
                            onKeyDown={(e) => {
                                if (e.key === 'Enter' || e.key === ',') {
                                    e.preventDefault();
                                    parseManualEmails();
                                }
                            }}
                            placeholder="recipient@example.com"
                            className="flex-1 py-2 text-sm text-gray-900 placeholder:text-gray-400
                                focus:outline-none bg-transparent"
                        />
                        <label className="flex items-center gap-1.5 text-sm text-[#22c55e] cursor-pointer hover:underline flex-shrink-0">
                            <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-8l-4-4m0 0L8 8m4-4v12" />
                            </svg>
                            Upload List
                            <input
                                type="file"
                                accept=".csv,.txt"
                                onChange={handleFileUpload}
                                className="hidden"
                            />
                        </label>
                    </div>

                    {/* Email chips */}
                    {emailAddresses.length > 0 && (
                        <div className="flex flex-wrap gap-1.5 mt-1.5 mb-1">
                            {emailAddresses.map((addr, idx) => (
                                <span
                                    key={idx}
                                    className="inline-flex items-center gap-1 px-2 py-0.5 bg-gray-100 rounded-full text-xs text-gray-700"
                                >
                                    {addr}
                                    <button
                                        type="button"
                                        onClick={() => removeEmail(addr)}
                                        className="text-gray-400 hover:text-red-500 transition-colors"
                                        title="Remove"
                                    >
                                        ×
                                    </button>
                                </span>
                            ))}
                            <span className="text-xs text-gray-400 self-center ml-1">
                                {emailAddresses.length} total
                            </span>
                        </div>
                    )}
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
