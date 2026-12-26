import { Head, router, usePage } from '@inertiajs/react';
import { Bell } from 'lucide-react';
import { ListPageHeader } from '@/components/list-page-header';
import { Card } from '@/components/ui/card';
import { Switch } from '@/components/ui/switch';
import { edit, preferences } from '@/routes/notifications';
import { edit as editProfile } from '@/routes/profile';

const sources = {
    notify_snipe_it: 'Snipe-IT',
    notify_mikrotik: 'MikroTik',
    notify_unifi: 'UniFi',
    notify_google_drive: 'Google Drive',
} as const;

type Source = keyof typeof sources;

export default function Notifications() {
    const { user } = usePage().props.auth;

    function toggle(source: Source, enabled: boolean) {
        router.patch(
            preferences(),
            {
                notify_snipe_it: user.notify_snipe_it,
                notify_mikrotik: user.notify_mikrotik,
                notify_unifi: user.notify_unifi,
                notify_google_drive: user.notify_google_drive,
                [source]: enabled,
            },
            { preserveScroll: true },
        );
    }

    return (
        <>
            <Head title="Notifiche · Impostazioni personali" />

            <ListPageHeader title="Notifiche" icon={Bell} />

            <Card className="gap-0 overflow-hidden py-0">
                <div className="border-b bg-muted/40 px-6 py-2 text-sm text-muted-foreground">
                    Sincronizzazione non riuscita o ripristinata
                </div>
                <ul className="divide-y">
                    {(Object.keys(sources) as Source[]).map((source) => (
                        <li
                            key={source}
                            className="flex items-center justify-between gap-4 px-6 py-3"
                        >
                            <label
                                htmlFor={source}
                                className="min-w-0 text-sm font-medium"
                            >
                                {sources[source]}
                            </label>
                            <Switch
                                id={source}
                                checked={user[source]}
                                onCheckedChange={(checked) =>
                                    toggle(source, checked)
                                }
                            />
                        </li>
                    ))}
                </ul>
            </Card>
        </>
    );
}

Notifications.layout = {
    breadcrumbs: [
        { title: 'Impostazioni personali', href: editProfile() },
        { title: 'Notifiche', href: edit() },
    ],
};
