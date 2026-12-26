import { SaveButton } from '@/components/save-button';
import { Form, Head, usePage } from '@inertiajs/react';
import { Link } from '@inertiajs/react';
import { CircleCheck, UserRound } from 'lucide-react';
import ProfileController from '@/actions/App/Http/Controllers/Settings/ProfileController';
import DeleteUser from '@/components/delete-user';
import InputError from '@/components/input-error';
import { ListPageHeader } from '@/components/list-page-header';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Card, CardContent } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { edit } from '@/routes/profile';
import type { Auth } from '@/types';
import { send } from '@/routes/verification';

type PageProps = {
    auth: Auth;
};

export default function Profile({
    mustVerifyEmail,
    status,
}: {
    mustVerifyEmail: boolean;
    status?: string;
}) {
    const { auth } = usePage<PageProps>().props;

    return (
        <>
            <Head title="Profilo · Impostazioni personali" />

            <ListPageHeader title="Profilo" icon={UserRound} />

            <Card>
                <Form
                    noValidate
                    {...ProfileController.update.form()}
                    options={{
                        preserveScroll: true,
                    }}
                    setDefaultsOnSuccess
                >
                    {({ processing, errors, isDirty }) => (
                        <CardContent className="flex flex-col gap-6">
                            <div className="grid gap-2">
                                <Label htmlFor="name">Nome *</Label>

                                <Input
                                    id="name"
                                    className="mt-1 block w-full"
                                    defaultValue={auth.user.name}
                                    name="name"
                                    readOnly={processing}
                                    required
                                    autoComplete="name"
                                    placeholder="Nome completo"
                                    aria-invalid={!!errors.name}
                                />

                                <InputError
                                    className="mt-2"
                                    message={errors.name}
                                />
                            </div>

                            <div className="grid gap-2">
                                <Label htmlFor="email">Indirizzo email *</Label>

                                <Input
                                    id="email"
                                    type="email"
                                    className="mt-1 block w-full"
                                    defaultValue={auth.user.email}
                                    name="email"
                                    readOnly={processing}
                                    required
                                    autoComplete="username"
                                    aria-invalid={!!errors.email}
                                />

                                <InputError
                                    className="mt-2"
                                    message={errors.email}
                                />
                            </div>

                            {mustVerifyEmail &&
                                auth.user.email_verified_at === null && (
                                    <div>
                                        <p className="-mt-4 text-sm text-muted-foreground">
                                            Il tuo indirizzo email non è
                                            verificato.{' '}
                                            <Link
                                                href={send()}
                                                as="button"
                                                className="rounded-sm font-medium text-foreground transition-colors hover:text-muted-foreground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
                                            >
                                                Invia di nuovo l’email di
                                                verifica.
                                            </Link>
                                        </p>

                                        {status ===
                                            'verification-link-sent' && (
                                            <Alert className="mt-2">
                                                <CircleCheck />
                                                <AlertDescription>
                                                    Abbiamo inviato un nuovo
                                                    link di verifica al tuo
                                                    indirizzo email.
                                                </AlertDescription>
                                            </Alert>
                                        )}
                                    </div>
                                )}

                            <div className="flex items-center gap-4">
                                <SaveButton
                                    processing={processing}
                                    saved={!isDirty}
                                    data-test="update-profile-button"
                                />
                            </div>
                        </CardContent>
                    )}
                </Form>
            </Card>

            <DeleteUser />
        </>
    );
}

Profile.layout = {
    breadcrumbs: [
        { title: 'Impostazioni personali', href: edit() },
        { title: 'Profilo', href: edit() },
    ],
};
