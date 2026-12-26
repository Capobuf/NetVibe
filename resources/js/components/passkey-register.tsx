import { usePasskeyRegister } from '@laravel/passkeys/react';
import { useState } from 'react';
import InputError from '@/components/input-error';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { focusFirstInvalid } from '@/lib/focus';

type Props = {
    onSuccess: () => void;
};

export default function PasskeyRegistration({ onSuccess }: Props) {
    const [name, setName] = useState(() => {
        const ua = navigator.userAgent;

        const browser = [
            { pattern: /Edg|Edge/, name: 'Edge' },
            { pattern: /OPR|Opera|OPiOS/, name: 'Opera' },
            { pattern: /Firefox|FxiOS/, name: 'Firefox' },
            { pattern: /Chrome|CriOS/, name: 'Chrome' },
            { pattern: /Safari/, name: 'Safari' },
        ].find(({ pattern }) => pattern.test(ua))?.name;

        const os = [
            { pattern: /iPhone/, name: 'iPhone' },
            { pattern: /iPad|Macintosh(?=.*Mobile)/, name: 'iPad' },
            { pattern: /Android/, name: 'Android' },
            { pattern: /Mac/, name: 'Mac' },
            { pattern: /Windows/, name: 'Windows' },
        ].find(({ pattern }) => pattern.test(ua))?.name;

        return [browser, os].filter(Boolean).join(' su ') || '';
    });

    const [showForm, setShowForm] = useState(false);
    const [missingName, setMissingName] = useState(false);
    const { register, isLoading, error, isSupported } = usePasskeyRegister({
        onSuccess: () => {
            setName('');
            setShowForm(false);
            onSuccess();
        },
    });

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();

        if (!name.trim()) {
            setMissingName(true);
            focusFirstInvalid();

            return;
        }

        await register(name);
    };

    const handleCancel = () => {
        setShowForm(false);
        setMissingName(false);
        setName('');
    };

    if (!isSupported) {
        return (
            <div className="text-sm text-muted-foreground">
                Le passkey non sono supportate in questo browser o contesto di connessione.
            </div>
        );
    }

    if (!showForm) {
        return (
            <Button variant="outline" onClick={() => setShowForm(true)}>
                Aggiungi passkey
            </Button>
        );
    }

    return (
        <form
            noValidate
            onSubmit={handleSubmit}
            className="w-full space-y-4 rounded-lg border border-border bg-muted/50 p-4 text-left"
        >
            <div className="grid gap-2">
                <Label htmlFor="passkey-name">Nome della passkey *</Label>
                <Input
                    id="passkey-name"
                    type="text"
                    value={name}
                    onChange={(e) => {
                        setName(e.target.value);
                        setMissingName(false);
                    }}
                    placeholder="Ad esempio: MacBook Pro, iPhone"
                    className="mt-1 block w-full border-foreground/20"
                    required
                    aria-invalid={missingName}
                    aria-describedby="passkey-name-error"
                    autoFocus
                />
                <InputError
                    id="passkey-name-error"
                    message={
                        missingName
                            ? 'Il campo nome è obbligatorio.'
                            : undefined
                    }
                />
            </div>

            {error && <InputError message={error} />}

            <div className="flex gap-2">
                <Button type="submit" disabled={isLoading}>
                    {isLoading ? 'Registrazione in corso…' : 'Registra passkey'}
                </Button>
                <Button type="button" variant="outline" onClick={handleCancel}>
                    Annulla
                </Button>
            </div>
        </form>
    );
}
