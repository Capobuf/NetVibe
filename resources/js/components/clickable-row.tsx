import type { ComponentProps } from 'react';
import { TableRow } from '@/components/ui/table';
import { cn } from '@/lib/utils';

/**
 * Table row that opens its record with a click outside its own controls, or with Enter or Space while it has
 * the focus. Without `onOpen` it is a plain row.
 */
export function ClickableRow({
    onOpen,
    opensDialog = false,
    className,
    ...props
}: ComponentProps<typeof TableRow> & {
    onOpen?: (row: HTMLElement) => void;
    opensDialog?: boolean;
}) {
    if (!onOpen) return <TableRow className={className} {...props} />;

    return (
        <TableRow
            tabIndex={0}
            aria-haspopup={opensDialog ? 'dialog' : undefined}
            className={cn(
                'cursor-pointer focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-ring',
                className,
            )}
            onClick={(event) => {
                const target = event.target as HTMLElement;
                if (
                    // Clicks in a dialog opened from the row reach it through the React tree only.
                    event.currentTarget.contains(target) &&
                    // Selecting text to copy it must not open the row.
                    window.getSelection()?.isCollapsed !== false &&
                    !target.closest(
                        'a,button,input,select,textarea,[role="button"]',
                    )
                )
                    onOpen(event.currentTarget);
            }}
            onKeyDown={(event) => {
                if (
                    event.target === event.currentTarget &&
                    (event.key === 'Enter' || event.key === ' ')
                ) {
                    event.preventDefault();
                    onOpen(event.currentTarget);
                }
            }}
            {...props}
        />
    );
}
