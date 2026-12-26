import { Head } from '@inertiajs/react';
import { Palette } from 'lucide-react';
import AppearanceTabs from '@/components/appearance-tabs';
import { ListPageHeader } from '@/components/list-page-header';
import { Card, CardContent } from '@/components/ui/card';
import { edit as editAppearance } from '@/routes/appearance';
import { edit as editProfile } from '@/routes/profile';

export default function Appearance() {
    return (
        <>
            <Head title="Aspetto · Impostazioni personali" />

            <ListPageHeader title="Aspetto" icon={Palette} />

            <Card>
                <CardContent className="flex flex-wrap items-center justify-between gap-4">
                    <h2 className="text-sm font-medium">Tema</h2>
                    <AppearanceTabs />
                </CardContent>
            </Card>
        </>
    );
}

Appearance.layout = {
    breadcrumbs: [
        { title: 'Impostazioni personali', href: editProfile() },
        { title: 'Aspetto', href: editAppearance() },
    ],
};
