import type { ComponentProps } from 'react';
import { Trash2 } from 'lucide-react';
import { IconButton } from '@/components/icon-button';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';

/** Opens a deletion, at the left end of the edit footer. Solid red is only for the final confirmation. */
export function DeleteButton({
    className,
    children = 'Elimina',
    ...props
}: ComponentProps<typeof Button>) {
    return (
        <Button
            type="button"
            variant="outline"
            className={cn(
                'text-destructive-foreground hover:bg-destructive/10 hover:text-destructive-foreground sm:mr-auto',
                className,
            )}
            {...props}
        >
            <Trash2 data-icon="inline-start" />
            {children}
        </Button>
    );
}

/** Deletion as the only secondary action of a row: neutral until the pointer or the focus reaches it. */
export function DeleteRowButton({
    name,
    className,
    ...props
}: Omit<ComponentProps<typeof IconButton>, 'label'> & {
    /** What the row deletes, for screen readers; the tooltip stays «Elimina». */
    name: string;
}) {
    return (
        <IconButton
            label="Elimina"
            aria-label={`Elimina ${name}`}
            className={cn(
                'hover:bg-destructive/10 hover:text-destructive-foreground focus-visible:text-destructive-foreground',
                className,
            )}
            {...props}
        >
            <Trash2 />
        </IconButton>
    );
}
