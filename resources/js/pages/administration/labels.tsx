import { useLeaveGuard } from '@/hooks/use-leave-guard';
import { SaveButton } from '@/components/save-button';
import { EmptyState } from '@/components/empty-state';
import { ListPageHeader } from '@/components/list-page-header';
import { NewItemButton } from '@/components/new-item-button';
import { Head, useForm } from '@inertiajs/react';
import { useState } from 'react';
import {
    Copy,
    MoreHorizontal,
    Pencil,
    Tags,
    Trash2,
} from 'lucide-react';
import {
    CompositionPicker,
    LabelEditor,
} from '@/components/labels/label-editor';
import {
    createLabelMeasure,
    LabelPreviews,
} from '@/components/labels/label-preview';
import { Choice } from '@/components/hardware-editor/editor-fields';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import {
    Combobox,
    ComboboxCollection,
    ComboboxContent,
    ComboboxEmpty,
    ComboboxGroup,
    ComboboxInput,
    ComboboxItem,
    ComboboxLabel,
    ComboboxList,
} from '@/components/ui/combobox';
import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogFooter,
    DialogHeader,
    DialogTitle,
} from '@/components/ui/dialog';
import {
    DropdownMenu,
    DropdownMenuContent,
    DropdownMenuGroup,
    DropdownMenuItem,
    DropdownMenuSeparator,
    DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import {
    Field,
    FieldError,
    FieldGroup,
    FieldLabel,
} from '@/components/ui/field';
import { Input } from '@/components/ui/input';
import {
    defaultLabelSettings,
    endpointFields,
    labelPreset,
    labelCompositions,
    labelPrintSides,
    labelProblems,
    layoutLabel,
    sampleLabelData,
    type CableType,
    type LabelTemplate,
    type LabelWidth,
} from '@/lib/cable-labels';
import { focusFirstInvalid } from '@/lib/focus';
import { cableTypes } from '@/lib/rack-cabling';
import { destroy, index, store, update } from '@/routes/administration/labels';
import { index as administration } from '@/routes/administration';

type ProfileOption = Pick<LabelTemplate, 'id' | 'name' | 'cable_type'>;

function emptyProfile(width: LabelWidth = 12): LabelTemplate {
    return {
        id: null,
        name: '',
        width,
        cable_type: 'copper',
        revision: 0,
        settings: defaultLabelSettings(width, 'copper'),
    };
}

export default function Labels({
    templates,
    selectedTemplateId,
}: {
    templates: LabelTemplate[];
    selectedTemplateId: number | null;
}) {
    const initial =
        templates.find((template) => template.id === selectedTemplateId) ??
        templates[0];
    const form = useForm<LabelTemplate>(initial ?? emptyProfile());
    const [active, setActive] = useState(!!initial);
    // null while the profile picker is not being used to search.
    const [search, setSearch] = useState<string | null>(null);
    const [sample, setSample] = useState(sampleLabelData);
    const [measure] = useState(createLabelMeasure);
    const [creating, setCreating] = useState(false);
    const [newName, setNewName] = useState('');
    const [newWidth, setNewWidth] = useState<LabelWidth>(12);
    const [newType, setNewType] = useState<CableType>('copper');
    const [preset, setPreset] = useState('endpoint');
    const [deleting, setDeleting] = useState(false);
    const [metadata, setMetadata] = useState<Pick<
        LabelTemplate,
        'name' | 'width' | 'cable_type'
    > | null>(null);
    const [missingName, setMissingName] = useState(false);
    const [editingSample, setEditingSample] = useState(false);
    const { leave, setLeave } = useLeaveGuard(form.isDirty, {
        ignore: (visit) => visit.method !== 'get',
    });
    function load(next: LabelTemplate) {
        form.setDefaults(next.id ? next : { ...next, name: '' });
        form.setData(next);
        form.clearErrors();
        setActive(true);
    }
    function guard(change: () => void) {
        if (form.isDirty) setLeave(() => change);
        else change();
    }
    function createProfile() {
        guard(() => {
            setNewWidth(form.data.width);
            setNewName('');
            setCreating(true);
        });
    }
    const saved = !!form.data.id && !form.isDirty;
    const current: ProfileOption | null = active
        ? {
              id: form.data.id,
              name: form.data.name || 'Nuovo profilo',
              cable_type: form.data.cable_type,
          }
        : null;
    const options: ProfileOption[] = [
        ...templates,
        ...(current && !current.id ? [current] : []),
    ];
    const groups = Object.entries(cableTypes)
        .map(([type, label]) => ({
            value: label,
            items: options.filter((option) => option.cable_type === type),
        }))
        .filter((group) => group.items.length);
    const sides = labelPrintSides('both');
    const layouts = sides.map((side) =>
        layoutLabel(form.data.settings, form.data.width, sample, side, measure),
    );
    function editMetadata() {
        setMissingName(false);
        setMetadata({
            name: form.data.name,
            width: form.data.width,
            cable_type: form.data.cable_type,
        });
    }
    return (
        <>
            <Head title="Etichette · Amministrazione" />
            <div className="flex min-w-0 flex-col gap-5 p-4 md:p-6">
                <ListPageHeader
                    title="Etichette"
                    icon={Tags}
                    actions={
                        <NewItemButton
                            aria-label="Nuovo: crea profilo"
                            // One solid button: «Salva» takes over while the open profile has changes.
                            variant={active && !saved ? 'outline' : undefined}
                            disabled={form.processing}
                            onClick={createProfile}
                        />
                    }
                />
                <div
                    hidden={!active}
                    className="sticky top-0 z-10 flex flex-wrap items-center gap-3 bg-background py-2"
                >
                    <Combobox
                        items={groups}
                        value={current}
                        inputValue={search ?? current?.name ?? ''}
                        disabled={form.processing}
                        autoHighlight
                        openOnInputClick
                        itemToStringLabel={(option) => option.name}
                        isItemEqualToValue={(a, b) => a.id === b.id}
                        // Until the user types, the input shows the open profile and the list stays complete.
                        filter={(option, query) =>
                            search === null ||
                            `${option.name} ${cableTypes[option.cable_type]}`
                                .toLocaleLowerCase()
                                .includes(query.trim().toLocaleLowerCase())
                        }
                        onInputValueChange={setSearch}
                        onOpenChangeComplete={(open) => {
                            if (!open) setSearch(null);
                        }}
                        onValueChange={(option) => {
                            if (option?.id && option.id !== form.data.id)
                                guard(() =>
                                    load(
                                        templates.find(
                                            (template) =>
                                                template.id === option.id,
                                        )!,
                                    ),
                                );
                        }}
                    >
                        <ComboboxInput
                            aria-label="Profilo"
                            placeholder="Scegli un profilo…"
                            className="w-full sm:w-80"
                            disabled={form.processing}
                        />
                        <ComboboxContent>
                            <ComboboxEmpty>Nessun risultato</ComboboxEmpty>
                            <ComboboxList>
                                {(group: (typeof groups)[number]) => (
                                    <ComboboxGroup
                                        key={group.value}
                                        items={group.items}
                                        className="not-first:mt-1 not-first:border-t not-first:pt-1"
                                    >
                                        <ComboboxLabel>
                                            {group.value}
                                        </ComboboxLabel>
                                        <ComboboxCollection>
                                            {(option: ProfileOption) => (
                                                <ComboboxItem
                                                    key={option.id ?? 'draft'}
                                                    value={option}
                                                >
                                                    {option.name}
                                                </ComboboxItem>
                                            )}
                                        </ComboboxCollection>
                                    </ComboboxGroup>
                                )}
                            </ComboboxList>
                        </ComboboxContent>
                    </Combobox>
                    {active && (
                        <>
                            <span className="text-sm text-muted-foreground">
                                {cableTypes[form.data.cable_type]} · nastro di
                                riferimento {form.data.width} mm
                            </span>
                            <div className="ml-auto flex items-center gap-3">
                                <DropdownMenu>
                                    <DropdownMenuTrigger asChild>
                                        <Button
                                            type="button"
                                            variant="outline"
                                            size="icon"
                                            aria-label="Azioni profilo"
                                            disabled={form.processing}
                                        >
                                            <MoreHorizontal />
                                        </Button>
                                    </DropdownMenuTrigger>
                                    <DropdownMenuContent align="end">
                                        <DropdownMenuGroup>
                                            <DropdownMenuItem
                                                onSelect={editMetadata}
                                            >
                                                <Pencil />
                                                Nome e formato
                                            </DropdownMenuItem>
                                            <DropdownMenuItem
                                                onSelect={() =>
                                                    guard(() =>
                                                        load({
                                                            ...structuredClone(
                                                                form.data,
                                                            ),
                                                            id: null,
                                                            name: `${form.data.name.slice(0, 247)} — copia`,
                                                            revision: 0,
                                                        }),
                                                    )
                                                }
                                            >
                                                <Copy />
                                                Duplica profilo
                                            </DropdownMenuItem>
                                            <DropdownMenuItem
                                                onSelect={() =>
                                                    setEditingSample(true)
                                                }
                                            >
                                                <Pencil />
                                                Dati di esempio
                                            </DropdownMenuItem>
                                        </DropdownMenuGroup>
                                        <DropdownMenuSeparator />
                                        <DropdownMenuItem
                                            variant="destructive"
                                            disabled={!form.data.id}
                                            onSelect={() => setDeleting(true)}
                                        >
                                            <Trash2 />
                                            Elimina profilo
                                        </DropdownMenuItem>
                                    </DropdownMenuContent>
                                </DropdownMenu>
                                <SaveButton
                                    form="label-template"
                                    processing={form.processing}
                                    saved={saved}
                                />
                            </div>
                        </>
                    )}
                </div>
                {active ? (
                    <form
                        noValidate
                        id="label-template"
                        className="min-w-0"
                        onSubmit={(event) => {
                            event.preventDefault();
                            // The field already shows its limits: the profile still holds its last valid value.
                            const invalid =
                                event.currentTarget.querySelector<HTMLElement>(
                                    '[type="number"][aria-invalid="true"]',
                                );
                            if (invalid) {
                                invalid.focus();
                                return;
                            }
                            form.submit(
                                form.data.id ? update(form.data.id) : store(),
                                {
                                    preserveScroll: true,
                                    onSuccess: (page) => {
                                        const saved = (
                                            page.props
                                                .templates as LabelTemplate[]
                                        ).find(
                                            (template) =>
                                                template.id ===
                                                page.props.selectedTemplateId,
                                        );
                                        if (saved) load(saved);
                                    },
                                },
                            );
                        }}
                    >
                        <fieldset
                            disabled={form.processing}
                            className="flex min-w-0 flex-col gap-6"
                        >
                            {Object.keys(form.errors).length > 0 && (
                                <Alert variant="destructive">
                                    <AlertDescription>
                                        {Object.values(form.errors).join(' ')}
                                    </AlertDescription>
                                </Alert>
                            )}
                            <div className="grid min-w-0 items-start gap-6 xl:grid-cols-[22rem_minmax(0,1fr)]">
                                <section
                                    className="min-w-0 rounded-lg border p-4 md:p-5"
                                    aria-label="Modifica profilo"
                                >
                                    <LabelEditor
                                        key={form.data.id ?? 'new'}
                                        settings={form.data.settings}
                                        width={form.data.width}
                                        faceLength={layouts[0].faceLength}
                                        errors={labelProblems(layouts, sides)}
                                        onChange={(settings) =>
                                            form.setData('settings', settings)
                                        }
                                    />
                                </section>
                                <section className="flex min-w-0 flex-col gap-4 xl:sticky xl:top-20">
                                    <h2 className="text-lg font-medium">
                                        Anteprima
                                    </h2>
                                    <LabelPreviews
                                        layouts={layouts}
                                        printMode="both"
                                        settings={form.data.settings}
                                        color={
                                            form.data.cable_type === 'fiber'
                                                ? '#facc15'
                                                : undefined
                                        }
                                    />
                                </section>
                            </div>
                        </fieldset>
                    </form>
                ) : (
                    <EmptyState
                        icon={Tags}
                        title="Nessun profilo"
                        className="border"
                    >
                        <NewItemButton
                            variant="outline"
                            disabled={form.processing}
                            onClick={createProfile}
                        >
                            Nuovo profilo
                        </NewItemButton>
                    </EmptyState>
                )}
            </div>
            <Dialog
                open={!!metadata}
                onOpenChange={(open) => {
                    if (!open) setMetadata(null);
                }}
            >
                <DialogContent aria-describedby={undefined}>
                    <DialogHeader>
                        <DialogTitle>Nome e formato</DialogTitle>
                    </DialogHeader>
                    {metadata && (
                        <form
                            noValidate
                            className="flex flex-col gap-5"
                            onSubmit={(event) => {
                                event.preventDefault();
                                if (!metadata.name.trim()) {
                                    setMissingName(true);
                                    focusFirstInvalid();
                                    return;
                                }
                                form.setData({ ...form.data, ...metadata });
                                setMetadata(null);
                            }}
                        >
                            <FieldGroup className="gap-4">
                                <Field data-invalid={missingName}>
                                    <FieldLabel htmlFor="profile-name">
                                        Nome del profilo *
                                    </FieldLabel>
                                    <Input
                                        id="profile-name"
                                        value={metadata.name}
                                        required
                                        maxLength={255}
                                        aria-invalid={missingName}
                                        aria-describedby="profile-name-error"
                                        onChange={(event) => {
                                            setMissingName(false);
                                            setMetadata({
                                                ...metadata,
                                                name: event.target.value,
                                            });
                                        }}
                                    />
                                    <FieldError id="profile-name-error">
                                        {missingName
                                            ? 'Il campo nome del profilo è obbligatorio.'
                                            : null}
                                    </FieldError>
                                </Field>
                                <Choice
                                    label="Nastro di riferimento"
                                    value={String(metadata.width)}
                                    choices={{
                                        '12': '12 mm',
                                        '18': '18 mm',
                                        '24': '24 mm',
                                    }}
                                    onChange={(value) =>
                                        setMetadata({
                                            ...metadata,
                                            width: Number(value) as LabelWidth,
                                        })
                                    }
                                />
                                <Choice
                                    label="Tipo di cavo"
                                    value={metadata.cable_type}
                                    choices={cableTypes}
                                    onChange={(value) =>
                                        setMetadata({
                                            ...metadata,
                                            cable_type: value as CableType,
                                        })
                                    }
                                />
                            </FieldGroup>
                            <DialogFooter>
                                <Button
                                    type="button"
                                    variant="outline"
                                    onClick={() => setMetadata(null)}
                                >
                                    Annulla
                                </Button>
                                <Button type="submit">Applica</Button>
                            </DialogFooter>
                        </form>
                    )}
                </DialogContent>
            </Dialog>
            <Dialog open={editingSample} onOpenChange={setEditingSample}>
                <DialogContent
                    aria-describedby={undefined}
                    className="sm:max-w-2xl"
                >
                    <DialogHeader>
                        <DialogTitle>Dati di esempio</DialogTitle>
                    </DialogHeader>
                    <FieldGroup className="gap-4 pt-4">
                        <Field>
                            <FieldLabel htmlFor="sample-name">
                                Nome del cavo
                            </FieldLabel>
                            <Input
                                id="sample-name"
                                value={sample.name ?? ''}
                                maxLength={255}
                                onChange={(event) =>
                                    setSample({
                                        ...sample,
                                        name: event.target.value || null,
                                    })
                                }
                            />
                        </Field>
                        {(['a', 'b'] as const).map((side) => (
                            <FieldGroup
                                key={side}
                                className="grid gap-3 sm:grid-cols-2"
                            >
                                {Object.entries(endpointFields).map(
                                    ([key, label]) => (
                                        <Field key={key}>
                                            <FieldLabel
                                                htmlFor={`sample-${side}-${key}`}
                                            >
                                                {label} · {side.toUpperCase()}
                                            </FieldLabel>
                                            <Input
                                                id={`sample-${side}-${key}`}
                                                value={
                                                    sample[side][
                                                        key as keyof typeof endpointFields
                                                    ] ?? ''
                                                }
                                                maxLength={255}
                                                onChange={(event) =>
                                                    setSample({
                                                        ...sample,
                                                        [side]: {
                                                            ...sample[side],
                                                            [key]:
                                                                event.target
                                                                    .value ||
                                                                null,
                                                        },
                                                    })
                                                }
                                            />
                                        </Field>
                                    ),
                                )}
                            </FieldGroup>
                        ))}
                    </FieldGroup>

                    <DialogFooter>
                        <Button onClick={() => setEditingSample(false)}>
                            Torna all’anteprima
                        </Button>
                    </DialogFooter>
                </DialogContent>
            </Dialog>
            <Dialog open={creating} onOpenChange={setCreating}>
                <DialogContent
                    aria-describedby={undefined}
                    className="sm:max-w-2xl"
                >
                    <DialogHeader>
                        <DialogTitle>Nuovo profilo</DialogTitle>
                    </DialogHeader>
                    <form
                        className="flex flex-col gap-5"
                        onSubmit={(event) => {
                            event.preventDefault();
                            const settings = defaultLabelSettings(
                                newWidth,
                                newType,
                            );
                            settings.front = labelPreset(newWidth, preset);
                            load({
                                id: null,
                                name:
                                    newName.trim() ||
                                    `${cableTypes[newType]} — ${labelCompositions[preset as keyof typeof labelCompositions].name}`,
                                width: newWidth,
                                cable_type: newType,
                                revision: 0,
                                settings,
                            });
                            setCreating(false);
                        }}
                    >
                        <FieldGroup className="gap-4">
                            <Field>
                                <FieldLabel htmlFor="new-profile-name">
                                    Nome del profilo
                                </FieldLabel>
                                <Input
                                    id="new-profile-name"
                                    value={newName}
                                    maxLength={255}
                                    placeholder={`${cableTypes[newType]} — ${labelCompositions[preset as keyof typeof labelCompositions].name}`}
                                    onChange={(event) =>
                                        setNewName(event.target.value)
                                    }
                                />
                            </Field>
                            <FieldGroup className="grid grid-cols-2 gap-4">
                                <Choice
                                    label="Nastro di riferimento"
                                    value={String(newWidth)}
                                    choices={{
                                        '12': '12 mm',
                                        '18': '18 mm',
                                        '24': '24 mm',
                                    }}
                                    onChange={(value) =>
                                        setNewWidth(Number(value) as LabelWidth)
                                    }
                                />
                                <Choice
                                    label="Tipo di cavo"
                                    value={newType}
                                    choices={cableTypes}
                                    onChange={(value) =>
                                        setNewType(value as CableType)
                                    }
                                />
                            </FieldGroup>
                            <Field>
                                <FieldLabel>Composizione iniziale</FieldLabel>
                                <CompositionPicker
                                    value={preset}
                                    onChange={setPreset}
                                />
                            </Field>
                        </FieldGroup>
                        <DialogFooter>
                            <Button
                                type="button"
                                variant="outline"
                                onClick={() => setCreating(false)}
                            >
                                Annulla
                            </Button>
                            <Button type="submit">Apri editor</Button>
                        </DialogFooter>
                    </form>
                </DialogContent>
            </Dialog>
            <Dialog open={deleting} onOpenChange={setDeleting}>
                <DialogContent>
                    <DialogHeader>
                        <DialogTitle>Eliminare «{form.data.name}»?</DialogTitle>
                        <DialogDescription>
                            Il profilo sarà rimosso dal catalogo di stampa.
                        </DialogDescription>
                    </DialogHeader>
                    <DialogFooter>
                        <Button
                            variant="outline"
                            disabled={form.processing}
                            onClick={() => setDeleting(false)}
                        >
                            Annulla
                        </Button>
                        <Button
                            variant="destructive"
                            disabled={form.processing}
                            onClick={() => {
                                if (!form.data.id) return;
                                form.submit(destroy(form.data.id), {
                                    preserveScroll: true,
                                    onSuccess: (page) => {
                                        setDeleting(false);
                                        const next = (
                                            page.props
                                                .templates as LabelTemplate[]
                                        )[0];
                                        if (next) load(next);
                                        else {
                                            setActive(false);
                                            form.setData(
                                                emptyProfile(form.data.width),
                                            );
                                            // Without values it replaces the defaults; with values it would keep the dates of the deleted profile.
                                            form.setDefaults();
                                            form.clearErrors();
                                        }
                                    },
                                    onError: () => setDeleting(false),
                                });
                            }}
                        >
                            Elimina profilo
                        </Button>
                    </DialogFooter>
                </DialogContent>
            </Dialog>
            <Dialog
                open={!!leave}
                onOpenChange={(open) => {
                    if (!open) setLeave(null);
                }}
            >
                <DialogContent aria-describedby={undefined}>
                    <DialogHeader>
                        <DialogTitle>
                            Scartare le modifiche al profilo?
                        </DialogTitle>
                    </DialogHeader>
                    <DialogFooter>
                        <Button
                            variant="outline"
                            onClick={() => setLeave(null)}
                        >
                            Continua modifica
                        </Button>
                        <Button
                            variant="destructive"
                            onClick={() => {
                                leave?.();
                                setLeave(null);
                            }}
                        >
                            Scarta modifiche
                        </Button>
                    </DialogFooter>
                </DialogContent>
            </Dialog>
        </>
    );
}
Labels.layout = {
    breadcrumbs: [
        { title: 'Amministrazione', href: administration() },
        { title: 'Etichette', href: index() },
    ],
};
