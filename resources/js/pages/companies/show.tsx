import { Head, router } from '@inertiajs/react';
import { MapPin } from 'lucide-react';
import SiteForm from '@/components/companies/site-form';
import { DataTable } from '@/components/data-table';
import TextLink from '@/components/text-link';
import { EmptyState } from '@/components/empty-state';
import { NewItemButton } from '@/components/new-item-button';
import { show as siteShow } from '@/routes/companies/sites';
import { show as settingsShow } from '@/routes/companies/settings';
import type { Company, Site } from '@/types/company';

export default function CompanyShow({
    company,
    sites,
}: {
    company: Company;
    sites: Site[];
}) {
    const siteUrl = (site: Site) =>
        siteShow({ company: company.id, site: site.id });

    return (
        <>
            <Head
                title={`Sedi · ${company.name}`}
            />
            <div className="flex min-w-0 flex-1 flex-col gap-6 p-4 md:p-6 lg:gap-8">
                {sites.length > 1 ? (
                    <DataTable
                        name="sites"
                        variant="list"
                        searchLabel="Cerca sedi"
                        rows={sites}
                        columns={[
                            { id: 'name', label: 'Nome sede', visible: true },
                        ]}
                        value={(site, column) => site[column]}
                        render={(site) => (
                            <TextLink
                                href={siteUrl(site)}
                                className="flex w-fit items-center gap-3"
                            >
                                <MapPin className="size-4 shrink-0 text-muted-foreground" />
                                {site.name}
                            </TextLink>
                        )}
                        onRowClick={(site) => router.visit(siteUrl(site))}
                        rowOpensDialog={false}
                        actions={(site) => (
                            <SiteForm
                                company={company}
                                sites={sites}
                                site={site}
                            />
                        )}
                        icon={MapPin}
                    />
                ) : (
                    <EmptyState
                        icon={MapPin}
                        title="Una sola sede"
                        className="border"
                    >
                        <SiteForm
                            company={company}
                            sites={sites}
                            trigger={
                                <NewItemButton variant="outline">
                                    Nuova sede
                                </NewItemButton>
                            }
                        />
                    </EmptyState>
                )}
            </div>
        </>
    );
}

CompanyShow.layout = ({ company }: { company: Company }) => ({
    breadcrumbs: [
        { title: 'Impostazioni azienda', href: settingsShow(company.id) },
        { title: 'Sedi', href: settingsShow(company.id) },
    ],
});
