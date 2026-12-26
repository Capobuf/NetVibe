import { Form } from '@inertiajs/react';
import { Trash2, TriangleAlert } from 'lucide-react';
import { useRef } from 'react';
import ProfileController from '@/actions/App/Http/Controllers/Settings/ProfileController';
import { DeleteButton } from '@/components/delete-button';
import Heading from '@/components/heading';
import InputError from '@/components/input-error';
import PasswordInput from '@/components/password-input';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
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
import { Label } from '@/components/ui/label';
import { Spinner } from '@/components/ui/spinner';

export default function DeleteUser() {
    const passwordInput = useRef<HTMLInputElement>(null);

    return (
        <div className="space-y-6">
            <Heading
                variant="small"
                title="Elimina account"
                description="Elimina il tuo account da tutte le aziende"
            />
            <Alert variant="destructive">
                <TriangleAlert />
                <AlertTitle>Attenzione</AlertTitle>
                <AlertDescription>
                    <p>
                        Procedi con cautela: questa operazione non può essere
                        annullata.
                    </p>
                    <Dialog>
                        <DialogTrigger asChild>
                            <DeleteButton
                                className="mt-2"
                                data-test="delete-user-button"
                            >
                                Elimina account
                            </DeleteButton>
                        </DialogTrigger>
                        <DialogContent>
                            <DialogHeader>
                                <DialogTitle>Elimina account</DialogTitle>
                                <DialogDescription>
                                    Il tuo account e tutte le associazioni alle
                                    aziende saranno eliminati definitivamente. I
                                    dati IPAM saranno conservati. Inserisci la
                                    password per confermare.
                                </DialogDescription>
                            </DialogHeader>

                            <Form
                                {...ProfileController.destroy.form()}
                                options={{
                                    preserveScroll: true,
                                }}
                                onError={() => passwordInput.current?.focus()}
                                resetOnSuccess
                                className="space-y-6"
                            >
                                {({
                                    resetAndClearErrors,
                                    processing,
                                    errors,
                                }) => (
                                    <>
                                        <div className="grid gap-2">
                                            <Label htmlFor="password">
                                                Password *
                                            </Label>

                                            <PasswordInput
                                                id="password"
                                                name="password"
                                                ref={passwordInput}
                                                autoComplete="current-password"
                                            />

                                            <InputError
                                                message={errors.password}
                                            />
                                            <InputError message={errors.user} />
                                        </div>

                                        <DialogFooter>
                                            <DialogClose asChild>
                                                <Button
                                                    variant="outline"
                                                    onClick={() =>
                                                        resetAndClearErrors()
                                                    }
                                                >
                                                    Annulla
                                                </Button>
                                            </DialogClose>

                                            <Button
                                                type="submit"
                                                variant="destructive"
                                                disabled={processing}
                                                data-test="confirm-delete-user-button"
                                            >
                                                {processing ? (
                                                    <Spinner />
                                                ) : (
                                                    <Trash2 data-icon="inline-start" />
                                                )}
                                                Elimina account
                                            </Button>
                                        </DialogFooter>
                                    </>
                                )}
                            </Form>
                        </DialogContent>
                    </Dialog>
                </AlertDescription>
            </Alert>
        </div>
    );
}
