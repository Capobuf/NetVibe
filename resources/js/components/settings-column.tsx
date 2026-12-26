import type { ComponentProps } from 'react';
import { cn } from '@/lib/utils';

/** The one width of settings: forms and integration status. Tables beside them keep the whole page. */
export function SettingsColumn({ className, ...props }: ComponentProps<'div'>) {
    return (
        <div
            className={cn(
                'flex w-full max-w-3xl min-w-0 flex-col gap-6',
                className,
            )}
            {...props}
        />
    );
}
