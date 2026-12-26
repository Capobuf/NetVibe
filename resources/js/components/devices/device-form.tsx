import { DeleteButton } from '@/components/delete-button';
import { SaveButton } from '@/components/save-button';
import { NewItemButton } from '@/components/new-item-button';
import { CopyValue } from '@/components/copy-value';
import { Form, usePage } from '@inertiajs/react';
import { useEffect, useRef, useState, type ReactNode } from 'react';
import { DeviceImage } from '@/components/devices/device-image';
import {
    ExternalLink,
    ImageUp,
    Settings2,
    Trash2,
    TriangleAlert,
} from 'lucide-react';
import { GuidedDeletion } from '@/components/networks/guided-deletion';
import { Button } from '@/components/ui/button';
import {
    MikrotikDevice,
    type MikrotikConnection,
} from '@/components/devices/mikrotik-device';
import {
    SnipeItDevice,
    snipeItProblem,
    type SnipeDevice,
} from '@/components/devices/snipe-it-device';
import { MikrotikMark } from '@/components/mikrotik-mark';
import { SnipeItMark } from '@/components/snipe-it-mark';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import {
    Sheet,
    SheetClose,
    SheetContent,
    SheetFooter,
    SheetHeader,
    SheetTitle,
    SheetTrigger,
} from '@/components/ui/sheet';
import {
    Field,
    FieldDescription,
    FieldGroup,
    FieldLabel,
    FieldTitle,
} from '@/components/ui/field';
import { ToggleGroup, ToggleGroupItem } from '@/components/ui/toggle-group';
import { Input } from '@/components/ui/input';
import InputError from '@/components/input-error';
import { cn } from '@/lib/utils';
import {
    classification as saveClassification,
    deletionImpact,
    destroy,
    store,
    update,
} from '@/routes/companies/sites/devices';
import { store as storeModel } from '@/routes/manufacturers/models';
import { CatalogCombobox } from '@/components/devices/catalog-combobox';
import { CatalogForm } from '@/components/devices/catalog-form';
import type {
    Manufacturer,
    Device,
    DeviceView,
    ModelType,
} from '@/types/device';

