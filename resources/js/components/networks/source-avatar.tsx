import type { ReactNode } from 'react';
import { CircleOff, Clock, TriangleAlert } from 'lucide-react';
import { Avatar, AvatarFallback } from '@/components/ui/avatar';
import { Button } from '@/components/ui/button';
import {
    Tooltip,
    TooltipTrigger,
    TooltipContent,
} from '@/components/ui/tooltip';
import { cn, formatDateTime } from '@/lib/utils';

// One vocabulary for every integration: the corner of the source logo tells what needs a look.
export const sourceStates = {
    review: {
        label: 'Da verificare',
        icon: TriangleAlert,
        className:
            'fill-amber-300 text-amber-700 dark:fill-amber-500/40 dark:text-amber-300',
    },
    missing: {
        label: 'Non più presente',
        icon: CircleOff,
        className: 'text-muted-foreground',
    },
    stale: {
        label: 'Non aggiornato',
        icon: Clock,
        className: 'text-muted-foreground',
    },
} as const;

export type SourceState = keyof typeof sourceStates;

export function SourceStateBadge({
    state,
    small = false,
}: {
    state: SourceState;
    small?: boolean;
}) {
    const { icon: Icon, className } = sourceStates[state];
    return (
        <span
            aria-hidden
            className={cn(
                'absolute z-10 flex items-center justify-center rounded-full bg-background',
                small ? '-top-1.5 -right-1.5 size-3' : '-top-1 -right-1 size-4',
            )}
        >
            <Icon className={cn(small ? 'size-2.5' : 'size-3', className)} />
        </span>
    );
}

// A bare source logo (no avatar) carrying the same corner state.
export function SourceMark({
    state,
    children,
}: {
    state?: SourceState | null;
    children: ReactNode;
}) {
    return (
        <span className="relative inline-flex shrink-0">
            {children}
            {state ? <SourceStateBadge state={state} small /> : null}
        </span>
    );
}

export function sourceSummary(
    source: string,
    state?: SourceState | null,
    detail?: string | null,
) {
    return [source, state && sourceStates[state].label, detail]
        .filter(Boolean)
        .join(' · ');
}

export function lastRead(dates: (string | null | undefined)[]) {
    const latest = dates.filter(Boolean).sort().at(-1);
    return latest ? `Ultima lettura ${formatDateTime(latest)}` : null;
}

export function SourceTooltipContent({
    source,
    state,
    detail,
}: {
    source: string;
    state?: SourceState | null;
    detail?: string | null;
}) {
    return (
        <TooltipContent className="max-w-80">
            <p className="font-medium">
                {state ? `${source} · ${sourceStates[state].label}` : source}
            </p>
            {detail ? <p className="opacity-80">{detail}</p> : null}
        </TooltipContent>
    );
}

export function SourceAvatar({
    source,
    state,
    detail,
    action,
    href,
    interactive = true,
    children,
    onClick,
    className,
    ...props
}: Omit<React.ComponentProps<typeof Button>, 'children'> & {
    source: string;
    state?: SourceState | null;
    detail?: string | null;
    // What a click does, for assistive technologies; the tooltip shows only source, state and detail.
    action?: string;
    href?: string;
    // Without an action the avatar only explains itself in its tooltip.
    interactive?: boolean;
    children: ReactNode;
}) {
    const summary = sourceSummary(action ?? source, state, detail);
    const content = (
        <>
            <AvatarFallback className="*:size-5! *:object-contain">
                {children}
            </AvatarFallback>
            {state ? <SourceStateBadge state={state} /> : null}
        </>
    );
    const tooltip = (
        <SourceTooltipContent source={source} state={state} detail={detail} />
    );
    if (!interactive)
        return (
            <Tooltip>
                <TooltipTrigger asChild>
                    <Avatar
                        tabIndex={0}
                        role="img"
                        aria-label={summary}
                        className={cn(
                            'relative size-8 overflow-visible rounded-full focus-visible:outline-2 focus-visible:outline-ring',
                            className,
                        )}
                    >
                        {content}
                    </Avatar>
                </TooltipTrigger>
                {tooltip}
            </Tooltip>
        );
    return (
        <Tooltip>
            <TooltipTrigger asChild>
                <Avatar asChild className="overflow-visible">
                    <Button
                        {...props}
                        type="button"
                        variant="ghost"
                        size="icon"
                        className={cn(
                            'relative size-8 rounded-full p-0 hover:brightness-110',
                            className,
                        )}
                        aria-label={summary}
                        onClick={(event) => {
                            event.stopPropagation();
                            onClick?.(event);
                        }}
                        asChild={Boolean(href)}
                    >
                        {href ? (
                            <a
                                href={href}
                                target="_blank"
                                rel="noopener noreferrer"
                            >
                                {content}
                            </a>
                        ) : (
                            content
                        )}
                    </Button>
                </Avatar>
            </TooltipTrigger>
            {tooltip}
        </Tooltip>
    );
}
