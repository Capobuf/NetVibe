import { Head, Link } from '@inertiajs/react';
import { ArrowRight, MapPin } from 'lucide-react';
import SiteForm from '@/components/companies/site-form';
import { DataTable } from '@/components/data-table';
import { IconButton } from '@/components/icon-button';
import {
    Empty,
    EmptyHeader,
    EmptyMedia,
    EmptyTitle,
} from '@/components/ui/empty';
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
                            <Link
                                href={siteShow({
                                    company: company.id,
                                    site: site.id,
                                })}
                                className="flex items-center gap-3 rounded-sm transition-colors hover:text-primary focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
                            >
                                <MapPin className="size-4 shrink-0 text-muted-foreground" />
                                {site.name}
                            </Link>
                        )}
                        actions={(site) => (
                            <>
                                <SiteForm
                                    company={company}
                                    sites={sites}
                                    site={site}
                                />
                                <IconButton
                                    label={'Apri subnet di ' + site.name}
                                    asChild
                                >
                                    <Link
                                        href={siteShow({
                                            company: company.id,
                                            site: site.id,
                                        })}
                                    >
                                        <ArrowRight />
                                    </Link>
                                </IconButton>
                            </>
                        )}
                        empty="Nessuna sede"
                    />
                ) : (
                    <Empty>
                        <EmptyHeader>
                            <EmptyMedia variant="icon">
                                <MapPin />
                            </EmptyMedia>
                            <EmptyTitle>Una sola sede</EmptyTitle>
                        </EmptyHeader>
                    </Empty>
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
