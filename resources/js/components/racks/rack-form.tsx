import { DeleteRowButton } from '@/components/delete-button';
import { SaveButton } from '@/components/save-button';
import { NewItemButton } from '@/components/new-item-button';
import { RackFloorField } from './rack-floor-field';
import { Form } from '@inertiajs/react';
import { useId, useState, type ReactNode } from 'react';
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
import { Field, FieldGroup, FieldLabel } from '@/components/ui/field';
import { Input } from '@/components/ui/input';
import InputError from '@/components/input-error';
import { DeletionConfirmation } from '@/components/companies/deletion-confirmation';
import { counted } from '@/lib/utils';
import { destroy, store } from '@/routes/companies/sites/racks';
import type { Rack } from '@/types/rack';

export function RackForm({
    company,
    site,
    trigger,
}: {
    company: number;
    site: number;
    /** Replaces «Nuovo» as the opener, for the empty state. */
    trigger?: ReactNode;
}) {
    const id = useId();
    const [open, setOpen] = useState(false);
    return (
        <Dialog open={open} onOpenChange={setOpen}>
            <DialogTrigger asChild>
                {trigger ?? <NewItemButton aria-label="Nuovo: crea rack" />}
            </DialogTrigger>
            <DialogContent aria-describedby={undefined}>
                <DialogHeader>
                    <DialogTitle>Nuovo rack</DialogTitle>
                </DialogHeader>
                <Form
                    noValidate
                    {...store.form({ company, site })}
                    onSuccess={() => setOpen(false)}
                    options={{ preserveScroll: true }}
                >
                    {({ processing, errors }) => (
                        <FieldGroup>
                            <Field data-invalid={!!errors.name}>
                                <FieldLabel htmlFor={id}>Nome *</FieldLabel>
                                <Input
                                    id={id}
                                    name="name"
                                    maxLength={255}
                                    required
                                    autoFocus
                                    aria-invalid={!!errors.name}
                                    disabled={processing}
                                />
                                <InputError message={errors.name} />
                            </Field>
                            <RackFloorField
                                disabled={processing}
                                error={errors.floor}
                            />
                            <DialogFooter>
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
                                    Crea
                                </SaveButton>
                            </DialogFooter>
                        </FieldGroup>
                    )}
                </Form>
            </DialogContent>
        </Dialog>
    );
}

export function RackDelete({
    company,
    site,
    rack,
}: {
    company: number;
    site: number;
    rack: Rack;
}) {
    const [open, setOpen] = useState(false);
    return (
        <Dialog open={open} onOpenChange={setOpen}>
            <DialogTrigger asChild>
                <DeleteRowButton name={rack.name} />
            </DialogTrigger>
            <DialogContent aria-describedby={undefined}>
                <DialogHeader>
                    <DialogTitle>Elimina {rack.name}</DialogTitle>
                </DialogHeader>
                <DeletionConfirmation
                    action={destroy.form({ company, site, rack: rack.id })}
                    onCancel={() => setOpen(false)}
                    onSuccess={() => setOpen(false)}
                    submitLabel="Elimina rack"
                    fields={() => (
                        <input
                            type="hidden"
                            name="revision"
                            value={rack.revision}
                        />
                    )}
                >
                    <p>
                        Verranno eliminati «{rack.name}» e la disposizione di{' '}
                        {counted(
                            rack.items_count ?? rack.items?.length ?? 0,
                            'elemento',
                            'elementi',
                        )}
                        . Dispositivi, porte, IP e cavi resteranno documentati.
                    </p>
                </DeletionConfirmation>
            </DialogContent>
        </Dialog>
    );
}
