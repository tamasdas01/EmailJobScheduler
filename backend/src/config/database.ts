import { PrismaClient } from '@prisma/client';

// Singleton pattern — reuse the same connection across the app
const prisma = new PrismaClient({
    log: ['error', 'warn'],
});

export default prisma;
