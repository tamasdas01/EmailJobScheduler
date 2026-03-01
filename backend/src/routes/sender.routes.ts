import { Router, Request, Response } from 'express';
import prisma from '../config/database';
import { createEtherealAccount } from '../services/smtp.service';
import { ApiResponse } from '../types';

const router = Router();

/**
 * GET /api/senders
 * List all email senders.
 */
router.get('/', async (_req: Request, res: Response) => {
    try {
        const senders = await prisma.sender.findMany({
            select: {
                id: true,
                name: true,
                email: true,
                createdAt: true,
                _count: { select: { emails: true } },
            },
            orderBy: { createdAt: 'desc' },
        });
        res.json({ success: true, data: senders } as ApiResponse<typeof senders>);
    } catch (error) {
        const msg = error instanceof Error ? error.message : 'Unknown error';
        res.status(500).json({ success: false, error: msg } as ApiResponse<null>);
    }
});

/**
 * POST /api/senders
 * Create a new sender with auto-generated Ethereal credentials.
 * Body: { name: string }
 */
router.post('/', async (req: Request, res: Response) => {
    try {
        const { name } = req.body;
        if (!name) {
            res.status(400).json({ success: false, error: '"name" is required' } as ApiResponse<null>);
            return;
        }

        // Auto-generate Ethereal SMTP credentials
        const ethereal = await createEtherealAccount();

        // Use upsert: Ethereal often returns the same email due to rate limiting,
        // so if the email already exists we update the sender instead of crashing.
        const sender = await prisma.sender.upsert({
            where: { email: ethereal.email },
            update: {
                name,
                smtpUser: ethereal.user,
                smtpPass: ethereal.pass,
            },
            create: {
                name,
                email: ethereal.email,
                smtpUser: ethereal.user,
                smtpPass: ethereal.pass,
            },
        });

        res.status(201).json({
            success: true,
            data: {
                id: sender.id,
                name: sender.name,
                email: sender.email,
                createdAt: sender.createdAt,
            },
            message: `Sender "${name}" ready with Ethereal email: ${sender.email}`,
        } as ApiResponse<any>);
    } catch (error) {
        const msg = error instanceof Error ? error.message : 'Unknown error';
        res.status(500).json({ success: false, error: msg } as ApiResponse<null>);
    }
});

export default router;
