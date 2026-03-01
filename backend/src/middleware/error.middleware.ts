import { Request, Response, NextFunction } from 'express';

/**
 * Global error handling middleware.
 * Catches any unhandled errors and sends a clean JSON response.
 */
export function errorMiddleware(
    err: Error,
    _req: Request,
    res: Response,
    _next: NextFunction
): void {
    console.error('💥 Unhandled error:', err.message);
    console.error(err.stack);

    res.status(500).json({
        success: false,
        error: 'Internal server error',
        message: process.env.NODE_ENV === 'development' ? err.message : undefined,
    });
}
