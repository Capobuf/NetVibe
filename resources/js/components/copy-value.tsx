import { Copy } from 'lucide-react';
import { toast } from 'sonner';
import { IconButton } from '@/components/icon-button';
import { Button } from '@/components/ui/button';
import {
    Tooltip,
    TooltipContent,
    TooltipTrigger,
} from '@/components/ui/tooltip';
import { useClipboard } from '@/hooks/use-clipboard';
import { cn } from '@/lib/utils';

type Props = {
    value: string;
    className?: string;
};

function useCopyValue(value: string) {
    const [, copy] = useClipboard();

    return async () => {
        if (await copy(value)) {
            toast.success('Valore copiato.');
        } else {
            toast.error(
                'Copia non riuscita. Seleziona il valore e copialo manualmente.',
            );
        }
    };
}

export function CopyValue({ value, className }: Props) {
    const copyValue = useCopyValue(value);

    return (
        <Tooltip>
            <TooltipTrigger asChild>
                <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    className={cn(
                        'h-auto max-w-full min-w-0 justify-start px-2 py-1.5 text-left font-normal break-words whitespace-pre-wrap select-text',
                        className,
                    )}
                    aria-label={`Copia ${value}`}
                    onClick={(event) => {
                        event.stopPropagation();
                        void copyValue();
                    }}
                >
                    <span className="min-w-0 break-words">{value}</span>
                </Button>
            </TooltipTrigger>
            <TooltipContent>Copia valore</TooltipContent>
        </Tooltip>
    );
}

/** Long value to paste elsewhere, in full and with its copy icon always visible. */
export function CopyLine({ value, className }: Props) {
    const copyValue = useCopyValue(value);

    return (
        <span className="flex items-start justify-between gap-2">
            <span className={cn('min-w-0 py-1.5 break-all', className)}>
                {value}
            </span>
            <IconButton
                label={`Copia ${value}`}
                variant="ghost"
                className="size-8 shrink-0 text-muted-foreground"
                onClick={() => void copyValue()}
            >
                <Copy />
            </IconButton>
        </span>
    );
}

/** Table cell value with its own copy icon: there a click on the value belongs to the row. */
export function CopyCell({ value, className }: Props) {
    const copyValue = useCopyValue(value);

    return (
        <span className="inline-flex max-w-full items-center gap-1 whitespace-nowrap">
            <span className={cn('min-w-0 truncate', className)}>{value}</span>
            <IconButton
                label={`Copia ${value}`}
                variant="ghost"
                className="-my-1 size-7 text-muted-foreground opacity-0 focus-visible:opacity-100 in-[td:hover]:opacity-100 pointer-coarse:opacity-100"
                onClick={() => void copyValue()}
            >
                <Copy />
            </IconButton>
        </span>
    );
}
