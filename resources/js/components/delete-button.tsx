import type { ComponentProps } from 'react';
import { Trash2 } from 'lucide-react';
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
