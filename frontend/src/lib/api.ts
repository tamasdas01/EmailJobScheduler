import axios from 'axios';
import { ApiResponse, EmailRecord, Sender, ScheduleEmailPayload } from '@/types';

const api = axios.create({
    baseURL: process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3001/api',
    headers: { 'Content-Type': 'application/json' },
});

// ---- Email APIs ----

export async function getScheduledEmails(): Promise<EmailRecord[]> {
    const { data } = await api.get<ApiResponse<EmailRecord[]>>('/emails/scheduled');
    return data.data || [];
}

export async function getSentEmails(): Promise<EmailRecord[]> {
    const { data } = await api.get<ApiResponse<EmailRecord[]>>('/emails/sent');
    return data.data || [];
}

export async function scheduleEmails(payload: ScheduleEmailPayload): Promise<EmailRecord[]> {
    const { data } = await api.post<ApiResponse<EmailRecord[]>>('/emails/schedule', payload);
    return data.data || [];
}

export async function getEmailById(id: string): Promise<EmailRecord> {
    const { data } = await api.get<ApiResponse<EmailRecord>>(`/emails/${id}`);
    return data.data!;
}

// ---- Sender APIs ----

export async function getSenders(): Promise<Sender[]> {
    const { data } = await api.get<ApiResponse<Sender[]>>('/senders');
    return data.data || [];
}

export async function createSender(name: string): Promise<Sender> {
    const { data } = await api.post<ApiResponse<Sender>>('/senders', { name });
    return data.data!;
}
