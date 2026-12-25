import type { ReactNode } from 'react';
import type { LucideIcon } from 'lucide-react';

export function ListPageHeader({
    title,
    icon: Icon,
    extra,
    description,
    actions,
    id,
}: {
    title: ReactNode;
    /** Same icon as the sidebar entry of the page. */
    icon: LucideIcon;
    /** Beside the title: badges and source marks of the object. */
    extra?: ReactNode;
    /** Below the title: data of the object, never the company or site. */
    description?: ReactNode;
    actions?: ReactNode;
    id?: string;
}) {
    return (
        <header className="flex flex-wrap items-start justify-between gap-4">
            <div className="flex min-w-0 grow basis-48 items-start gap-3">
                <span className="flex size-10 shrink-0 items-center justify-center rounded-lg bg-secondary text-secondary-foreground">
                    <Icon className="size-5" aria-hidden="true" />
                </span>
                <div className="min-w-0">
                    <div className="flex min-h-10 flex-wrap items-center gap-x-3 gap-y-1">
                        <h1
                            id={id}
                            // Focus target when a closed dialog's opener no longer exists.
                            tabIndex={-1}
                            className="min-w-0 text-2xl font-medium tracking-tight break-words"
                        >
                            {title}
                        </h1>
                        {extra}
                    </div>
                    {description ? (
                        <div className="text-sm break-words text-muted-foreground">
                            {description}
                        </div>
                    ) : null}
                </div>
            </div>
            {actions ? (
                <div className="flex flex-wrap items-center gap-2">
                    {actions}
                </div>
            ) : null}
        </header>
    );
}
