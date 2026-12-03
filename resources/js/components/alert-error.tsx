import { router } from '@inertiajs/react';
import { AlertCircleIcon, RefreshCw } from 'lucide-react';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';

export default function AlertError({
    errors,
    title,
    reload = false,
}: {
    errors: string[];
    title?: string;
    /** Offer a page reload: only for errors that a reload actually fixes. */
    reload?: boolean;
}) {
    const messages = Array.from(new Set(errors));

    return (
        <Alert variant="destructive">
            <AlertCircleIcon />
            <AlertTitle>{title || 'Si è verificato un errore.'}</AlertTitle>
            <AlertDescription>
                {messages.length === 1 ? (
                    <p>{messages[0]}</p>
                ) : (
                    <ul className="list-inside list-disc text-sm">
                        {messages.map((error, index) => (
                            <li key={index}>{error}</li>
                        ))}
                    </ul>
                )}
                {reload ? (
                    <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        className="mt-2 text-foreground"
                        onClick={() => router.reload()}
                    >
                        <RefreshCw />
                        Ricarica pagina
                    </Button>
                ) : null}
            </AlertDescription>
        </Alert>
    );
}
