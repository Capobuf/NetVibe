import type { InertiaLinkProps } from '@inertiajs/react';
import { clsx } from 'clsx';
import type { ClassValue } from 'clsx';
import { twMerge } from 'tailwind-merge';

export function cn(...inputs: ClassValue[]) {
    return twMerge(clsx(inputs));
}

export function toUrl(url: NonNullable<InertiaLinkProps['href']>): string {
    return typeof url === 'string' ? url : url.url;
}

/** The number with its noun: «1 porta», «2 porte». */
export function counted(count: number, one: string, many: string): string {
    return `${count.toLocaleString('it-IT')} ${count === 1 ? one : many}`;
}

export function formatDateTime(value: string): string {
    return new Date(value).toLocaleString('it-IT', {
        day: '2-digit',
        month: '2-digit',
        year: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
    });
}

const relativeTime = new Intl.RelativeTimeFormat('it-IT', { numeric: 'auto' });

export function timeAgo(value: string): string {
    const minutes = Math.round(
        (new Date(value).getTime() - Date.now()) / 60000,
    );
    if (minutes === 0) return 'adesso';
    if (Math.abs(minutes) < 60) return relativeTime.format(minutes, 'minute');
    const hours = Math.round(minutes / 60);
    if (Math.abs(hours) < 24) return relativeTime.format(hours, 'hour');
    return relativeTime.format(Math.round(hours / 24), 'day');
}
