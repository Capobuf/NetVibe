import type { ComponentType, ReactNode } from 'react';
import {
    Empty,
    EmptyContent,
    EmptyHeader,
    EmptyMedia,
    EmptyTitle,
} from '@/components/ui/empty';
import { cn } from '@/lib/utils';

/**
 * Empty list or panel: icon and title without a final period. The creation action goes in the children only
 * when there is nothing yet, not when a search or a filter hides the rows.
 */
export function EmptyState({
    icon: Icon,
    title,
    compact = false,
    className,
    children,
}: {
    /** Icon of the missing object; the magnifier only while a search is active. */
    icon: ComponentType<{ className?: string }>;
    title: ReactNode;
    /** Inside a side panel, a Dialog or a card. */
    compact?: boolean;
    className?: string;
    children?: ReactNode;
}) {
    return (
        <Empty className={cn(compact && 'gap-4 p-4 md:p-6', className)}>
            <EmptyHeader>
                {/* The MikroTik mark is an image: same size as the other icons. */}
                <EmptyMedia variant="icon" className="[&_img]:h-6">
                    <Icon />
                </EmptyMedia>
                <EmptyTitle className={cn(compact && 'text-sm')}>
                    {title}
                </EmptyTitle>
            </EmptyHeader>
            {children ? <EmptyContent>{children}</EmptyContent> : null}
        </Empty>
    );
}
