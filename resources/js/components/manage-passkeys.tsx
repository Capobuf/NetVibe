import { router } from '@inertiajs/react';
import { KeyRound } from 'lucide-react';
import { destroy } from '@/actions/Laravel/Passkeys/Http/Controllers/PasskeyRegistrationController';
import { EmptyState } from '@/components/empty-state';
import PasskeyItem from '@/components/passkey-item';
import PasskeyRegistration from '@/components/passkey-register';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import type { Passkey } from '@/types/auth';

export type Props = {
    canManagePasskeys?: boolean;
    passkeys?: Passkey[];
};

export default function ManagePasskeys(props: Props) {
    const passkeys = props.passkeys ?? [];

    const handleDelete = (id: number, onError: () => void) => {
        router.delete(destroy.url(id), {
            preserveScroll: true,
            onError,
        });
    };

    const handleRegisterSuccess = () => {
        router.reload();
    };

    if (!(props.canManagePasskeys ?? false)) {
        return null;
    }

    return (
        <Card>
            <CardHeader>
                <CardTitle>
                    <h2>Passkey</h2>
                </CardTitle>
            </CardHeader>
            <CardContent className="flex flex-col items-start gap-6">
                {passkeys.length > 0 ? (
                    <>
                        <div className="w-full overflow-hidden rounded-lg border border-border">
                            {passkeys.map((passkey) => (
                                <PasskeyItem
                                    key={passkey.id}
                                    passkey={passkey}
                                    onDelete={handleDelete}
                                />
                            ))}
                        </div>
                        <PasskeyRegistration onSuccess={handleRegisterSuccess} />
                    </>
                ) : (
                    <EmptyState
                        compact
                        icon={KeyRound}
                        title="Nessuna passkey"
                        className="w-full border"
                    >
                        <PasskeyRegistration onSuccess={handleRegisterSuccess} />
                    </EmptyState>
                )}
            </CardContent>
        </Card>
    );
}
