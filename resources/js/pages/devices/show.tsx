import { Head, router, usePage } from '@inertiajs/react';
import { useId, useRef, useState } from 'react';
import {
    Cable,
    EthernetPort,
    Link2,
    Monitor,
    Network,
    Pencil,
    Radar,
    Unplug,
    X,
    Zap,
} from 'lucide-react';
import {
    UnifiDeviceSummary,
    UnifiPorts,
    UnifiPortDetails,
    UnifiPortInfo,
} from '@/components/devices/unifi-device';
import { useSiteContext } from '@/hooks/use-site-context';
import type { UnifiDeviceDetail } from '@/components/unifi/types';
import { DeviceForm } from '@/components/devices/device-form';
import { SnipeItMark } from '@/components/snipe-it-mark';
import { MikrotikMark } from '@/components/mikrotik-mark';
import { UnifiMark } from '@/components/unifi-mark';
import {
    sourceStates,
    type SourceState,
} from '@/components/networks/source-avatar';
import { cn, formatDateTime } from '@/lib/utils';
import type { MikrotikConnection } from '@/components/devices/mikrotik-device';
import { type SnipeDevice } from '@/components/devices/snipe-it-device';
import { DataTable } from '@/components/data-table';
import { DeleteRowButton } from '@/components/delete-button';
import { EmptyState } from '@/components/empty-state';
import {
    PanelViewer,
    type PortAnchor,
} from '@/components/devices/panel-viewer';
import { NewIpMenu } from '@/components/devices/new-ip-menu';
import { InterfaceDetails } from '@/components/devices/interface-details';
import { InterfaceForm } from '@/components/devices/interface-form';
import {
    ObservedHostsList,
    ObservedHostsTable,
} from '@/components/devices/observed-hosts';
import {
    PortLink,
    PortLinkDialog,
    UnlinkDialog,
    portTitle,
    adjacencySource,
    type Adjacency,
    type Cabling,
    type DeviceLink,
} from '@/components/devices/port-link';
import { connectionTypes, type CableEnd } from '@/lib/rack-cabling';
import type { TopologyObservation } from '@/types/topology';
import { MikrotikInterfaceBadge } from '@/components/devices/mikrotik-interface-badge';
import { AddIpForm, type AvailableIp } from '@/components/devices/add-ip-form';
import IpAddressForm from '@/components/networks/ip-address-form';
import { Separator } from '@/components/ui/separator';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { IconButton } from '@/components/icon-button';
import { ListPageHeader } from '@/components/list-page-header';
import { NewItemButton } from '@/components/new-item-button';
import TextLink from '@/components/text-link';
import {
    DropdownMenu,
    DropdownMenuContent,
    DropdownMenuGroup,
    DropdownMenuItem,
    DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { Tabs, TabsList, TabsTrigger, TabsContent } from '@/components/ui/tabs';
import {
    Popover,
    PopoverContent,
    PopoverAnchor,
    PopoverArrow,
    PopoverHeader,
    PopoverTitle,
} from '@/components/ui/popover';
import {
    Tooltip,
    TooltipContent,
    TooltipTrigger,
} from '@/components/ui/tooltip';
import { index, show } from '@/routes/companies/sites/devices';
import { edit as editModel } from '@/routes/manufacturers/models';
import { index as modelIndex } from '@/routes/device-models';
import { ReleaseIp } from '@/components/devices/release-ip';
import { show as subnetShow } from '@/routes/companies/sites/subnets';
import { connectorTypes, type Port } from '@/lib/hardware-editor/document';
import {
    interfaceName,
    interfaceMac,
    type Device,
    type DeviceView,
    type DeviceInterface,
    type Manufacturer,
    type MikrotikInterface,
} from '@/types/device';
import type { Company, Site } from '@/types/company';
import {
    vlanLabel,
    type Subnet,
    type Vlan,
    type ExcludedRange,
    type IpStatus,
    type Tag,
} from '@/types/network';

type LinkedIp = AvailableIp & {
    device_interface_id: number | null;
    mac_address: string | null;
    subnet: Subnet & { vlan: Vlan | null };
};
type InterfaceRow = DeviceInterface | Port;
type Props = {
    view: DeviceView;
    company: Company;
    site: Site;
    device: Device & { unifi?: UnifiDeviceDetail | null };
    snipeIt: SnipeDevice | null;
    isMikrotik: boolean;
    mikrotik: MikrotikConnection | null;
    mikrotikInterfaces: MikrotikInterface[];
    initialTab: string;
    initialManagementTab: string | null;
    manufacturers: Manufacturer[];
    assetUrls: Record<string, string>;
    initialInterfaceId: number | null;
    ips: LinkedIp[];
    availableIps?: AvailableIp[];
    subnets: (Subnet & { excludedRanges: ExcludedRange[] })[];
    statuses: IpStatus[];
    tags: Tag[];
    observed: TopologyObservation[];
    links: DeviceLink[];
    adjacent: Record<string, Adjacency>;
    cablingRevision: number;
    cabling?: Cabling;
    sources: DeviceSource[];
};
type DeviceSource = {
    vendor: 'snipe-it' | 'mikrotik' | 'unifi';
    seen_at: string | null;
    state: SourceState | null;
    issue: string | null;
};
const vendors = {
    'snipe-it': { name: 'Snipe-IT', Mark: SnipeItMark },
    mikrotik: { name: 'MikroTik', Mark: MikrotikMark },
    unifi: { name: 'UniFi', Mark: UnifiMark },
} as const;

/** One integration of the device and its state; it is managed from «Gestisci». */
function SourceBadge({ source }: { source: DeviceSource }) {
    const { name, Mark } = vendors[source.vendor];
    const state = source.state ? sourceStates[source.state] : null;
    const Icon = state?.icon;

    return (
        <Tooltip>
            <TooltipTrigger asChild>
                <Badge variant="outline" tabIndex={0} className="gap-1.5 py-1">
                    <Mark className="size-3.5" />
                    {name}
                    <span className="flex items-center gap-1 font-normal text-muted-foreground">
                        {Icon ? (
                            <Icon
                                aria-hidden="true"
                                className={cn('size-3', state.className)}
                            />
                        ) : (
                            <span
                                aria-hidden="true"
                                className={cn(
                                    'size-1.5 rounded-full',
                                    source.seen_at
                                        ? 'bg-emerald-500'
                                        : 'bg-muted-foreground',
                                )}
                            />
                        )}
                        {state?.label ??
                            (source.seen_at ? 'Aggiornato' : 'Mai aggiornato')}
                    </span>
                </Badge>
            </TooltipTrigger>
            <TooltipContent className="max-w-80">
                {source.issue ? <p>{source.issue}</p> : null}
                <p>
                    {source.seen_at
                        ? `Ultimo aggiornamento ${formatDateTime(source.seen_at)}`
                        : 'Mai aggiornato'}
                </p>
            </TooltipContent>
        </Tooltip>
    );
}

export default function DeviceShow({
    view,
    company,
    site,
    device,
    snipeIt,
    isMikrotik,
    mikrotik,
    mikrotikInterfaces,
    initialTab,
    initialManagementTab,
    manufacturers,
    assetUrls,
    ips,
    availableIps,
    subnets,
    statuses,
    tags,
    initialInterfaceId,
    observed,
    links,
    adjacent,
    cablingRevision,
    cabling,
    sources,
}: Props) {
    const { auth } = usePage().props;
    const [tab, setTab] = useState(initialTab);
    const [creating, setCreating] = useState<'interface' | 'ip' | null>(null);
    const newTrigger = useRef<HTMLButtonElement>(null);
    // The button of an empty tab disappears once the first item exists: then the focus goes to «Nuovo».
    const emptyTrigger = useRef<HTMLElement | null>(null);
    function create(kind: 'interface' | 'ip', trigger?: HTMLElement) {
        emptyTrigger.current = trigger ?? null;
        setCreating(kind);
    }
    const newDialog = {
        onOpenChange: (open: boolean) => {
            if (!open) setCreating(null);
        },
        onCloseAutoFocus: (event: Event) => {
            event.preventDefault();
            (emptyTrigger.current?.isConnected
                ? emptyTrigger.current
                : newTrigger.current
            )?.focus();
        },
    };
    const [releasingIp, setReleasingIp] = useState<{
        id: number;
        ip: string;
    } | null>(null);
    const releaseFocus = useRef<HTMLElement | null>(null);
    function releaseIp(ip: { id: number; ip: string }, trigger: HTMLElement) {
        releaseFocus.current = trigger;
        setReleasingIp(ip);
        setPortOpen(false);
    }
    const [port, setPort] = useState<Port | null>(null);
    const [portOpen, setPortOpen] = useState(false);
    const portAnchor = useRef<PortAnchor | null>(null);
    const portFocus = useRef<HTMLElement | null>(null);
    const portTitleId = useId();
    const [linking, setLinking] = useState<{
        port: Port;
        destination?: CableEnd;
        source?: string;
        fromPopup: boolean;
    } | null>(null);
    const [cablingLoading, setCablingLoading] = useState(false);
    const [unlinking, setUnlinking] = useState<{
        link: DeviceLink;
        port: Port;
    } | null>(null);
    // Dialogs opened from the popup return to its port; from a table, to the clicked action.
    const linkFocus = useRef<HTMLElement | null>(null);
    // LLDP or CDP prefill the device and port they report beyond this port, when they name both.
    function documentLink(
        port: Port,
        trigger: HTMLElement,
        destination?: CableEnd,
    ) {
        const reported = adjacent[port.id];
        const prefill =
            reported &&
            (!destination || destination.device_id === reported.device_id)
                ? reported
                : undefined;
        linkFocus.current = portOpen ? portFocus.current : trigger;
        setLinking({
            port,
            destination: prefill
                ? {
                      device_id: prefill.device_id,
                      connector_id: prefill.connector_id,
                  }
                : destination,
            source: prefill ? adjacencySource(prefill) : undefined,
            fromPopup: portOpen,
        });
        setPortOpen(false);
        // Occupied ports and the device list must be current when the cable is chosen.
        setCablingLoading(true);
        router.reload({
            only: ['cabling', 'cablingRevision'],
            onFinish: () => setCablingLoading(false),
        });
    }
    function unlink(link: DeviceLink, port: Port, trigger: HTMLElement) {
        linkFocus.current = portOpen ? portFocus.current : trigger;
        setUnlinking({ link, port });
        setPortOpen(false);
    }
    const initialInterface = device.interfaces.find(
        (item) => item.id === initialInterfaceId,
    );
    const initialPort = device.model?.panel
        ? [
              ...device.model.panel.faces.front.ports,
              ...device.model.panel.faces.rear.ports,
          ].find(
              (port) =>
                  port.id === initialInterface?.connector_id && !port.hidden,
          )
        : undefined;
    const [interfaceId, setInterfaceId] = useState<number | null>(
        initialPort ? null : initialInterfaceId,
    );
    const [documentingInterfaceId, setDocumentingInterfaceId] = useState<
        number | undefined
    >();
    const [documentingSubnet, setDocumentingSubnet] = useState<
        Props['subnets'][number] | null
    >(null);
    const returnFocus = useRef<HTMLElement | null>(null);
    // «Collega IP» and the deletion of an IP are steps of the interface dialog, not dialogs over it.
    const [interfaceStep, setInterfaceStep] = useState<
        'link' | { id: number; ip: string } | null
    >(null);
    const stepFocus = useRef<HTMLElement | null>(null);
    function openInterfaceStep(
        step: NonNullable<typeof interfaceStep>,
        trigger: HTMLElement,
    ) {
        stepFocus.current = trigger;
        setInterfaceStep(step);
    }
    function closeInterfaceStep() {
        setInterfaceStep(null);
        requestAnimationFrame(() => stepFocus.current?.focus());
    }
    const editingInterface = device.interfaces.find(
        (item) => item.id === interfaceId,
    );
    const interfaceIps = ips.filter(
        (ip) => ip.device_interface_id === interfaceId,
    );
    function editInterface(
        id: number,
        trigger = document.getElementById(`interface-${id}`) ??
            document.getElementById(`row-device-interfaces-${id}`),
    ) {
        returnFocus.current = trigger;
        setInterfaceId(id);
    }
    const route = { company: company.id, site: site.id, device: device.id };
    const panel = device.model?.panel;
    const ports = panel
        ? [...panel.faces.front.ports, ...panel.faces.rear.ports]
        : [];
    const interfaceRows: InterfaceRow[] = [
        ...device.interfaces,
        ...ports.filter(
            (port) =>
                !device.interfaces.some(
                    (item) => item.connector_id === port.id,
                ),
        ),
    ];
    const portOf = (row: InterfaceRow) =>
        'connector_id' in row
            ? ports.find((port) => port.id === row.connector_id)
            : row;
    const linkOn = (port?: Port) =>
        port ? links.find((link) => link.connector_id === port.id) : undefined;
    const cableable = (port?: Port): port is Port =>
        !!port && connectionTypes(port.type).length > 0;
    function interfaceRowValue(row: InterfaceRow, column: string) {
        const item = 'connector_id' in row ? row : null;
        const connector =
            'connector_id' in row
                ? ports.find((port) => port.id === row.connector_id)
                : row;
        switch (column) {
            case 'name':
                return 'connector_id' in row
                    ? interfaceName(row, ports)
                    : row.label || connectorTypes[row.type].name;
            case 'connector':
                return connector?.label || null;
            case 'port_type':
                return connector?.type === 'rj45'
                    ? 'Ethernet (RJ45)'
                    : connector
                      ? connectorTypes[connector.type].name
                      : null;
            case 'kind':
                return item?.kind === 'logical' ? 'Logica' : 'Fisica';
            case 'link': {
                const link = linkOn(portOf(row));
                return link
                    ? `${link.peer.name ?? 'Dispositivo'} · ${link.peer.port}`
                    : null;
            }
            case 'ips':
                return item
                    ? ips
                          .filter((ip) => ip.device_interface_id === item.id)
                          .map((ip) => ip.ip)
                          .join(', ')
                    : null;
            default:
                return item ? interfaceMac(item) : null;
        }
    }
    function openInterfaceRow(row: InterfaceRow) {
        if ('connector_id' in row) {
            editInterface(row.id);
        }
    }
    const selected = port
        ? device.interfaces.find((i) => i.connector_id === port.id)
        : null;
    const unifiPort = selected
        ? device.unifi?.ports.find(
              (observed) => observed.device_interface_id === selected.id,
          )
        : null;
    const portObserved = port
        ? observed.filter((row) => row.connector_id === port.id)
        : [];
    const portLink = linkOn(port ?? undefined);
    const siteRoute = { company: company.id, site: site.id };
    const canLinkPort =
        auth.canEditIpam && cableable(port ?? undefined) && !portLink;
    // Quick action on an inventory device seen on a free port: prefilled, still confirmed in the dialog.
    function observedLinkAction(row: TopologyObservation) {
        const rowPort = row.connector_id
            ? ports.find((item) => item.id === row.connector_id)
            : undefined;
        if (
            !auth.canEditIpam ||
            !row.device_id ||
            !cableable(rowPort) ||
            linkOn(rowPort)
        )
            return null;
        const deviceId = row.device_id;
        return (
            <IconButton
                label={`Collega a ${row.name ?? 'questo dispositivo'}`}
                variant="ghost"
                className="size-8"
                onClick={(event) =>
                    documentLink(rowPort, event.currentTarget, {
                        device_id: deviceId,
                        connector_id: '',
                    })
                }
            >
                <Cable />
            </IconButton>
        );
    }
    function portLinkAction(row: InterfaceRow) {
        const rowPort = portOf(row);
        if (!auth.canEditIpam || !cableable(rowPort)) return null;
        const link = linkOn(rowPort);
        return link ? (
            <IconButton
                label={`Scollega C-${link.id}`}
                onClick={(event) =>
                    unlink(link, rowPort, event.currentTarget)
                }
            >
                <Unplug />
            </IconButton>
        ) : (
            <IconButton
                label="Documenta collegamento"
                onClick={(event) =>
                    documentLink(rowPort, event.currentTarget)
                }
            >
                <Cable />
            </IconButton>
        );
    }
    const context = useSiteContext(company, site);
    const interfaceValue = (id: number | null) =>
        id
            ? interfaceName(
                  device.interfaces.find((i) => i.id === id)!,
                  ports,
              )
            : 'Solo dispositivo';
    const ipUrl = (ip: LinkedIp) =>
        subnetShow(
            { company: company.id, site: site.id, subnet: ip.subnet.id },
            { query: { ip_address: ip.id } },
        );
    return (
        <>
            <Head title={`${device.name} · ${context}`} />
            <div className="flex min-w-0 flex-col gap-6 p-4 md:p-6">
                <ListPageHeader
                    title={device.name}
                    icon={Monitor}
                    extra={
                        <>
                            {device.model?.model_type?.name ? (
                                <Badge variant="secondary">
                                    {device.model.model_type.name}
                                </Badge>
                            ) : null}
                            {sources.map((source) => (
                                <SourceBadge
                                    key={source.vendor}
                                    source={source}
                                />
                            ))}
                        </>
                    }
                    description={
                        <p className="flex flex-wrap items-baseline gap-x-2 gap-y-1">
                            {device.manufacturer.name}
                            {device.model?.name ? (
                                <TextLink
                                    href={modelIndex({
                                        query: { model: device.model.id },
                                    })}
                                    className="min-w-0 break-words"
                                >
                                    {device.model.name}
                                </TextLink>
                            ) : null}
                        </p>
                    }
                    actions={
                        <>
                            <DeviceForm
                                view={view}
                                company={company.id}
                                site={site.id}
                                manufacturers={manufacturers}
                                device={device}
                                snipeIt={snipeIt}
                                isMikrotik={isMikrotik}
                                mikrotik={mikrotik}
                                initialManagementTab={initialManagementTab}
                            />
                            <DropdownMenu>
                                <DropdownMenuTrigger asChild>
                                    <NewItemButton ref={newTrigger} />
                                </DropdownMenuTrigger>
                                <DropdownMenuContent
                                    align="end"
                                    onCloseAutoFocus={(event) => {
                                        if (creating) event.preventDefault();
                                    }}
                                >
                                    <DropdownMenuGroup>
                                        <DropdownMenuItem
                                            onSelect={() => create('interface')}
                                        >
                                            <EthernetPort />
                                            Interfaccia
                                        </DropdownMenuItem>
                                        <DropdownMenuItem
                                            onSelect={() => create('ip')}
                                        >
                                            <Link2 />
                                            Collega IP
                                        </DropdownMenuItem>
                                    </DropdownMenuGroup>
                                </DropdownMenuContent>
                            </DropdownMenu>
                        </>
                    }
                />
                {device.serial_number || device.asset_tag ? (
                    <dl className="flex min-w-0 flex-wrap gap-x-10 gap-y-3 border-t pt-4">
                        {device.serial_number ? (
                            <div className="flex min-w-0 flex-col gap-1">
                                <dt className="text-xs text-muted-foreground">
                                    Seriale
                                </dt>
                                <dd className="text-sm font-medium break-all">
                                    {device.serial_number}
                                </dd>
                            </div>
                        ) : null}
                        {device.asset_tag ? (
                            <div className="flex min-w-0 flex-col gap-1">
                                <dt className="text-xs text-muted-foreground">
                                    Asset tag
                                </dt>
                                <dd className="text-sm font-medium break-all">
                                    {device.asset_tag}
                                </dd>
                            </div>
                        ) : null}
                    </dl>
                ) : null}
                {device.unifi ? (
                    <UnifiDeviceSummary source={device.unifi} />
                ) : null}
                {device.notes ? (
                    <p className="text-sm whitespace-pre-wrap">
                        {device.notes}
                    </p>
                ) : null}
                {panel && (
                    <PanelViewer
                        editHref={
                            auth.user.is_superadmin && device.model
                                ? editModel.url({
                                      manufacturer:
                                          device.model.manufacturer_id,
                                      model: device.model.id,
                                  })
                                : undefined
                        }
                        initialPortId={initialPort?.id}
                        panel={panel}
                        assetUrls={assetUrls}
                        onPort={(port, anchor) => {
                            if (!port || !anchor) {
                                setPortOpen(false);
                                return;
                            }
                            portAnchor.current = anchor;
                            portFocus.current = document.getElementById(
                                `port-${port.id}`,
                            );
                            setPort(port);
                            setPortOpen(true);
                        }}
                    />
                )}
                {device.unifi ? (
                    <UnifiPorts
                        source={device.unifi}
                        ports={device.unifi.ports.filter(
                            (observed) =>
                                !panel ||
                                !device.interfaces.some(
                                    (item) =>
                                        item.id ===
                                            observed.device_interface_id &&
                                        ports.some(
                                            (port) =>
                                                port.id === item.connector_id &&
                                                !port.hidden,
                                        ),
                                ),
                        )}
                        interfaces={device.interfaces}
                        onInterface={editInterface}
                    />
                ) : null}
                <Tabs
                    value={tab}
                    onValueChange={setTab}
                    className="min-w-0 gap-4"
                >
                    <TabsList aria-label="Contenuto del dispositivo">
                        {(
                            [
                                [
                                    'interfaces',
                                    'Porte e interfacce',
                                    interfaceRows.length,
                                ],
                                ['ips', 'IP', ips.length],
                                [
                                    'observed',
                                    'Rilevati a valle',
                                    observed.length,
                                ],
                            ] as const
                        ).map(([value, label, count]) => (
                            <TabsTrigger key={value} value={value}>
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
                    <TabsContent value="interfaces">
                        {interfaceRows.length ? (
                            <DataTable
                                name="device-interfaces"
                                icon={EthernetPort}
                                defaultSort={{ column: 'name', direction: 'asc' }}
                                rows={interfaceRows}
                                columns={[
                                    {
                                        id: 'name',
                                        label: 'Porta / interfaccia',
                                        visible: true,
                                    },
                                    {
                                        id: 'connector',
                                        label: 'Porta fisica',
                                        visible: true,
                                    },
                                    {
                                        id: 'port_type',
                                        label: 'Tipo porta',
                                        visible: true,
                                    },
                                    {
                                        id: 'kind',
                                        label: 'Tipo interfaccia',
                                        visible: true,
                                    },
                                    {
                                        id: 'mac_address',
                                        label: 'MAC interfaccia',
                                        visible: true,
                                    },
                                    { id: 'ips', label: 'IPv4', visible: true },
                                    {
                                        id: 'link',
                                        label: 'Collegamento',
                                        visible: true,
                                    },
                                ]}
                                value={interfaceRowValue}
                                actions={portLinkAction}
                                hiddenColumns={
                                    new Set(
                                        interfaceRows.map((row) =>
                                            interfaceRowValue(row, 'kind'),
                                        ),
                                    ).size > 1
                                        ? []
                                        : ['kind']
                                }
                                onRowClick={openInterfaceRow}
                                isRowClickable={(row) => 'connector_id' in row}
                                render={(row, column) => {
                                    if (column === 'link') {
                                        const link = linkOn(portOf(row));
                                        return link ? (
                                            <TextLink
                                                href={show({
                                                    ...siteRoute,
                                                    device: link.peer.device_id,
                                                })}
                                            >
                                                {interfaceRowValue(row, column)}
                                            </TextLink>
                                        ) : (
                                            '—'
                                        );
                                    }
                                    if (column !== 'name')
                                        return (
                                            interfaceRowValue(row, column) || '—'
                                        );
                                    const item = 'connector_id' in row ? row : null;
                                    if (!item)
                                        return (
                                            <span className="font-medium">
                                                {interfaceRowValue(row, 'name')}
                                            </span>
                                        );
                                    return (
                                        <div className="flex items-center gap-2">
                                            {item?.mikrotik && (
                                                <MikrotikInterfaceBadge
                                                    iconOnly
                                                    source={item.mikrotik}
                                                    manualMac={item.mac_address}
                                                />
                                            )}
                                            <button
                                                type="button"
                                                id={`interface-${row.id}`}
                                                aria-haspopup="dialog"
                                                onClick={() =>
                                                    openInterfaceRow(row)
                                                }
                                                className="rounded-sm text-left font-medium transition-colors hover:text-muted-foreground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
                                            >
                                                {interfaceRowValue(row, 'name')}
                                            </button>
                                        </div>
                                    );
                                }}
                            />
                        ) : (
                            <EmptyState
                                className="border"
                                icon={EthernetPort}
                                title="Nessuna porta o interfaccia"
                            >
                                <NewItemButton
                                    variant="outline"
                                    onClick={(event) =>
                                        create('interface', event.currentTarget)
                                    }
                                >
                                    Nuova interfaccia
                                </NewItemButton>
                            </EmptyState>
                        )}
                    </TabsContent>
                    <TabsContent value="ips">
                        {ips.length ? (
                            <DataTable
                                name="device-ips"
                                icon={Network}
                                rows={ips}
                                columns={[
                                    { id: 'ip', label: 'IPv4', visible: true },
                                    {
                                        id: 'interface',
                                        label: 'Interfaccia',
                                        visible: true,
                                    },
                                    {
                                        id: 'hostname',
                                        label: 'Hostname',
                                        visible: true,
                                    },
                                    {
                                        id: 'mac_address',
                                        label: 'MAC IP',
                                        visible: true,
                                    },
                                    {
                                        id: 'subnet',
                                        label: 'Subnet / VLAN',
                                        visible: true,
                                    },
                                ]}
                                value={(ip, c) =>
                                    c === 'interface'
                                        ? interfaceValue(ip.device_interface_id)
                                        : c === 'subnet'
                                          ? `${ip.subnet.cidr} · ${vlanLabel(ip.subnet.vlan)}`
                                          : ip[c]
                                }
                                render={(ip, c) =>
                                    c === 'ip' ? (
                                        <TextLink
                                            href={ipUrl(ip)}
                                            className="tabular-nums"
                                        >
                                            {ip.ip}
                                        </TextLink>
                                    ) : c === 'interface' ? (
                                        interfaceValue(ip.device_interface_id)
                                    ) : c === 'subnet' ? (
                                        `${ip.subnet.cidr} · ${vlanLabel(ip.subnet.vlan)}`
                                    ) : (
                                        ip[c] || '—'
                                    )
                                }
                                onRowClick={(ip) => router.visit(ipUrl(ip))}
                                rowOpensDialog={false}
                                actions={(ip) => (
                                    <DeleteRowButton
                                        name={`IP ${ip.ip}`}
                                        onClick={(event) =>
                                            releaseIp(ip, event.currentTarget)
                                        }
                                    />
                                )}
                            />
                        ) : (
                            <EmptyState
                                className="border"
                                icon={Network}
                                title="Nessun IP collegato"
                            >
                                <Button
                                    variant="outline"
                                    onClick={(event) =>
                                        create('ip', event.currentTarget)
                                    }
                                >
                                    <Link2 data-icon="inline-start" />
                                    Collega IP
                                </Button>
                            </EmptyState>
                        )}
                    </TabsContent>
                    <TabsContent value="observed">
                        {observed.length ? (
                            <ObservedHostsTable
                                rows={observed}
                                route={siteRoute}
                                links={links}
                                actions={observedLinkAction}
                            />
                        ) : (
                            <EmptyState
                                className="border"
                                icon={Radar}
                                title="Nessun dispositivo rilevato"
                            />
                        )}
                    </TabsContent>
                </Tabs>
            </div>
            <InterfaceForm
                {...route}
                {...newDialog}
                ports={ports}
                open={creating === 'interface'}
            />
            {creating === 'ip' && (
                <AddIpForm
                    {...route}
                    {...newDialog}
                    device={device}
                    ports={ports}
                    ips={availableIps}
                    subnets={subnets}
                    statuses={statuses}
                    tags={tags}
                    open
                />
            )}
            {editingInterface && (
                <InterfaceForm
                    {...route}
                    key={editingInterface.id}
                    item={editingInterface}
                    mikrotikInterfaces={mikrotikInterfaces}
                    ports={ports}
                    linkedIps={interfaceIps}
                    open
                    description={`${device.name} · ${editingInterface.kind === 'logical' ? 'Interfaccia logica' : 'Interfaccia fisica'}`}
                    onOpenChange={(open) => {
                        if (!open) setInterfaceId(null);
                    }}
                    onCloseAutoFocus={(event) => {
                        event.preventDefault();
                        returnFocus.current?.focus();
                    }}
                    onStepClose={closeInterfaceStep}
                    step={
                        interfaceStep === 'link'
                            ? {
                                  title: `Collega IP · ${interfaceName(editingInterface, ports)}`,
                                  content: (
                                      <AddIpForm
                                          {...route}
                                          device={device}
                                          ports={ports}
                                          ips={availableIps}
                                          subnets={subnets}
                                          statuses={statuses}
                                          tags={tags}
                                          initialInterface={
                                              editingInterface.id
                                          }
                                          embedded
                                          onOpenChange={closeInterfaceStep}
                                      />
                                  ),
                              }
                            : interfaceStep
                              ? {
                                    title: `Elimina IP ${interfaceStep.ip}`,
                                    content: (
                                        <ReleaseIp
                                            {...route}
                                            ip={interfaceStep}
                                            embedded
                                            onClose={closeInterfaceStep}
                                        />
                                    ),
                                }
                              : null
                    }
                >
                    {interfaceIps.length > 0 && (
                        <>
                            <Separator />
                            <section
                                aria-label="IPv4 collegati"
                                className="flex min-w-0 flex-col gap-4"
                            >
                                <div className="flex flex-wrap items-center justify-between gap-3">
                                    <h3 className="text-sm font-medium">
                                        IPv4 collegati ({interfaceIps.length})
                                    </h3>
                                    <Button
                                        type="button"
                                        variant="outline"
                                        size="sm"
                                        onClick={(event) =>
                                            openInterfaceStep(
                                                'link',
                                                event.currentTarget,
                                            )
                                        }
                                    >
                                        <Link2 data-icon="inline-start" />
                                        Collega IP
                                    </Button>
                                </div>
                                <ul className="divide-y rounded-lg border">
                                    {interfaceIps.map((ip) => (
                                        <li
                                            key={ip.id}
                                            className="flex items-center justify-between gap-3 px-3 py-2"
                                        >
                                            <div className="min-w-0">
                                                <TextLink
                                                    href={ipUrl(ip)}
                                                    className="tabular-nums"
                                                >
                                                    {ip.ip}
                                                </TextLink>
                                                <p className="truncate text-xs text-muted-foreground">
                                                    {ip.subnet.cidr}
                                                    {ip.hostname
                                                        ? ` · ${ip.hostname}`
                                                        : ''}
                                                </p>
                                            </div>
                                            <DeleteRowButton
                                                name={`IP ${ip.ip}`}
                                                onClick={(event) =>
                                                    openInterfaceStep(
                                                        ip,
                                                        event.currentTarget,
                                                    )
                                                }
                                            />
                                        </li>
                                    ))}
                                </ul>
                            </section>
                        </>
                    )}
                </InterfaceForm>
            )}
            <Popover open={portOpen && !!port} onOpenChange={setPortOpen}>
                <PopoverAnchor virtualRef={portAnchor} />
                <PopoverContent
                    side="top"
                    sideOffset={10}
                    collisionPadding={12}
                    className="flex max-h-[min(32rem,var(--radix-popover-content-available-height))] w-96 max-w-[calc(100vw-2rem)] flex-col rounded-xl p-0"
                    aria-labelledby={portTitleId}
                    aria-describedby={undefined}
                    onOpenAutoFocus={(event) => {
                        if (!unifiPort) return;
                        event.preventDefault();
                        if (event.target instanceof HTMLElement)
                            event.target.focus({ preventScroll: true });
                    }}
                    onInteractOutside={(event) => {
                        const target = event.target;
                        // Canvas ports share a DOM target; their click handler updates or closes the popup.
                        if (
                            (target instanceof Node &&
                                portAnchor.current?.contextElement.contains(
                                    target,
                                )) ||
                            (target instanceof Element &&
                                target.closest('[data-device-port]'))
                        )
                            event.preventDefault();
                    }}
                    onCloseAutoFocus={(event) => {
                        event.preventDefault();
                        if (
                            !interfaceId &&
                            !documentingSubnet &&
                            !releasingIp &&
                            !linking &&
                            !unlinking
                        )
                            portFocus.current?.focus({ preventScroll: true });
                    }}
                >
                    <PopoverHeader className="shrink-0 flex-row items-center justify-between gap-3 rounded-t-xl bg-muted/40 px-4 py-3">
                        <div className="flex min-w-0 flex-1 flex-col gap-0.5">
                            <PopoverTitle
                                id={portTitleId}
                                className="break-words"
                            >
                                {port ? portTitle(port) : 'Porta'}
                            </PopoverTitle>
                            {port && (
                                <p className="flex flex-wrap items-center gap-1.5 text-xs text-muted-foreground">
                                    {connectorTypes[port.type].name}
                                    {port.poe && (
                                        <Badge
                                            variant="secondary"
                                            className="h-5 px-1.5"
                                        >
                                            <Zap aria-hidden="true" />
                                            PoE
                                        </Badge>
                                    )}
                                </p>
                            )}
                        </div>
                        {selected?.mikrotik && (
                            <MikrotikInterfaceBadge
                                iconOnly
                                source={selected.mikrotik}
                                manualMac={selected.mac_address}
                            />
                        )}
                        {device.unifi && unifiPort ? (
                            <UnifiPortInfo source={device.unifi} />
                        ) : null}
                        <Button
                            type="button"
                            size="icon"
                            className="shrink-0"
                            aria-label="Chiudi porta"
                            variant="ghost"
                            onClick={() => setPortOpen(false)}
                        >
                            <X />
                        </Button>
                    </PopoverHeader>
                    <Separator />
                    <div className="min-h-0 overflow-y-auto overscroll-contain p-4">
                        {device.unifi && unifiPort ? (
                            <div className="mb-4">
                                <UnifiPortDetails
                                    source={device.unifi}
                                    port={unifiPort}
                                    interfaces={device.interfaces}
                                />
                                <Separator className="mt-4" />
                            </div>
                        ) : null}
                        <div className="flex flex-col gap-4">
                            <InterfaceDetails
                                company={company.id}
                                site={site.id}
                                item={selected}
                                port={port}
                                summary={false}
                                ips={ips.filter(
                                    (ip) =>
                                        ip.device_interface_id === selected?.id,
                                )}
                                ipActions={(ip) => (
                                    <DeleteRowButton
                                        name={`IP ${ip.ip}`}
                                        onClick={(event) =>
                                            releaseIp(ip, event.currentTarget)
                                        }
                                    />
                                )}
                            />
                            {port && portLink && (
                                <PortLink
                                    route={siteRoute}
                                    link={portLink}
                                    canEdit={auth.canEditIpam}
                                    onUnlink={(link) =>
                                        unlink(link, port, portFocus.current!)
                                    }
                                />
                            )}
                            {port && portObserved.length > 0 && (
                                <ObservedHostsList
                                    key={port.id}
                                    rows={portObserved}
                                    route={siteRoute}
                                    actions={
                                        portLink
                                            ? undefined
                                            : observedLinkAction
                                    }
                                />
                            )}
                        </div>
                    </div>
                    {port && (selected || canLinkPort) && (
                        <div className="flex shrink-0 flex-wrap items-center gap-2 border-t px-4 py-3">
                            {selected && (
                                <Button
                                    type="button"
                                    variant="outline"
                                    size="sm"
                                    onClick={() => {
                                        setPortOpen(false);
                                        editInterface(
                                            selected.id,
                                            portFocus.current,
                                        );
                                    }}
                                >
                                    <Pencil data-icon="inline-start" />
                                    Modifica
                                </Button>
                            )}
                            {selected && (
                                <NewIpMenu
                                    subnets={subnets}
                                    onSelect={(subnet) => {
                                        setDocumentingInterfaceId(selected.id);
                                        setDocumentingSubnet(subnet);
                                        setPortOpen(false);
                                    }}
                                />
                            )}
                            {canLinkPort && (
                                <Button
                                    type="button"
                                    variant="outline"
                                    size="sm"
                                    onClick={(event) =>
                                        documentLink(port, event.currentTarget)
                                    }
                                >
                                    <Cable data-icon="inline-start" />
                                    Collega
                                </Button>
                            )}
                        </div>
                    )}
                    <PopoverArrow />
                </PopoverContent>
            </Popover>
            {linking && (
                <PortLinkDialog
                    key={linking.port.id}
                    route={siteRoute}
                    device={device}
                    port={linking.port}
                    destination={linking.destination}
                    source={linking.source}
                    cabling={cablingLoading ? undefined : cabling}
                    revision={cablingRevision}
                    suggestedIds={[
                        ...new Set(
                            observed
                                .filter(
                                    (row) =>
                                        row.connector_id === linking.port.id &&
                                        row.device_id &&
                                        row.device_id !== device.id,
                                )
                                .map((row) => row.device_id!),
                        ),
                    ]}
                    onClose={() => setLinking(null)}
                    onSaved={() => {
                        // Back in the popup the technician sees the documented cable.
                        if (linking.fromPopup) setPortOpen(true);
                        setLinking(null);
                    }}
                    onCloseAutoFocus={(event) => {
                        event.preventDefault();
                        linkFocus.current?.focus({ preventScroll: true });
                    }}
                />
            )}
            {unlinking && (
                <UnlinkDialog
                    route={siteRoute}
                    link={unlinking.link}
                    local={`${device.name} · ${portTitle(unlinking.port)}`}
                    revision={cablingRevision}
                    onClose={() => setUnlinking(null)}
                    onCloseAutoFocus={(event) => {
                        event.preventDefault();
                        linkFocus.current?.focus({ preventScroll: true });
                    }}
                />
            )}
            {releasingIp && (
                <ReleaseIp
                    {...route}
                    ip={releasingIp}
                    onClose={() => setReleasingIp(null)}
                    onCloseAutoFocus={(event) => {
                        event.preventDefault();
                        (releaseFocus.current?.isConnected
                            ? releaseFocus.current
                            : portFocus.current
                        )?.focus();
                    }}
                />
            )}
            {documentingSubnet && (
                <IpAddressForm
                    key={documentingSubnet.id}
                    companyId={company.id}
                    siteId={site.id}
                    subnetId={documentingSubnet.id}
                    devices={[device]}
                    excludedRanges={documentingSubnet.excludedRanges}
                    statuses={statuses}
                    tags={tags}
                    assignment={{
                        deviceId: device.id,
                        interfaceId: documentingInterfaceId,
                        label: `${device.name} · ${documentingSubnet.cidr}`,
                    }}
                    open
                    onOpenChange={(open) => {
                        if (!open) setDocumentingSubnet(null);
                    }}
                    onCloseAutoFocus={(event) => {
                        event.preventDefault();
                        portFocus.current?.focus();
                    }}
                />
            )}
        </>
    );
}
DeviceShow.layout = ({ company, site, device, view }: Props) => ({
    breadcrumbs: [
        {
            title: 'Dispositivi',
            href: index(
                { company: company.id, site: site.id },
                { query: { view } },
            ),
        },
        {
            title: device.name,
            href: show(
                {
                    company: company.id,
                    site: site.id,
                    device: device.id,
                },
                { query: { view } },
            ),
        },
    ],
});
