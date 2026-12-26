import type { PropsWithChildren } from 'react';
import { SettingsColumn } from '@/components/settings-column';

// Section navigation (Profilo, Sicurezza, Aspetto, Notifiche) lives in the app sidebar.
export default function SettingsLayout({ children }: PropsWithChildren) {
    return (
        <div className="flex min-w-0 flex-1 flex-col p-4 md:p-6">
            <SettingsColumn>{children}</SettingsColumn>
        </div>
    );
}
