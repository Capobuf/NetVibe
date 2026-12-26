import { Head, router } from '@inertiajs/react';
import { useState } from 'react';
import { Monitor } from 'lucide-react';
import { useSiteContext } from '@/hooks/use-site-context';
import { UnifiMark } from '@/components/unifi-mark';
import { MikrotikMark } from '@/components/mikrotik-mark';
import { unifiState } from '@/components/unifi/types';
import { ListPageHeader } from '@/components/list-page-header';
import { NewItemButton } from '@/components/new-item-button';
import { Tabs, TabsList, TabsTrigger, TabsContent } from '@/components/ui/tabs';
import { Badge } from '@/components/ui/badge';
import { DeviceForm } from '@/components/devices/device-form';
import { DeviceImage } from '@/components/devices/device-image';
import {
    SnipeItImport,
    type SnipeItImportData,
} from '@/components/devices/snipe-it-import';
import { DataTable } from '@/components/data-table';
import { DeviceIps } from '@/components/devices/device-ips';
import TextLink from '@/components/text-link';
import { Button } from '@/components/ui/button';
import {
    Select,
    SelectContent,
    SelectGroup,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from '@/components/ui/select';
import { index, show } from '@/routes/companies/sites/devices';
import type { Company, Site } from '@/types/company';
import {
    type Device,
    type DeviceView,
    type Manufacturer,
} from '@/types/device';

type Props = {
    company: Company;
    site: Site;
    devices: Device[];
    manufacturers: Manufacturer[];
    snipeIt: boolean;
    snipeItImport?: SnipeItImportData | null;
    view: DeviceView;
};
export default function Devices(props: Props) {
    return <DeviceList key={props.site.id} {...props} />;
}

function DeviceList({
    company,
    site,
    devices,
    manufacturers,
    snipeIt,
    snipeItImport,
    view,
}: Props) {
    const [manufacturer, setManufacturer] = useState('all');
    const [type, setType] = useState('all');
    const activeFilters =
        Number(manufacturer !== 'all') + Number(type !== 'all');
    const manufacturerIds = new Set(
        devices.map((device) => device.manufacturer_id),
    );
    const typeIds = new Set(
        devices.map((device) => device.model?.model_type_id ?? null),
    );
    const types = Array.from(
        new Map(
            devices.flatMap((device) =>
                device.model?.model_type
                    ? [
                          [
                              device.model.model_type.id,
                              device.model.model_type,
                          ] as const,
                      ]
                    : [],
            ),
        ).values(),
    ).sort((a, b) => a.name.localeCompare(b.name));
    const route = { company: company.id, site: site.id };
    const deviceUrl = (device: Device) =>
        show({ ...route, device: device.id }, { query: { view } });
    const context = useSiteContext(company, site);
    const viewDevices =
        view === 'all'
            ? devices
            : devices.filter((device) => device.is_infrastructure);
    const rows = viewDevices.filter(
        (d) =>
            (manufacturer === 'all' ||
                d.manufacturer_id === Number(manufacturer)) &&
            (type === 'all' || d.model?.model_type_id === Number(type)),
    );
    const value = (
        d: Device,
        c:
            | 'image'
            | 'name'
            | 'manufacturer'
            | 'model'
            | 'type'
            | 'ips'
            | 'source'
            | 'state',
    ) =>
        c === 'image'
            ? null
            : c === 'state'
              ? d.unifi
                  ? unifiState(d.unifi.state, d.unifi.stale)
                  : null
              : c === 'source'
                ? [
                      d.mikrotik_connection_exists ? 'MikroTik' : null,
                      d.unifi ? 'UniFi' : null,
                  ]
                      .filter(Boolean)
                      .join(', ') || null
                : c === 'manufacturer'
                  ? d.manufacturer.name
                  : c === 'model'
                    ? (d.model?.name ?? null)
                    : c === 'type'
                      ? (d.model?.model_type?.name ?? null)
                      : c === 'ips'
                        ? (d.ips?.join(', ') ?? '')
                        : d.name;
    return (
        <>
            <Head title={`Dispositivi · ${context}`} />
            <div className="flex min-w-0 flex-1 flex-col gap-5 p-4 md:p-6">
                <ListPageHeader
                    title="Dispositivi"
                    icon={Monitor}
                    actions={
                        <>
                            {snipeIt ? (
                                <SnipeItImport
                                    company={company}
                                    site={site}
                                    data={snipeItImport}
                                />
                            ) : null}
                            <DeviceForm
                                {...route}
                                manufacturers={manufacturers}
                                view={view}
                            />
                        </>
                    }
                />
                <Tabs
                    value={view}
                    onValueChange={(value) =>
                        router.get(
                            index.url(route, { query: { view: value } }),
                            {},
                            { preserveState: true, preserveScroll: true },
                        )
                    }
                    className="gap-4"
                >
                    <TabsList aria-label="Vista dispositivi">
                        {(
                            [
                                [
                                    'infrastructure',
                                    'Infrastruttura',
                                    devices.filter(
                                        (device) => device.is_infrastructure,
                                    ).length,
                                ],
                                ['all', 'Tutti', devices.length],
                            ] as const
                        ).map(([key, label, count]) => (
                            <TabsTrigger key={key} value={key}>
                                {label}
                                <Badge
                                    variant="secondary"
                                    className="tabular-nums"
                                >
                                    {count}
                                </Badge>
                            </TabsTrigger>
                        ))}
                    </TabsList>
                    <TabsContent value={view} forceMount>
                        <DataTable
                            name="devices"
                            variant="list"
                            searchLabel="Cerca dispositivi"
                            total={viewDevices.length}
                            filterKey={`${view}:${manufacturer}:${type}`}
                            rows={rows}
                            columns={[
                                {
                                    id: 'image',
                                    label: 'Immagine',
                                    visible: true,
                                    sortable: false,
                                },
                                { id: 'name', label: 'Nome', visible: true },
                                {
                                    id: 'manufacturer',
                                    label: 'Produttore',
                                    visible: true,
                                },
                                {
                                    id: 'model',
                                    label: 'Modello',
                                    visible: true,
                                },
                                { id: 'type', label: 'Tipo', visible: true },
                                {
                                    id: 'ips',
                                    label: 'IP documentati',
                                    visible: true,
                                },
                                {
                                    id: 'source',
                                    label: 'Fonte',
                                    visible: false,
                                },
                                {
                                    id: 'state',
                                    label: 'Stato osservato',
                                    visible: true,
                                },
                            ]}
                            hiddenColumns={[
                                ...(viewDevices.some(
                                    (device) => device.image_url,
                                )
                                    ? []
                                    : (['image'] as const)),
                                ...(devices.some((device) => device.unifi)
                                    ? []
                                    : devices.some(
                                            (device) =>
                                                device.mikrotik_connection_exists,
                                        )
                                      ? (['state'] as const)
                                      : (['source', 'state'] as const)),
                            ]}
                            value={value}
                            render={(d, c) =>
                                c === 'image' ? (
                                    <DeviceImage
                                        src={d.image_url}
                                        name={d.name}
                                        // The negative margin keeps the row as high as one of text only.
                                        className="-my-1.5 h-8 w-14"
                                    />
                                ) : c === 'name' ? (
                                    <div className="flex items-center gap-2">
                                        {d.mikrotik_connection_exists ? (
                                            <span
                                                role="img"
                                                aria-label="Integrazione MikroTik"
                                            >
                                                <MikrotikMark className="size-4 shrink-0" />
                                            </span>
                                        ) : null}
                                        {d.unifi ? (
                                            <span
                                                role="img"
                                                aria-label="Fonte UniFi"
                                            >
                                                <UnifiMark className="size-4 shrink-0" />
                                            </span>
                                        ) : null}
                                        <TextLink
                                            href={deviceUrl(d)}
                                            className="whitespace-nowrap"
                                        >
                                            {d.name}
                                        </TextLink>
                                    </div>
                                ) : c === 'ips' ? (
                                    d.ips?.length ? (
                                        <DeviceIps
                                            ips={d.ips}
                                            name={d.name}
                                            inTable
                                        />
                                    ) : (
                                        <span className="text-muted-foreground">
                                            —
                                        </span>
                                    )
                                ) : c === 'type' && d.model?.model_type ? (
                                    <Badge variant="secondary">
                                        {d.model.model_type.name}
                                    </Badge>
                                ) : (
                                    <span className="whitespace-nowrap">
                                        {value(d, c) || '—'}
                                    </span>
                                )
                            }
                            onRowClick={(d) => router.visit(deviceUrl(d))}
                            rowOpensDialog={false}
                            icon={Monitor}
                            empty={
                                view === 'infrastructure'
                                    ? 'Nessun dispositivo in Infrastruttura'
                                    : 'Nessun dispositivo'
                            }
                            emptyAction={
                                // With devices under «Tutti» this view is only a filter.
                                devices.length ? null : (
                                    <DeviceForm
                                        {...route}
                                        manufacturers={manufacturers}
                                        view={view}
                                        trigger={
                                            <NewItemButton variant="outline">
                                                Nuovo dispositivo
                                            </NewItemButton>
                                        }
                                    />
                                )
                            }
                            activeFilters={activeFilters}
                            filters={
                                (viewDevices.length > 0 &&
                                    (manufacturerIds.size > 1 ||
                                        typeIds.size > 1)) ||
                                activeFilters > 0 ? (
                                    <>
                                        {manufacturerIds.size > 1 ||
                                        manufacturer !== 'all' ? (
                                            <Select
                                                value={manufacturer}
                                                onValueChange={setManufacturer}
                                            >
                                                <SelectTrigger
                                                    className="w-full"
                                                    aria-label="Filtra per produttore"
                                                >
                                                    <SelectValue />
                                                </SelectTrigger>
                                                <SelectContent>
                                                    <SelectGroup>
                                                        <SelectItem value="all">
                                                            Tutti i produttori
                                                        </SelectItem>
                                                        {manufacturers
                                                            .filter(
                                                                (m) =>
                                                                    manufacturerIds.has(
                                                                        m.id,
                                                                    ) ||
                                                                    String(
                                                                        m.id,
                                                                    ) ===
                                                                        manufacturer,
                                                            )
                                                            .map((m) => (
                                                                <SelectItem
                                                                    key={m.id}
                                                                    value={String(
                                                                        m.id,
                                                                    )}
                                                                >
                                                                    {m.name}
                                                                </SelectItem>
                                                            ))}
                                                    </SelectGroup>
                                                </SelectContent>
                                            </Select>
                                        ) : null}
                                        {typeIds.size > 1 || type !== 'all' ? (
                                            <Select
                                                value={type}
                                                onValueChange={setType}
                                            >
                                                <SelectTrigger
                                                    className="w-full"
                                                    aria-label="Filtra per tipo"
                                                >
                                                    <SelectValue />
                                                </SelectTrigger>
                                                <SelectContent>
                                                    <SelectGroup>
                                                        <SelectItem value="all">
                                                            Tutti i tipi
                                                        </SelectItem>
                                                        {types.map((type) => (
                                                            <SelectItem
                                                                key={type.id}
                                                                value={String(
                                                                    type.id,
                                                                )}
                                                            >
                                                                {type.name}
                                                            </SelectItem>
                                                        ))}
                                                    </SelectGroup>
                                                </SelectContent>
                                            </Select>
                                        ) : null}
                                        {activeFilters > 0 ? (
                                            <Button
                                                variant="ghost"
                                                className="justify-start"
                                                onClick={() => {
                                                    setManufacturer('all');
                                                    setType('all');
                                                }}
                                            >
                                                Azzera filtri
                                            </Button>
                                        ) : null}
                                    </>
                                ) : null
                            }
                        />
                    </TabsContent>
                </Tabs>
            </div>
        </>
    );
}
Devices.layout = ({ company, site, view }: Props) => ({
    breadcrumbs: [
        {
            title: 'Dispositivi',
            href: index(
                { company: company.id, site: site.id },
                { query: { view } },
            ),
        },
    ],
});
