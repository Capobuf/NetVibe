import { DeleteButton } from '@/components/delete-button';
import { SaveButton } from '@/components/save-button';
import { NewItemButton } from '@/components/new-item-button';
import { Form } from '@inertiajs/react';
import { Pencil } from 'lucide-react';
import { useId, useState, type ReactNode } from 'react';
import { GuidedDeletion } from '@/components/networks/guided-deletion';
import { IconButton } from '@/components/icon-button';
import InputError from '@/components/input-error';
import { Button } from '@/components/ui/button';
import {
    Dialog,
    DialogClose,
    DialogContent,
    DialogFooter,
    DialogHeader,
    DialogTitle,
    DialogTrigger,
} from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Field, FieldGroup, FieldLabel } from '@/components/ui/field';
import {
    deletionImpact,
    destroy,
    store,
    update,
} from '@/routes/administration/ip-statuses';
import type { IpStatus } from '@/types/network';

export default function IpStatusForm({
    status,
    trigger,
}: {
    status?: IpStatus;
    /** Replaces «Nuovo» as the opener, for the empty state. */
    trigger?: ReactNode;
}) {
    const [open, setOpen] = useState(false);
    const [deleting, setDeleting] = useState(false);
    const id = useId();

    return (
        <Dialog
            open={open}
            onOpenChange={(value) => {
                setOpen(value);
                if (value) setDeleting(false);
            }}
        >
            <DialogTrigger asChild>
                {status ? (
                    <IconButton label={`Rinomina stato ${status.name}`}>
                        <Pencil />
                    </IconButton>
                ) : (
                    (trigger ?? <NewItemButton aria-label="Nuovo: crea stato" />)
                )}
            </DialogTrigger>
            <DialogContent
                aria-describedby={undefined}
                className="max-h-[90dvh] overflow-y-auto"
            >
                <DialogHeader>
                    <DialogTitle>
                        {deleting
                            ? 'Elimina stato'
                            : status
                              ? 'Rinomina stato'
                              : 'Nuovo stato'}
                    </DialogTitle>
                </DialogHeader>
                <div hidden={deleting}>
                    <Form
                        noValidate
                        {...(status
                            ? update.form({ ipStatus: status.id })
                            : store.form())}
                        onSuccess={() => setOpen(false)}
                        options={{ preserveScroll: true }}
                        className="flex flex-col gap-6"
                    >
                        {({ processing, errors }) => (
                            <FieldGroup>
                                <Field data-invalid={Boolean(errors.name)}>
                                    <FieldLabel htmlFor={id}>Nome *</FieldLabel>
                                    <Input
                                        id={id}
                                        name="name"
                                        required
                                        maxLength={255}
                                        autoFocus
                                        defaultValue={status?.name ?? ''}
                                        disabled={processing}
                                        aria-invalid={Boolean(errors.name)}
                                        aria-describedby={`${id}-error`}
                                    />
                                    <InputError
                                        id={`${id}-error`}
                                        message={errors.name}
                                    />
                                </Field>
                                <DialogFooter>
                                    {status ? (
                                        <DeleteButton
                                            aria-label="Elimina stato"
                                            onClick={() => setDeleting(true)}
                                            disabled={processing}
                                        />
                                    ) : null}
                                    <DialogClose asChild>
                                        <Button
                                            type="button"
                                            variant="outline"
                                            disabled={processing}
                                        >
                                            Annulla
                                        </Button>
                                    </DialogClose>
                                    <SaveButton processing={processing}>
                                        {status ? 'Salva' : 'Crea'}
                                    </SaveButton>
                                </DialogFooter>
                            </FieldGroup>
                        )}
                    </Form>
                </div>
                {deleting && status ? (
                    <GuidedDeletion
                        kind="status"
                        previewUrl={deletionImpact.url({ ipStatus: status.id })}
                        action={destroy.form({ ipStatus: status.id })}
                        onCancel={() => {
                            setDeleting(false);
                            requestAnimationFrame(() =>
                                document.getElementById(id)?.focus(),
                            );
                        }}
                        onSuccess={() => setOpen(false)}
                    />
                ) : null}
            </DialogContent>
        </Dialog>
    );
}
