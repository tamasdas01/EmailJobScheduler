import { Router, Request, Response } from 'express';
import {
    scheduleEmails,
    getScheduledEmails,
    getSentEmails,
    getEmailById,
} from '../services/email.service';
import { getRateLimitStatus } from '../services/rateLimit.service';
import { ScheduleEmailRequest, ApiResponse } from '../types';

const router = Router();

/**
 * POST /api/emails/schedule
 * Schedule a batch of emails to be sent at a specific time.
 */
router.post('/schedule', async (req: Request, res: Response) => {
    try {
        const request: ScheduleEmailRequest = req.body;

        // Validation
        if (!request.to || !Array.isArray(request.to) || request.to.length === 0) {
            res.status(400).json({
                success: false,
                error: 'Field "to" must be a non-empty array of email addresses',
            } as ApiResponse<null>);
            return;
        }
        if (!request.subject || !request.body || !request.scheduledAt || !request.senderId) {
            res.status(400).json({
                success: false,
                error: 'Fields "subject", "body", "scheduledAt", and "senderId" are required',
            } as ApiResponse<null>);
            return;
        }

        const emails = await scheduleEmails(request);

        res.status(201).json({
            success: true,
            data: emails,
            message: `${emails.length} email(s) scheduled successfully`,
        } as ApiResponse<typeof emails>);
    } catch (error) {
        const msg = error instanceof Error ? error.message : 'Unknown error';
        console.error('Schedule error:', msg);
        res.status(500).json({ success: false, error: msg } as ApiResponse<null>);
    }
});

/**
 * GET /api/emails/scheduled
 */
router.get('/scheduled', async (_req: Request, res: Response) => {
    try {
        const emails = await getScheduledEmails();
        res.json({ success: true, data: emails } as ApiResponse<typeof emails>);
    } catch (error) {
        const msg = error instanceof Error ? error.message : 'Unknown error';
        res.status(500).json({ success: false, error: msg } as ApiResponse<null>);
    }
});

/**
 * GET /api/emails/sent
 */
router.get('/sent', async (_req: Request, res: Response) => {
    try {
        const emails = await getSentEmails();
        res.json({ success: true, data: emails } as ApiResponse<typeof emails>);
    } catch (error) {
        const msg = error instanceof Error ? error.message : 'Unknown error';
        res.status(500).json({ success: false, error: msg } as ApiResponse<null>);
    }
});

/**
 * GET /api/emails/rate-limit/:senderId
 */
router.get('/rate-limit/:senderId', async (req: Request, res: Response) => {
    try {
        const senderId = req.params.senderId as string;
        const status = await getRateLimitStatus(senderId);
        res.json({ success: true, data: status } as ApiResponse<typeof status>);
    } catch (error) {
        const msg = error instanceof Error ? error.message : 'Unknown error';
        res.status(500).json({ success: false, error: msg } as ApiResponse<null>);
    }
});

/**
 * GET /api/emails/:id
 */
router.get('/:id', async (req: Request, res: Response) => {
    try {
        const id = req.params.id as string;
        const email = await getEmailById(id);
        if (!email) {
            res.status(404).json({ success: false, error: 'Email not found' } as ApiResponse<null>);
            return;
        }
        res.json({ success: true, data: email } as ApiResponse<typeof email>);
    } catch (error) {
        const msg = error instanceof Error ? error.message : 'Unknown error';
        res.status(500).json({ success: false, error: msg } as ApiResponse<null>);
    }
});

export default router;
