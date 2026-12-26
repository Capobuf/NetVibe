import { UnifiMark } from '@/components/unifi-mark';
import { Head, usePage } from '@inertiajs/react';
import {
    ChevronDown,
    Cloud,
    Plug,
    Plus,
    Search,
    Server,
    Settings2,
} from 'lucide-react';
import { useState } from 'react';
import { index as administration } from '@/routes/administration';
import { EmptyState } from '@/components/empty-state';
import {
    IntegrationHeader,
    IntegrationStatus,
    type IntegrationState,
} from '@/components/integration-header';
import { IntegrationTabs } from '@/components/integration-tabs';
import { ListPageHeader } from '@/components/list-page-header';
import { TableSearch } from '@/components/table-search';
import { index as unifiIndex } from '@/routes/administration/integrations/unifi';
import { UnifiConnectionForm } from '@/components/unifi/connection-form';
import {
    UnifiConnectionPanel,
    connectionState,
} from '@/components/unifi/connection-panel';
import {
    unifiAccess,
    type UnifiCompany,
    type UnifiConnection,
    type UnifiMode,
} from '@/components/unifi/types';
import { Button } from '@/components/ui/button';
import {
    Collapsible,
    CollapsibleContent,
    CollapsibleTrigger,
} from '@/components/ui/collapsible';
import {
    ItemContent,
    ItemDescription,
    ItemMedia,
    ItemTitle,
} from '@/components/ui/item';
import { index as integrations } from '@/routes/administration/integrations';
import { show as companySettings } from '@/routes/companies/settings';
import { show as companyIntegrations } from '@/routes/companies/settings/integrations';
import { index as companyUnifi } from '@/routes/companies/settings/integrations/unifi';
import { counted, formatDateTime } from '@/lib/utils';
import type { Company } from '@/types/company';

type Props = {
    company: Company | null;
    connections: UnifiConnection[];
    companies: UnifiCompany[];
};

export default function Unifi({ company, connections, companies = [] }: Props) {
    const { auth } = usePage().props;
    const [editor, setEditor] = useState<{
        mode: UnifiMode;
        connection?: UnifiConnection;
    } | null>(null);
    const [search, setSearch] = useState('');
    // The administration manages Cloud Connectors; a company manages its own hosts.
    const mode: UnifiMode = company ? 'direct' : 'cloud';
    const manageable = (connection: UnifiConnection) =>
        auth.user.is_superadmin && connection.mode === mode;
    const linkedSites = connections
        .flatMap((connection) => connection.sites)
        .filter((site) => site.site !== null).length;
    const state: IntegrationState = !connections.length
        ? 'unconfigured'
        : connections.some(
                (connection) =>
                    connection.enabled &&
                    connection.checked_at &&
                    connection.check_status !== 'ok',
            )
          ? 'error'
          : connections.every((connection) => !connection.enabled)
            ? 'suspended'
            : linkedSites
              ? 'active'
              : 'pending';
    const query = search.trim().toLocaleLowerCase();
    const matching = connections.filter(
        (connection) =>
            !query ||
            [
                connection.name,
                ...connection.sites.flatMap((site) => [
                    site.name,
                    site.console_name,
                    site.site?.company.name,
                    site.site?.name,
                ]),
            ]
                .join(' ')
                .toLocaleLowerCase()
                .includes(query),
    );
    // The administration has a single Cloud Connector: its header is the connector itself.
    const cloud = company
        ? undefined
        : connections.find((connection) => connection.mode === 'cloud');
    const rows = company
        ? matching
        : matching.filter((connection) => connection.mode !== 'cloud');
    const edit = (connection: UnifiConnection) =>
        setEditor({ mode: connection.mode, connection });
    const add =
        !auth.user.is_superadmin || cloud ? null : (
            // The main action of the page only until there is an access.
            <Button
                variant={company && connections.length ? 'outline' : 'default'}
                onClick={() => setEditor({ mode })}
            >
                {company ? (
                    <Plus data-icon="inline-start" />
                ) : (
                    <Settings2 data-icon="inline-start" />
                )}
                {company ? 'Aggiungi UniFi Host' : 'Configura'}
            </Button>
        );

    return (
        <>
            <Head title={`UniFi · ${company?.name ?? 'Integrazioni'}`} />
            <div className="flex min-w-0 flex-col gap-6 p-4 md:p-6">
                {!company ? (
                    <ListPageHeader title="Integrazioni" icon={Plug} />
                ) : null}
                <IntegrationTabs value="unifi" company={company}>
                    <div className="flex min-w-0 flex-col gap-6">
                        {cloud ? (
                            <UnifiConnectionPanel
                                key={cloud.id}
                                connection={cloud}
                                companies={companies}
                                readonly={!manageable(cloud)}
                                onEdit={() => edit(cloud)}
                                header={(actions) => (
                                    <IntegrationHeader
                                        mark={<UnifiMark className="size-5" />}
                                        title={unifiAccess.cloud}
                                        state={connectionState(cloud)}
                                        description={accessSummary(cloud)}
                                        actions={actions}
                                    />
                                )}
                            />
                        ) : (
                            <IntegrationHeader
                                mark={<UnifiMark className="size-5" />}
                                title={company ? 'UniFi' : unifiAccess.cloud}
                                state={company ? state : 'unconfigured'}
                                details={
                                    company && state === 'active'
                                        ? 'Sincronizzazione ogni ora'
                                        : undefined
                                }
                                description={
                                    company && connections.length
                                        ? [
                                              counted(
                                                  connections.length,
                                                  'accesso',
                                                  'accessi',
                                              ),
                                              counted(
                                                  linkedSites,
                                                  'sito collegato',
                                                  'siti collegati',
                                              ),
                                          ].join(' · ')
                                        : undefined
                                }
                                actions={add}
                            />
                        )}
                        {/* The field stays while its own text narrows the list. */}
                        {rows.length > 3 || search ? (
                            <TableSearch
                                label="Cerca accessi, console, siti o sedi"
                                total={connections.length}
                                value={search}
                                onChange={setSearch}
                            />
                        ) : null}
                        {rows.map((connection) => (
                            <AccessRow
                                key={connection.id}
                                connection={connection}
                                companies={companies}
                                readonly={!manageable(connection)}
                                defaultOpen={rows.length === 1}
                                onEdit={() => edit(connection)}
                            />
                        ))}
                        {!rows.length && (company || search) ? (
                            // The header already offers the add action.
                            <EmptyState
                                icon={search ? Search : UnifiMark}
                                title={
                                    search
                                        ? 'Nessun risultato'
                                        : 'Nessun sito UniFi collegato'
                                }
                                className="w-full max-w-3xl flex-none border"
                            />
                        ) : null}
                    </div>
                </IntegrationTabs>
            </div>
            {editor ? (
                <UnifiConnectionForm
                    key={editor.connection?.id ?? editor.mode}
                    connection={editor.connection}
                    mode={editor.mode}
                    companyId={company?.id ?? null}
                    onClose={() => setEditor(null)}
                />
            ) : null}
        </>
    );
}

