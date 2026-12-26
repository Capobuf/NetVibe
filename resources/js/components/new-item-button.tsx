import type { ComponentProps } from 'react';
import { Plus } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';

/** Solid «Nuovo» of the page header; `outline` with the full name («Nuovo rack») in an empty state. */
export function NewItemButton({
    variant,
    className,
    children = 'Nuovo',
    ...props
}: ComponentProps<typeof Button>) {
    return (
        <Button
            type="button"
            variant={variant}
            className={cn(
                'group motion-reduce:transition-none',
                !variant &&
                    'border border-transparent hover:border-primary hover:bg-primary-foreground hover:text-primary',
                className,
            )}
            {...props}
        >
            <span className="inline-flex motion-safe:transition-transform motion-safe:duration-150 motion-safe:group-hover:rotate-90 motion-safe:group-active:scale-[0.96]">
                <Plus aria-hidden="true" />
            </span>
            {children}
        </Button>
    );
}
