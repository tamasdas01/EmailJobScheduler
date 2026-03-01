import express from 'express';
import cors from 'cors';
import { env } from './config/env';
import prisma from './config/database';
import emailRoutes from './routes/email.routes';
import senderRoutes from './routes/sender.routes';
import { errorMiddleware } from './middleware/error.middleware';
import { startEmailWorker } from './workers/email.worker';

/**
 * Main Entry Point
 *
 * This file:
 * 1. Creates the Express server
 * 2. Connects to the database
 * 3. Starts the BullMQ email worker
 * 4. Registers API routes
 * 5. Starts listening for requests
 *
 * The BullMQ worker runs inside the same process.
 * When the server restarts:
 * - Redis still has all the pending jobs (persistent)
 * - The worker reconnects and picks up where it left off
 * - The database still has all email records
 * - No emails are lost or duplicated (idempotency via jobId)
 */

async function main() {
    const app = express();

    // ---- Middleware ----
    app.use(cors({ origin: env.FRONTEND_URL, credentials: true }));
    app.use(express.json({ limit: '10mb' })); // Support large CSV uploads

    // ---- Health Check ----
    app.get('/api/health', (_req, res) => {
        res.json({ status: 'ok', timestamp: new Date().toISOString() });
    });

    // ---- API Routes ----
    app.use('/api/emails', emailRoutes);
    app.use('/api/senders', senderRoutes);

    // ---- Error Handler (must be last) ----
    app.use(errorMiddleware);

    // ---- Connect to Database ----
    try {
        await prisma.$connect();
        console.log('✅ Connected to PostgreSQL database');
    } catch (error) {
        console.error('❌ Failed to connect to database:', error);
        process.exit(1);
    }

    // ---- Start BullMQ Worker ----
    const worker = startEmailWorker();

    // ---- Start Server ----
    app.listen(env.PORT, () => {
        console.log(`\n🚀 Email Scheduler Backend running on http://localhost:${env.PORT}`);
        console.log(`📋 API endpoints:`);
        console.log(`   POST   /api/emails/schedule`);
        console.log(`   GET    /api/emails/scheduled`);
        console.log(`   GET    /api/emails/sent`);
        console.log(`   GET    /api/emails/:id`);
        console.log(`   GET    /api/senders`);
        console.log(`   POST   /api/senders`);
        console.log(`   GET    /api/health`);
        console.log(`\n⚙️  Worker concurrency: ${env.WORKER_CONCURRENCY}`);
        console.log(`⏱️  Min delay between emails: ${env.MIN_DELAY_BETWEEN_EMAILS_MS}ms`);
        console.log(`📊 Max emails/hour/sender: ${env.MAX_EMAILS_PER_HOUR_PER_SENDER}\n`);
    });

    // ---- Graceful Shutdown ----
    const shutdown = async () => {
        console.log('\n🛑 Shutting down gracefully...');
        await worker.close();
        await prisma.$disconnect();
        process.exit(0);
    };

    process.on('SIGINT', shutdown);
    process.on('SIGTERM', shutdown);
}

main().catch((error) => {
    console.error('💥 Fatal error:', error);
    process.exit(1);
});
