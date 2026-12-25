import { EditButton } from '@/components/edit-button';
import { SaveButton } from '@/components/save-button';
import { NewItemButton } from '@/components/new-item-button';
import { Form } from '@inertiajs/react';
import { Pencil, Trash2 } from 'lucide-react';
import { useId, useState } from 'react';
import { GuidedDeletion } from '@/components/networks/guided-deletion';
import { IconButton } from '@/components/icon-button';
import InputError from '@/components/input-error';
import { Button } from '@/components/ui/button';
import {
    Dialog,
    DialogClose,
    DialogContent,
    DialogDescription,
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
} from '@/routes/companies/sites/vlans';
import type { Vlan } from '@/types/network';

export default function VlanForm({
    companyId,
    siteId,
    context,
    vlan,
    detail = false,
}: {
    companyId: number;
    siteId: number;
    context: string;
    vlan?: Vlan;
    /** In the VLAN's own page «Modifica» has its text; in a table row only the icon. */
    detail?: boolean;
}) {
    const [open, setOpen] = useState(false);
    const [deleting, setDeleting] = useState(false);
    const id = useId();
    const route = { company: companyId, site: siteId };

    return (
        <Dialog
            open={open}
            onOpenChange={(value) => {
                setOpen(value);
                if (value) setDeleting(false);
            }}
        >
            <DialogTrigger asChild>
                {vlan && detail ? (
                    <EditButton aria-label={`Modifica VLAN ${vlan.tag}`} />
                ) : vlan ? (
                    <IconButton label={`Modifica VLAN ${vlan.tag}`}>
                        <Pencil />
                    </IconButton>
                ) : (
                    <NewItemButton aria-label="Nuovo: crea VLAN" />
                )}
            </DialogTrigger>
            <DialogContent className="max-h-[90dvh] overflow-y-auto">
                <DialogHeader>
                    <DialogTitle>
                        {deleting
                            ? `Elimina VLAN ${vlan?.tag}`
                            : vlan
                              ? `Modifica VLAN ${vlan.tag}`
                              : 'Nuova VLAN'}
                    </DialogTitle>
                    <DialogDescription>{context}</DialogDescription>
                </DialogHeader>
                <div hidden={deleting}>
                    <Form
                        {...(vlan
                            ? update.form({ ...route, vlan: vlan.id })
                            : store.form(route))}
                        onSuccess={() => setOpen(false)}
                        options={{ preserveScroll: true }}
                        className="flex flex-col gap-6"
                    >
                        {({ processing, errors }) => (
                            <FieldGroup>
                                <Field data-invalid={Boolean(errors.tag)}>
                                    <FieldLabel htmlFor={`${id}-tag`}>
                                        ID VLAN *
                                    </FieldLabel>
                                    <Input
                                        id={`${id}-tag`}
                                        name="tag"
                                        inputMode="numeric"
                                        required
                                        autoFocus
                                        defaultValue={vlan?.tag ?? ''}
                                        aria-invalid={Boolean(errors.tag)}
                                        aria-describedby={`${id}-tag-error`}
                                    />
                                    <InputError
                                        id={`${id}-tag-error`}
                                        message={errors.tag}
                                    />
                                </Field>
                                <Field data-invalid={Boolean(errors.name)}>
                                    <FieldLabel htmlFor={`${id}-name`}>
                                        Nome
                                    </FieldLabel>
                                    <Input
                                        id={`${id}-name`}
                                        name="name"
                                        maxLength={255}
                                        defaultValue={vlan?.name ?? ''}
                                        placeholder="Es. Uffici"
                                        aria-invalid={Boolean(errors.name)}
                                        aria-describedby={`${id}-name-error`}
                                    />
                                    <InputError
                                        id={`${id}-name-error`}
                                        message={errors.name}
                                    />
                                </Field>
                                <DialogFooter>
                                    {vlan ? (
                                        <IconButton
                                            label="Elimina VLAN"
                                            variant="destructive"
                                            className="mr-auto"
                                            onClick={() => setDeleting(true)}
                                            disabled={processing}
                                        >
                                            <Trash2 />
                                        </IconButton>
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
                                        {vlan ? 'Salva' : 'Crea'}
                                    </SaveButton>
                                </DialogFooter>
                            </FieldGroup>
                        )}
                    </Form>
                </div>
                {deleting && vlan ? (
                    <GuidedDeletion
                        kind="vlan"
                        previewUrl={deletionImpact.url({
                            ...route,
                            vlan: vlan.id,
                        })}
                        action={destroy.form({ ...route, vlan: vlan.id })}
                        onCancel={() => {
                            setDeleting(false);
                            requestAnimationFrame(() =>
                                document.getElementById(`${id}-tag`)?.focus(),
                            );
                        }}
                        onSuccess={() => setOpen(false)}
                    />
                ) : null}
            </DialogContent>
        </Dialog>
    );
}
