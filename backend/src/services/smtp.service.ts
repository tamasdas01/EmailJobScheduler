import nodemailer from 'nodemailer';
import { env } from '../config/env';

/**
 * SMTP Service — handles sending emails via Ethereal (fake SMTP).
 *
 * What is Ethereal?
 * - It's a fake email service for testing
 * - Emails are "sent" but never actually delivered to real inboxes
 * - You get a preview URL to see what the email looks like
 * - Perfect for development and testing
 */

interface SendEmailParams {
    from: string;
    to: string;
    subject: string;
    body: string;
    smtpUser: string;
    smtpPass: string;
}

interface SendEmailResult {
    messageId: string;
    previewUrl: string | false;
}

/**
 * Send an email using Ethereal SMTP.
 * Each sender can have their own Ethereal credentials.
 */
export async function sendEmail(params: SendEmailParams): Promise<SendEmailResult> {
    // Create a transporter for this specific sender
    const transporter = nodemailer.createTransport({
        host: env.SMTP_HOST,
        port: env.SMTP_PORT,
        secure: false,        // Ethereal uses STARTTLS, not SSL
        auth: {
            user: params.smtpUser,
            pass: params.smtpPass,
        },
    });

    // Send the email
    const info = await transporter.sendMail({
        from: params.from,
        to: params.to,
        subject: params.subject,
        html: params.body,     // Support HTML email bodies
    });

    // Get the Ethereal preview URL (only works with Ethereal)
    const previewUrl = nodemailer.getTestMessageUrl(info);

    return {
        messageId: info.messageId,
        previewUrl: previewUrl,
    };
}

/**
 * Create a new Ethereal test account.
 * Call this to generate fresh SMTP credentials for a new sender.
 */
export async function createEtherealAccount(): Promise<{
    user: string;
    pass: string;
    email: string;
}> {
    const account = await nodemailer.createTestAccount();
    return {
        user: account.user,
        pass: account.pass,
        email: account.user, // Ethereal uses the username as the email
    };
}
