import { Form } from '@inertiajs/react';
import { Trash2, TriangleAlert } from 'lucide-react';
import { useId, useState, type ReactNode } from 'react';
import { Button } from '@/components/ui/button';
import { IconButton } from '@/components/icon-button';
import InputError from '@/components/input-error';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { Checkbox } from '@/components/ui/checkbox';
import { DialogFooter } from '@/components/ui/dialog';
import { Label } from '@/components/ui/label';
import { Spinner } from '@/components/ui/spinner';
import { focusFirstInvalid } from '@/lib/focus';
import type { RouteFormDefinition } from '@/wayfinder';

export function DeletionConfirmation({
    action,
    children,
    details,
    confirmationKey,
    fields,
    submitLabel,
    disabled = false,
    onError,
    onCancel,
    onSuccess,
}: {
    action: RouteFormDefinition<'post'>;
    children: ReactNode;
    details?: ReactNode;
    confirmationKey?: string;
    fields?: (processing: boolean) => ReactNode;
    submitLabel?: string;
    disabled?: boolean;
    onError?: () => void;
    onCancel: () => void;
    onSuccess: () => void;
}) {
    const id = useId();
    const [unconfirmed, setUnconfirmed] = useState(false);

    return (
        <Form
            noValidate
            {...action}
            // Checked here: a refusal from the server means that the impact has to be loaded again.
            onBefore={(visit) => {
                const confirmed = 'confirmed' in (visit.data as object);
                setUnconfirmed(!confirmed);
                if (!confirmed) focusFirstInvalid();
                return confirmed;
            }}
            onSuccess={onSuccess}
            onError={onError}
            options={{ preserveScroll: true }}
            className="flex flex-col gap-5"
        >
            {({ processing, errors }) => (
                <>
                    {fields?.(processing)}
                    {details}
                    <Alert variant="destructive">
                        <TriangleAlert />
                        <AlertTitle>Eliminazione definitiva</AlertTitle>
                        <AlertDescription>{children}</AlertDescription>
                    </Alert>
                    <div className="flex items-start gap-3">
                        <Checkbox
                            key={confirmationKey}
                            id={id}
                            name="confirmed"
                            value="1"
                            required
                            autoFocus={!details}
                            disabled={processing || disabled}
                            onCheckedChange={() => setUnconfirmed(false)}
                            aria-invalid={
                                unconfirmed || Boolean(errors.confirmed)
                            }
                            aria-describedby={`${id}-error`}
                        />
                        <Label htmlFor={id} className="leading-relaxed">
                            Ho letto l’impatto e confermo l’eliminazione
                            definitiva.
                        </Label>
                    </div>
                    <InputError
                        id={`${id}-error`}
                        message={
                            unconfirmed
                                ? 'Spunta la casella per confermare.'
                                : Object.values(errors).join(' ')
                        }
                    />
                    <DialogFooter className="flex-row items-center justify-end">
                        <Button
                            type="button"
                            variant="outline"
                            onClick={onCancel}
                            disabled={processing}
                        >
                            Annulla
                        </Button>
                        {submitLabel ? (
                            <Button
                                type="submit"
                                variant="destructive"
                                disabled={processing || disabled}
                            >
                                {processing ? (
                                    <Spinner />
                                ) : (
                                    <Trash2 data-icon="inline-start" />
                                )}
                                {submitLabel}
                            </Button>
                        ) : (
                            <IconButton
                                label="Conferma eliminazione definitiva"
                                type="submit"
                                variant="destructive"
                                disabled={processing || disabled}
                            >
                                {processing ? <Spinner /> : <Trash2 />}
                            </IconButton>
                        )}
                    </DialogFooter>
                </>
            )}
        </Form>
    );
}
