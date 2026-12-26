import { SaveButton } from '@/components/save-button';
import { Head, useForm, usePage } from '@inertiajs/react';
import { Mail, Send } from 'lucide-react';
import { useRef, useState } from 'react';
import { toast } from 'sonner';
import {
    IntegrationStatus,
    StatusDetails,
} from '@/components/integration-header';
import { ListPageHeader } from '@/components/list-page-header';
import PasswordInput from '@/components/password-input';
import { SettingsColumn } from '@/components/settings-column';
import { Button } from '@/components/ui/button';
import {
    Card,
    CardContent,
    CardFooter,
    CardHeader,
    CardTitle,
} from '@/components/ui/card';
import {
    Field,
    FieldDescription,
    FieldError,
    FieldGroup,
    FieldLabel,
    FieldLegend,
    FieldSet,
} from '@/components/ui/field';
import { Input } from '@/components/ui/input';
import {
    Dialog,
    DialogClose,
    DialogContent,
    DialogFooter,
    DialogHeader,
    DialogTitle,
    DialogTrigger,
} from '@/components/ui/dialog';
import {
    Select,
    SelectContent,
    SelectGroup,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from '@/components/ui/select';
import { Separator } from '@/components/ui/separator';
import { Spinner } from '@/components/ui/spinner';
import {
    Tooltip,
    TooltipContent,
    TooltipTrigger,
} from '@/components/ui/tooltip';
import { focusFirstInvalid } from '@/lib/focus';
import { index as administration } from '@/routes/administration';
import { edit, update, test as sendTest } from '@/routes/administration/email';

type Settings = {
    host: string;
    port: number;
    security: 'none' | 'starttls' | 'tls';
    username: string | null;
    from_address: string;
    from_name: string;
};

function formData(settings: Settings | null) {
    return {
        host: settings?.host ?? '',
        port: String(settings?.port ?? 587),
        security: settings?.security ?? 'starttls',
        username: settings?.username ?? '',
        password: '',
        from_address: settings?.from_address ?? '',
        from_name: settings?.from_name ?? '',
    };
}

export default function Email({
    settings,
    hasPassword,
}: {
    settings: Settings | null;
    hasPassword: boolean;
}) {
    const { auth } = usePage().props;
    const form = useForm(formData(settings));
    const testForm = useForm({ recipient: auth.user.email });
    const [testing, setTesting] = useState(false);
    // Set on submit; the request starts once the dialog has closed so its toast follows the close.
    const sendOnClose = useRef(false);
    const busy = form.processing || testForm.processing;
    const testBlocked = form.isDirty
        ? 'Salva prima le modifiche'
        : settings === null
          ? 'Salva prima le impostazioni'
          : null;
    const testButton = (
        <Button
            type="button"
            variant="outline"
            disabled={testBlocked !== null || busy}
        >
            {testForm.processing ? (
                <Spinner data-icon="inline-start" />
            ) : (
                <Send data-icon="inline-start" />
            )}
            Invia prova
        </Button>
    );

    return (
        <>
            <Head title="Email · Amministrazione" />
            <div className="flex min-w-0 flex-col gap-6 p-4 md:p-6">
                <ListPageHeader
                    title="Email"
                    icon={Mail}
                    extra={
                        settings ? (
                            <IntegrationStatus
                                state="active"
                                details={
                                    <StatusDetails
                                        items={[
                                            [
                                                'Server',
                                                `${settings.host}:${settings.port}`,
                                            ],
                                            ['Mittente', settings.from_address],
                                        ]}
                                    />
                                }
                            />
                        ) : (
                            <IntegrationStatus
                                state="unconfigured"
                                details="In uso la configurazione di sistema"
                            />
                        )
                    }
                />
                <SettingsColumn>
                    <form
                        noValidate
                        onSubmit={(event) => {
                            event.preventDefault();
                            form.submit(update(), {
                                preserveScroll: true,
                                onSuccess: (page) => {
                                    const saved = formData(
                                        page.props.settings as Settings,
                                    );
                                    form.setData(saved);
                                    form.setDefaults(saved);
                                },
                            });
                        }}
                    >
                        <Card>
                            <CardHeader>
                                <CardTitle>
                                    <h3>Server SMTP</h3>
                                </CardTitle>
                            </CardHeader>
                            <CardContent>
                                <FieldSet disabled={busy}>
                                    <FieldGroup>
                                        <Field data-invalid={!!form.errors.host}>
                                            <FieldLabel htmlFor="host">
                                                Host *
                                            </FieldLabel>
                                            <Input
                                                id="host"
                                                name="host"
                                                value={form.data.host}
                                                onChange={(event) =>
                                                    form.setData(
                                                        'host',
                                                        event.target.value,
                                                    )
                                                }
                                                required
                                                maxLength={253}
                                                autoComplete="off"
                                                placeholder="smtp.example.com"
                                                aria-invalid={!!form.errors.host}
                                                aria-describedby={
                                                    form.errors.host
                                                        ? 'host-error'
                                                        : undefined
                                                }
                                            />
                                            <FieldError id="host-error">
                                                {form.errors.host}
                                            </FieldError>
                                        </Field>
                                        <FieldGroup className="grid gap-5 sm:grid-cols-[8rem_minmax(0,1fr)]">
                                            <Field
                                                data-invalid={!!form.errors.port}
                                            >
                                                <FieldLabel htmlFor="port">
                                                    Porta *
                                                </FieldLabel>
                                                <Input
                                                    id="port"
                                                    name="port"
                                                    inputMode="numeric"
                                                    required
                                                    value={form.data.port}
                                                    onChange={(event) =>
                                                        form.setData(
                                                            'port',
                                                            event.target.value,
                                                        )
                                                    }
                                                    aria-invalid={
                                                        !!form.errors.port
                                                    }
                                                    aria-describedby={
                                                        form.errors.port
                                                            ? 'port-error'
                                                            : undefined
                                                    }
                                                />
                                                <FieldError id="port-error">
                                                    {form.errors.port}
                                                </FieldError>
                                            </Field>
                                            <Field
                                                data-invalid={
                                                    !!form.errors.security
                                                }
                                            >
                                                <FieldLabel htmlFor="security">
                                                    Sicurezza
                                                </FieldLabel>
                                                <Select
                                                    value={form.data.security}
                                                    onValueChange={(value) =>
                                                        form.setData(
                                                            'security',
                                                            value as Settings['security'],
                                                        )
                                                    }
                                                    disabled={busy}
                                                >
                                                    <SelectTrigger
                                                        id="security"
                                                        className="w-full"
                                                        aria-invalid={
                                                            !!form.errors.security
                                                        }
                                                        aria-describedby={
                                                            form.errors.security
                                                                ? 'security-error'
                                                                : undefined
                                                        }
                                                    >
                                                        <SelectValue />
                                                    </SelectTrigger>
                                                    <SelectContent>
                                                        <SelectGroup>
                                                            <SelectItem value="none">
                                                                Nessuna cifratura
                                                            </SelectItem>
                                                            <SelectItem value="starttls">
                                                                STARTTLS
                                                            </SelectItem>
                                                            <SelectItem value="tls">
                                                                SSL/TLS
                                                            </SelectItem>
                                                        </SelectGroup>
                                                    </SelectContent>
                                                </Select>
                                                <FieldError id="security-error">
                                                    {form.errors.security}
                                                </FieldError>
                                            </Field>
                                        </FieldGroup>
                                        <Separator />
                                        <FieldSet>
                                            <FieldLegend>
                                                Autenticazione
                                            </FieldLegend>
                                            <FieldGroup>
                                                <Field
                                                    data-invalid={
                                                        !!form.errors.username
                                                    }
                                                >
                                                    <FieldLabel htmlFor="username">
                                                        Nome utente
                                                    </FieldLabel>
                                                    <Input
                                                        id="username"
                                                        name="username"
                                                        value={form.data.username}
                                                        onChange={(event) =>
                                                            form.setData(
                                                                'username',
                                                                event.target.value,
                                                            )
                                                        }
                                                        maxLength={255}
                                                        autoComplete="off"
                                                        aria-invalid={
                                                            !!form.errors.username
                                                        }
                                                        aria-describedby={
                                                            form.errors.username
                                                                ? 'username-error'
                                                                : undefined
                                                        }
                                                    />
                                                    <FieldError id="username-error">
                                                        {form.errors.username}
                                                    </FieldError>
                                                </Field>
                                                <Field
                                                    data-invalid={
                                                        !!form.errors.password
                                                    }
                                                >
                                                    <FieldLabel htmlFor="password">
                                                        {hasPassword
                                                            ? 'Nuova password'
                                                            : 'Password'}
                                                    </FieldLabel>
                                                    <PasswordInput
                                                        id="password"
                                                        name="password"
                                                        value={form.data.password}
                                                        onChange={(event) =>
                                                            form.setData(
                                                                'password',
                                                                event.target.value,
                                                            )
                                                        }
                                                        maxLength={4096}
                                                        autoComplete="new-password"
                                                        aria-invalid={
                                                            !!form.errors.password
                                                        }
                                                        aria-describedby="password-hint password-error"
                                                        disabled={busy}
                                                    />
                                                    {hasPassword ? (
                                                        <FieldDescription id="password-hint">
                                                            Password salvata. Lascia
                                                            vuoto per conservarla.
                                                        </FieldDescription>
                                                    ) : null}
                                                    <FieldError id="password-error">
                                                        {form.errors.password}
                                                    </FieldError>
                                                </Field>
                                            </FieldGroup>
                                        </FieldSet>
                                        <Separator />
                                        <FieldSet>
                                            <FieldLegend>Mittente</FieldLegend>
                                            <FieldGroup className="grid gap-5 sm:grid-cols-2">
                                                <Field
                                                    data-invalid={
                                                        !!form.errors.from_name
                                                    }
                                                >
                                                    <FieldLabel htmlFor="from_name">
                                                        Nome *
                                                    </FieldLabel>
                                                    <Input
                                                        id="from_name"
                                                        name="from_name"
                                                        value={form.data.from_name}
                                                        onChange={(event) =>
                                                            form.setData(
                                                                'from_name',
                                                                event.target.value,
                                                            )
                                                        }
                                                        required
                                                        maxLength={255}
                                                        autoComplete="off"
                                                        aria-invalid={
                                                            !!form.errors.from_name
                                                        }
                                                        aria-describedby={
                                                            form.errors.from_name
                                                                ? 'from-name-error'
                                                                : undefined
                                                        }
                                                    />
                                                    <FieldError id="from-name-error">
                                                        {form.errors.from_name}
                                                    </FieldError>
                                                </Field>
                                                <Field
                                                    data-invalid={
                                                        !!form.errors.from_address
                                                    }
                                                >
                                                    <FieldLabel htmlFor="from_address">
                                                        Indirizzo email *
                                                    </FieldLabel>
                                                    <Input
                                                        id="from_address"
                                                        name="from_address"
                                                        type="email"
                                                        value={
                                                            form.data.from_address
                                                        }
                                                        onChange={(event) =>
                                                            form.setData(
                                                                'from_address',
                                                                event.target.value,
                                                            )
                                                        }
                                                        required
                                                        maxLength={255}
                                                        autoComplete="off"
                                                        aria-invalid={
                                                            !!form.errors
                                                                .from_address
                                                        }
                                                        aria-describedby={
                                                            form.errors.from_address
                                                                ? 'from-address-error'
                                                                : undefined
                                                        }
                                                    />
                                                    <FieldError id="from-address-error">
                                                        {form.errors.from_address}
                                                    </FieldError>
                                                </Field>
                                            </FieldGroup>
                                        </FieldSet>
                                    </FieldGroup>
                                </FieldSet>
                            </CardContent>
                            <CardFooter className="flex-wrap justify-between gap-3">
                                <SaveButton
                                    processing={form.processing}
                                    saved={settings !== null && !form.isDirty}
                                    disabled={busy}
                                />
                                {testBlocked ? (
                                    <Tooltip>
                                        <TooltipTrigger asChild>
                                            {/* Disabled buttons emit no pointer events; the span keeps the tooltip reachable. */}
                                            <span tabIndex={0}>{testButton}</span>
                                        </TooltipTrigger>
                                        <TooltipContent>
                                            {testBlocked}
                                        </TooltipContent>
                                    </Tooltip>
                                ) : (
                                    <Dialog
                                        open={testing}
                                        onOpenChange={setTesting}
                                    >
                                        <DialogTrigger asChild>
                                            {testButton}
                                        </DialogTrigger>
                                        <DialogContent
                                            aria-describedby={undefined}
                                            onCloseAutoFocus={() => {
                                                if (!sendOnClose.current) return;
                                                sendOnClose.current = false;
                                                testForm.submit(sendTest(), {
                                                    preserveScroll: true,
                                                    onError: (errors) =>
                                                        toast.error(
                                                            Object.values(
                                                                errors,
                                                            )[0],
                                                        ),
                                                });
                                            }}
                                        >
                                            <DialogHeader>
                                                <DialogTitle>
                                                    Invia prova
                                                </DialogTitle>
                                            </DialogHeader>
                                            <form
                                                noValidate
                                                className="flex flex-col gap-5"
                                                onSubmit={(event) => {
                                                    event.preventDefault();
                                                    // The dialog is portaled, but React still bubbles submit to the SMTP form.
                                                    event.stopPropagation();
                                                    // Checked here because the request starts after the dialog has closed.
                                                    if (
                                                        !event.currentTarget.checkValidity()
                                                    ) {
                                                        testForm.setError(
                                                            'recipient',
                                                            'Il campo destinatario deve contenere un indirizzo email valido.',
                                                        );
                                                        focusFirstInvalid();
                                                        return;
                                                    }
                                                    sendOnClose.current = true;
                                                    setTesting(false);
                                                }}
                                            >
                                                <Field
                                                    data-invalid={
                                                        !!testForm.errors
                                                            .recipient
                                                    }
                                                >
                                                    <FieldLabel htmlFor="recipient">
                                                        Destinatario *
                                                    </FieldLabel>
                                                    <Input
                                                        id="recipient"
                                                        name="recipient"
                                                        type="email"
                                                        value={
                                                            testForm.data.recipient
                                                        }
                                                        onChange={(event) =>
                                                            testForm.setData(
                                                                'recipient',
                                                                event.target.value,
                                                            )
                                                        }
                                                        required
                                                        maxLength={255}
                                                        aria-invalid={
                                                            !!testForm.errors
                                                                .recipient
                                                        }
                                                        aria-describedby="recipient-error"
                                                    />
                                                    <FieldError id="recipient-error">
                                                        {
                                                            testForm.errors
                                                                .recipient
                                                        }
                                                    </FieldError>
                                                </Field>
                                                <DialogFooter>
                                                    <DialogClose asChild>
                                                        <Button
                                                            type="button"
                                                            variant="outline"
                                                        >
                                                            Annulla
                                                        </Button>
                                                    </DialogClose>
                                                    <Button type="submit">
                                                        <Send data-icon="inline-start" />
                                                        Invia
                                                    </Button>
                                                </DialogFooter>
                                            </form>
                                        </DialogContent>
                                    </Dialog>
                                )}
                            </CardFooter>
                        </Card>
                    </form>
                </SettingsColumn>
            </div>
        </>
    );
}

Email.layout = {
    breadcrumbs: [
        { title: 'Amministrazione', href: administration() },
        { title: 'Email', href: edit() },
    ],
};
