import { usePage } from '@inertiajs/react';
import { Breadcrumbs } from '@/components/breadcrumbs';
import { CompanySwitcher } from '@/components/companies/company-switcher';
import { GlobalSearch } from '@/components/global-search';
import { NotificationBell } from '@/components/notification-bell';
import { Separator } from '@/components/ui/separator';
import { SidebarTrigger } from '@/components/ui/sidebar';
import { cn } from '@/lib/utils';
import type { BreadcrumbItem as BreadcrumbItemType } from '@/types';

export function AppSidebarHeader({
    breadcrumbs = [],
}: {
    breadcrumbs?: BreadcrumbItemType[];
}) {
    const {
        component,
        props: { navigationArea },
    } = usePage();
    const inAdministration = navigationArea === 'administration';
    // These areas do not depend on the company, so its switcher would only change what is behind them.
    const hidesCompany =
        inAdministration || component.startsWith('settings/');
    return (
        <header className="flex min-h-16 shrink-0 flex-wrap items-center gap-3 border-b px-4 py-3 md:px-6">
            <div className="flex min-w-0 flex-1 items-center gap-3">
                <SidebarTrigger className="-ml-1" />
                <Separator orientation="vertical" className="h-4" />
                <Breadcrumbs breadcrumbs={breadcrumbs} />
            </div>
            <div
                className={cn(
                    'flex items-center gap-3',
                    !inAdministration && 'w-full xl:ml-auto xl:w-auto',
                    !hidesCompany &&
                        'flex-col items-stretch sm:flex-row sm:items-center',
                )}
            >
                {inAdministration ? null : <GlobalSearch />}
                <div className="flex items-center gap-3">
                    {hidesCompany ? null : <CompanySwitcher />}
                    <NotificationBell />
                </div>
            </div>
        </header>
    );
}