/** One access of the list: it opens in place, so its dialogs never sit on another one. */
function AccessRow({
    connection,
    companies,
    readonly,
    defaultOpen,
    onEdit,
}: {
    connection: UnifiConnection;
    companies: UnifiCompany[];
    readonly: boolean;
    defaultOpen: boolean;
    onEdit: () => void;
}) {
    return (
        <Collapsible defaultOpen={defaultOpen} className="rounded-lg border">
            <CollapsibleTrigger asChild>
                <button
                    type="button"
                    className="group flex w-full items-center gap-4 rounded-lg p-4 text-left transition-colors outline-none hover:bg-muted/50 focus-visible:ring-[3px] focus-visible:ring-ring/50"
                >
                    <ItemMedia variant="icon">
                        {connection.mode === 'cloud' ? <Cloud /> : <Server />}
                    </ItemMedia>
                    <ItemContent className="min-w-0">
                        <ItemTitle className="flex-wrap">
                            <span className="break-words">
                                {connection.name}
                            </span>
                            <IntegrationStatus
                                state={connectionState(connection)}
                            />
                        </ItemTitle>
                        <ItemDescription className="line-clamp-none break-words">
                            {[
                                connection.mode === 'direct'
                                    ? unifiAccess.direct
                                    : null,
                                !readonly && connection.mode === 'direct'
                                    ? connection.server_url
                                    : null,
                                accessSummary(connection),
                            ]
                                .filter(Boolean)
                                .join(' · ')}
                        </ItemDescription>
                    </ItemContent>
                    <ChevronDown className="size-4 shrink-0 text-muted-foreground transition-transform group-data-[state=open]:rotate-180" />
                </button>
            </CollapsibleTrigger>
            <CollapsibleContent className="border-t p-4">
                <UnifiConnectionPanel
                    connection={connection}
                    companies={companies}
                    readonly={readonly}
                    onEdit={onEdit}
                />
            </CollapsibleContent>
        </Collapsible>
    );
}

function accessSummary(connection: UnifiConnection) {
    const linked = connection.sites.filter((site) => site.site !== null).length;

    return [
        // Console counts are visible only to whoever manages the Cloud Connector.
        connection.mode === 'cloud' && connection.hosts
            ? `${connection.selected_console_ids?.length ?? 0} di ${connection.hosts?.length ?? 0} console integrate`
            : null,
        counted(linked, 'sito collegato', 'siti collegati'),
        connection.checked_at
            ? `verificato il ${formatDateTime(connection.checked_at)}`
            : 'mai verificato',
    ]
        .filter(Boolean)
        .join(' · ');
}

Unifi.layout = ({ company }: Props) => ({
    breadcrumbs: company
        ? [
              {
                  title: 'Impostazioni azienda',
                  href: companySettings(company.id),
              },
              { title: 'Integrazioni', href: companyIntegrations(company.id) },
              { title: 'UniFi', href: companyUnifi(company.id) },
          ]
        : [
              { title: 'Amministrazione', href: administration() },
              { title: 'Integrazioni', href: integrations() },
              { title: 'UniFi', href: unifiIndex() },
          ],
});