export function DeviceForm({
    company,
    site,
    manufacturers,
    device,
    snipeIt,
    isMikrotik = false,
    mikrotik = null,
    initialManagementTab,
    view = 'infrastructure',
    trigger,
}: {
    view?: DeviceView;
    /** Replaces «Nuovo» as the opener, for the empty state. */
    trigger?: ReactNode;
    company: number;
    site: number;
    manufacturers: Manufacturer[];
    device?: Device;
    snipeIt?: SnipeDevice | null;
    isMikrotik?: boolean;
    mikrotik?: MikrotikConnection | null;
    initialManagementTab?: string | null;
}) {
    const { auth, types } = usePage<{ types: ModelType[] }>().props;
    const [open, setOpen] = useState(!!initialManagementTab);
    const [selectedTab, setSelectedTab] = useState(
        initialManagementTab ?? 'general',
    );
    const tab =
        (selectedTab === 'snipe-it' && !snipeIt) ||
        (selectedTab === 'mikrotik' && !isMikrotik)
            ? 'general'
            : selectedTab;
    const [deleting, setDeleting] = useState(false);
    const [modelDraft, setModelDraft] = useState<{ name: string } | null>(null);
    const [model, setModel] = useState(String(device?.device_model_id ?? ''));
    const [classification, setClassification] = useState(
        device?.infrastructure_override == null
            ? 'inherit'
            : device.infrastructure_override
              ? 'infrastructure'
              : 'other',
    );
    const linked = !!snipeIt;
    const imageInput = useRef<HTMLInputElement>(null);
    const [imageFile, setImageFile] = useState<File | null>(null);
    const [imagePreview, setImagePreview] = useState<string | null>(null);
    const [removeImage, setRemoveImage] = useState(false);
    useEffect(() => {
        if (!imageFile) {
            setImagePreview(null);
            return;
        }
        const url = URL.createObjectURL(imageFile);
        setImagePreview(url);
        return () => URL.revokeObjectURL(url);
    }, [imageFile]);
    const integrationProblem =
        (snipeIt && snipeItProblem(snipeIt)) ||
        (mikrotik?.sync_status && mikrotik.sync_status !== 'ok') ||
        (mikrotik?.check_status && mikrotik.check_status !== 'ok') ||
        (mikrotik?.sync_summary?.problems ?? 0) > 0;
    const integrated = !!device && (isMikrotik || linked);
    const models = manufacturers.flatMap((manufacturer) =>
        (manufacturer.models ?? []).map((model) => ({
            ...model,
            name: `${manufacturer.name} · ${model.name}`,
        })),
    );
    const selectedModel = models.find((item) => String(item.id) === model);
    const inheritedClassification = selectedModel?.is_infrastructure
        ? 'infrastructure'
        : 'other';
    function closeModelDraft() {
        setModelDraft(null);
        requestAnimationFrame(() =>
            document.getElementById('device-model')?.focus(),
        );
    }
    return (
        <Sheet
            open={open}
            onOpenChange={(value) => {
                // Leaving the new model goes back to the device, with what was already typed.
                if (!value && modelDraft) {
                    closeModelDraft();
                    return;
                }
                setOpen(value);
                if (value) {
                    setDeleting(false);
                    setImageFile(null);
                    setRemoveImage(false);
                    setModel(String(device?.device_model_id ?? ''));
                    setClassification(
                        device?.infrastructure_override == null
                            ? 'inherit'
                            : device.infrastructure_override
                              ? 'infrastructure'
                              : 'other',
                    );
                }
            }}
        >
            <SheetTrigger asChild>
                {device ? (
                    <Button variant="outline">
                        <Settings2 data-icon="inline-start" />
                        Gestisci
                        {integrationProblem ? (
                            <>
                                <TriangleAlert
                                    className="text-destructive-foreground"
                                    data-icon="inline-end"
                                />
                                <span className="sr-only">
                                    : integrazioni da verificare
                                </span>
                            </>
                        ) : null}
                    </Button>
                ) : (
                    (trigger ?? (
                        <NewItemButton aria-label="Nuovo: crea dispositivo" />
                    ))
                )}
            </SheetTrigger>
            <SheetContent
                // The integration tabs hold tables; the width never changes between tabs.
                size={integrated ? 'wide' : 'default'}
                className={modelDraft ? 'overflow-y-auto' : 'overflow-hidden'}
                aria-describedby={undefined}
            >
                {modelDraft ? null : (
                    <SheetHeader>
                        <SheetTitle>
                            {device
                                ? `${deleting ? 'Elimina' : 'Gestisci'} ${device.name}`
                                : 'Nuovo dispositivo'}
                        </SheetTitle>
                    </SheetHeader>
                )}
                <Tabs
                    value={tab}
                    onValueChange={setSelectedTab}
                    className={cn(
                        'min-h-0 min-w-0 flex-1 gap-0',
                        (deleting || modelDraft) && 'hidden',
                    )}
                >
                    {integrated ? (
                        <div className="shrink-0 overflow-x-auto border-b px-6 py-4">
                            <TabsList aria-label="Gestione dispositivo">
                                <TabsTrigger value="general">
                                    Anagrafica
                                </TabsTrigger>
                                {isMikrotik ? (
                                    <TabsTrigger value="mikrotik">
                                        <MikrotikMark />
                                        MikroTik
                                    </TabsTrigger>
                                ) : null}
                                {snipeIt ? (
                                    <TabsTrigger value="snipe-it">
                                        <SnipeItMark />
                                        Snipe-IT
                                    </TabsTrigger>
                                ) : null}
                            </TabsList>
                        </div>
                    ) : null}
                    <TabsContent
                        value="general"
                        aria-label="Anagrafica dispositivo"
                        forceMount
                        className="flex min-h-0 flex-col data-[state=inactive]:hidden"
                    >
                        <Form
                            noValidate
                            className="flex min-h-0 flex-1 flex-col"
                            {...(device
                                ? linked
                                    ? saveClassification.form({
                                          company,
                                          site,
                                          device: device.id,
                                      })
                                    : update.form(
                                          { company, site, device: device.id },
                                          { query: { view } },
                                      )
                                : store.form(
                                      { company, site },
                                      { query: { view } },
                                  ))}
                            transform={(data) => ({
                                ...data,
                                infrastructure_override:
                                    classification === 'inherit'
                                        ? null
                                        : classification === 'infrastructure',
                            })}
                            onBefore={() => !modelDraft}
                            onSuccess={() => setOpen(false)}
                            options={{ preserveScroll: true }}
                        >
                            {({ errors, processing }) => (
                                <>
                                    <div className="flex min-h-0 flex-1 flex-col gap-6 overflow-y-auto p-6">
                                        {linked && device ? (
                                            <div className="flex flex-col gap-6">
                                                <DeviceImage
                                                    src={device.image_url}
                                                    name={device.name}
                                                    className="h-24 w-40"
                                                />
                                                <Button
                                                    asChild
                                                    variant="outline"
                                                    className="self-start"
                                                >
                                                    <a
                                                        href={snipeIt?.url}
                                                        target="_blank"
                                                        rel="noopener noreferrer"
                                                        aria-label="Apri in Snipe-IT (nuova scheda)"
                                                    >
                                                        Apri in Snipe-IT
                                                        <ExternalLink data-icon="inline-end" />
                                                    </a>
                                                </Button>
                                                <dl className="grid gap-5 sm:grid-cols-2">
                                                    {[
                                                        ['Nome', device.name],
                                                        [
                                                            'Modello',
                                                            device.model?.name,
                                                        ],
                                                        [
                                                            'Seriale',
                                                            device.serial_number,
                                                        ],
                                                        [
                                                            'Asset tag',
                                                            device.asset_tag,
                                                        ],
                                                    ].map(([label, value]) => (
                                                        <div
                                                            key={label}
                                                            className="flex min-w-0 flex-col gap-1"
                                                        >
                                                            <dt className="text-sm text-muted-foreground">
                                                                {label}
                                                            </dt>
                                                            <dd className="font-medium break-words">
                                                                {value ? (
                                                                    <CopyValue
                                                                        value={
                                                                            value
                                                                        }
                                                                        className="-mx-2 -my-1.5 font-medium"
                                                                    />
                                                                ) : (
                                                                    '—'
                                                                )}
                                                            </dd>
                                                        </div>
                                                    ))}
                                                </dl>
                                            </div>
                                        ) : (
                                            <FieldGroup>
                                                <Field
                                                    data-invalid={
                                                        !!errors.image
                                                    }
                                                >
                                                    <FieldTitle>
                                                        Immagine
                                                    </FieldTitle>
                                                    <div className="flex flex-wrap items-center gap-4">
                                                        <DeviceImage
                                                            src={
                                                                removeImage
                                                                    ? null
                                                                    : (imagePreview ??
                                                                      device?.image_url)
                                                            }
                                                            name={
                                                                device?.name ??
                                                                'nuovo dispositivo'
                                                            }
                                                            className="h-20 w-32"
                                                        />
                                                        <div className="flex min-w-0 flex-1 flex-col gap-2">
                                                            <input
                                                                ref={imageInput}
                                                                type="file"
                                                                name="image"
                                                                accept="image/png,image/jpeg,image/webp"
                                                                className="hidden"
                                                                onChange={(
                                                                    event,
                                                                ) => {
                                                                    setImageFile(
                                                                        event
                                                                            .target
                                                                            .files?.[0] ??
                                                                            null,
                                                                    );
                                                                    setRemoveImage(
                                                                        false,
                                                                    );
                                                                }}
                                                            />
                                                            <div className="flex min-w-0 items-center gap-3 text-foreground">
                                                                <Button
                                                                    type="button"
                                                                    variant="outline"
                                                                    disabled={
                                                                        processing
                                                                    }
                                                                    aria-invalid={
                                                                        !!errors.image
                                                                    }
                                                                    aria-describedby="device-image-name device-image-error device-image-formats"
                                                                    onClick={() =>
                                                                        imageInput.current?.click()
                                                                    }
                                                                >
                                                                    <ImageUp data-icon="inline-start" />
                                                                    Scegli
                                                                    immagine
                                                                </Button>
                                                                <span
                                                                    id="device-image-name"
                                                                    aria-live="polite"
                                                                    className="min-w-0 truncate text-sm"
                                                                >
                                                                    {
                                                                        imageFile?.name
                                                                    }
                                                                </span>
                                                            </div>
                                                            <p
                                                                id="device-image-formats"
                                                                className="text-xs text-muted-foreground"
                                                            >
                                                                PNG, JPG o WebP
                                                                · massimo 5 MB,
                                                                4096 × 4096 px
                                                            </p>
                                                            {!removeImage &&
                                                            (imageFile ||
                                                                device?.image_url) ? (
                                                                <Button
                                                                    type="button"
                                                                    variant="ghost"
                                                                    size="sm"
                                                                    className="self-start"
                                                                    disabled={
                                                                        processing
                                                                    }
                                                                    onClick={() => {
                                                                        setRemoveImage(
                                                                            true,
                                                                        );
                                                                        setImageFile(
                                                                            null,
                                                                        );
                                                                        if (
                                                                            imageInput.current
                                                                        )
                                                                            imageInput.current.value =
                                                                                '';
                                                                    }}
                                                                >
                                                                    <Trash2 />
                                                                    Rimuovi
                                                                    immagine
                                                                </Button>
                                                            ) : null}
                                                        </div>
                                                    </div>
                                                    <input
                                                        type="hidden"
                                                        name="remove_image"
                                                        value={
                                                            removeImage
                                                                ? '1'
                                                                : '0'
                                                        }
                                                    />
                                                    <InputError
                                                        id="device-image-error"
                                                        message={errors.image}
                                                    />
                                                </Field>
                                                <div className="grid items-start gap-7 @2xl/field-group:grid-cols-2">
                                                    <Field
                                                        data-invalid={!!errors.name}
                                                    >
                                                        <FieldLabel htmlFor="device-name">
                                                            Nome *
                                                        </FieldLabel>
                                                        <Input
                                                            id="device-name"
                                                            name="name"
                                                            defaultValue={
                                                                device?.name
                                                            }
                                                            maxLength={255}
                                                            autoFocus={
                                                                tab === 'general'
                                                            }
                                                            required
                                                            disabled={processing}
                                                            aria-invalid={
                                                                !!errors.name
                                                            }
                                                        />
                                                        <InputError
                                                            message={errors.name}
                                                        />
                                                    </Field>
                                                    <Field
                                                        data-invalid={
                                                            !!errors.device_model_id
                                                        }
                                                    >
                                                        <FieldLabel htmlFor="device-model">
                                                            Modello *
                                                        </FieldLabel>
                                                        <CatalogCombobox
                                                            id="device-model"
                                                            name="device_model_id"
                                                            items={models}
                                                            required
                                                            value={model}
                                                            onChange={setModel}
                                                            placeholder={
                                                                auth.user
                                                                    .is_superadmin
                                                                    ? 'Cerca o aggiungi modello…'
                                                                    : 'Cerca modello…'
                                                            }
                                                            onCreate={
                                                                auth.user
                                                                    .is_superadmin
                                                                    ? (name) => {
                                                                          setModelDraft(
                                                                              {
                                                                                  name,
                                                                              },
                                                                          );
                                                                      }
                                                                    : undefined
                                                            }
                                                            disabled={processing}
                                                            error={
                                                                errors.device_model_id
                                                            }
                                                        />
                                                    </Field>
                                                    <Field
                                                        data-invalid={
                                                            !!errors.serial_number
                                                        }
                                                    >
                                                        <FieldLabel htmlFor="device-serial">
                                                            Seriale
                                                        </FieldLabel>
                                                        <Input
                                                            id="device-serial"
                                                            name="serial_number"
                                                            defaultValue={
                                                                device?.serial_number ??
                                                                ''
                                                            }
                                                            maxLength={255}
                                                            disabled={processing}
                                                            aria-invalid={
                                                                !!errors.serial_number
                                                            }
                                                            aria-describedby="device-serial-error"
                                                        />
                                                        <InputError
                                                            id="device-serial-error"
                                                            message={
                                                                errors.serial_number
                                                            }
                                                        />
                                                    </Field>
                                                    <Field
                                                        data-invalid={
                                                            !!errors.asset_tag
                                                        }
                                                    >
                                                        <FieldLabel htmlFor="device-asset-tag">
                                                            Asset tag
                                                        </FieldLabel>
                                                        <Input
                                                            id="device-asset-tag"
                                                            name="asset_tag"
                                                            defaultValue={
                                                                device?.asset_tag ??
                                                                ''
                                                            }
                                                            maxLength={255}
                                                            disabled={processing}
                                                            aria-invalid={
                                                                !!errors.asset_tag
                                                            }
                                                        />
                                                        <InputError
                                                            message={
                                                                errors.asset_tag
                                                            }
                                                        />
                                                    </Field>
                                                </div>
                                            </FieldGroup>
                                        )}
                                        <FieldGroup>
                                            <Field
                                                // One column of the fields above.
                                                className="@2xl/field-group:w-[calc(50%-0.875rem)]"
                                                data-invalid={
                                                    !!errors.infrastructure_override
                                                }
                                            >
                                                <FieldLabel id="device-classification">
                                                    Classificazione
                                                </FieldLabel>
                                                <ToggleGroup
                                                    type="single"
                                                    variant="outline"
                                                    value={
                                                        classification ===
                                                        'inherit'
                                                            ? inheritedClassification
                                                            : classification
                                                    }
                                                    onValueChange={(value) => {
                                                        if (value)
                                                            setClassification(
                                                                value,
                                                            );
                                                    }}
                                                    disabled={processing}
                                                    aria-labelledby="device-classification"
                                                    aria-invalid={
                                                        !!errors.infrastructure_override
                                                    }
                                                    aria-describedby="device-classification-source device-classification-error"
                                                    className="w-full"
                                                >
                                                    <ToggleGroupItem
                                                        value="infrastructure"
                                                        className="flex-1"
                                                    >
                                                        Infrastruttura
                                                    </ToggleGroupItem>
                                                    <ToggleGroupItem
                                                        value="other"
                                                        className="flex-1"
                                                    >
                                                        Altri dispositivi
                                                    </ToggleGroupItem>
                                                </ToggleGroup>
                                                <div className="flex flex-wrap items-center justify-between gap-2">
                                                    <FieldDescription
                                                        id="device-classification-source"
                                                        aria-live="polite"
                                                    >
                                                        {classification ===
                                                        'inherit'
                                                            ? selectedModel?.model_type_id
                                                                ? 'Predefinita del tipo'
                                                                : 'Predefinita'
                                                            : 'Personalizzata'}
                                                    </FieldDescription>
                                                    {classification !==
                                                        'inherit' && (
                                                        <Button
                                                            type="button"
                                                            variant="ghost"
                                                            size="sm"
                                                            disabled={
                                                                processing
                                                            }
                                                            onClick={() =>
                                                                setClassification(
                                                                    'inherit',
                                                                )
                                                            }
                                                        >
                                                            {selectedModel?.model_type_id
                                                                ? 'Ripristina dal tipo'
                                                                : 'Ripristina predefinita'}
                                                        </Button>
                                                    )}
                                                </div>
                                                <InputError
                                                    id="device-classification-error"
                                                    message={
                                                        errors.infrastructure_override
                                                    }
                                                />
                                            </Field>
                                        </FieldGroup>
                                    </div>
                                    <SheetFooter>
                                        {device ? (
                                            <DeleteButton
                                                id="device-delete"
                                                className="mr-auto"
                                                aria-label="Elimina dispositivo"
                                                disabled={processing}
                                                onClick={() =>
                                                    setDeleting(true)
                                                }
                                            />
                                        ) : null}
                                        <SheetClose asChild>
                                            <Button
                                                type="button"
                                                variant="outline"
                                                disabled={processing}
                                            >
                                                Annulla
                                            </Button>
                                        </SheetClose>
                                        <SaveButton
                                            // Keeps the three actions on one line on a phone.
                                            className="min-w-0 sm:min-w-36"
                                            processing={processing}
                                            disabled={!!modelDraft}
                                        >
                                            {device ? 'Salva' : 'Crea'}
                                        </SaveButton>
                                    </SheetFooter>
                                </>
                            )}
                        </Form>
                    </TabsContent>
                    {device && isMikrotik ? (
                        <TabsContent
                            value="mikrotik"
                            forceMount
                            className="flex min-h-0 flex-col gap-5 overflow-y-auto p-6 data-[state=inactive]:hidden"
                        >
                            <MikrotikDevice
                                company={company}
                                site={site}
                                device={device.id}
                                connection={mikrotik}
                            />
                        </TabsContent>
                    ) : null}
                    {device && snipeIt ? (
                        <TabsContent
                            value="snipe-it"
                            className="min-h-0 overflow-y-auto p-6"
                        >
                            <SnipeItDevice
                                company={company}
                                source={snipeIt}
                                device={device}
                            />
                        </TabsContent>
                    ) : null}
                </Tabs>
                {deleting && device ? (
                    <div className="min-h-0 flex-1 overflow-y-auto p-6">
                        <GuidedDeletion
                            kind="device"
                            previewUrl={deletionImpact.url({
                                company,
                                site,
                                device: device.id,
                            })}
                            action={destroy.form({
                                company,
                                site,
                                device: device.id,
                            })}
                            onCancel={() => {
                                setDeleting(false);
                                requestAnimationFrame(() =>
                                    document
                                        .getElementById(
                                            linked
                                                ? 'device-delete'
                                                : 'device-name',
                                        )
                                        ?.focus(),
                                );
                            }}
                            onSuccess={() => setOpen(false)}
                        />
                    </div>
                ) : null}
                {modelDraft && (
                    <CatalogForm
                        title="Nuovo modello"
                        embedded
                        onOpenChange={(value) => {
                            if (!value) closeModelDraft();
                        }}
                        initialName={modelDraft.name}
                        manufacturers={manufacturers}
                        manufacturerId={
                            models.find((item) => String(item.id) === model)
                                ?.manufacturer_id
                        }
                        types={types ?? []}
                        action={(producer) => storeModel.form(producer)}
                        onCreated={(created) => {
                            setModel(String(created.id));
                        }}
                    />
                )}
            </SheetContent>
        </Sheet>
    );
}
