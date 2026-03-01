'use client';

export default function EmptyState({
    title = 'No data yet',
    description = 'Items will appear here when available.',
    icon,
}: {
    title?: string;
    description?: string;
    icon?: React.ReactNode;
}) {
    return (
        <div className="flex flex-col items-center justify-center py-16 text-center">
            {icon || (
                <svg className="w-16 h-16 text-gray-300 mb-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M3 8l7.89 5.26a2 2 0 002.22 0L21 8M5 19h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z" />
                </svg>
            )}
            <h3 className="text-lg font-medium text-gray-500">{title}</h3>
            <p className="text-sm text-gray-400 mt-1 max-w-sm">{description}</p>
        </div>
    );
}
