import { Head } from '@inertiajs/react';
import { Palette } from 'lucide-react';
import AppearanceTabs from '@/components/appearance-tabs';
import { ListPageHeader } from '@/components/list-page-header';
import { edit as editAppearance } from '@/routes/appearance';
import { edit as editProfile } from '@/routes/profile';

export default function Appearance() {
    return (
        <>
            <Head title="Aspetto · Impostazioni personali" />

            <ListPageHeader title="Aspetto" icon={Palette} />

            <AppearanceTabs />
        </>
    );
}

Appearance.layout = {
    breadcrumbs: [
        { title: 'Impostazioni personali', href: editProfile() },
        { title: 'Aspetto', href: editAppearance() },
    ],
};
