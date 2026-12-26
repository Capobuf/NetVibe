import { ChevronDown, RefreshCw } from 'lucide-react';
import { useEffect, useId, useState } from 'react';
import { DeletionConfirmation } from '@/components/companies/deletion-confirmation';
import InputError from '@/components/input-error';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import {
    Collapsible,
    CollapsibleContent,
    CollapsibleTrigger,
} from '@/components/ui/collapsible';
import { Field, FieldGroup, FieldLabel } from '@/components/ui/field';
import {
    Select,
    SelectContent,
    SelectGroup,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from '@/components/ui/select';
import { Spinner } from '@/components/ui/spinner';
import { errorMessage } from '@/lib/http';
import { counted } from '@/lib/utils';
import type { Company, Site } from '@/types/company';
import {
    vlanLabel,
    type IpStatus,
    type Subnet,
    type SubnetSummaryEntry,
    type Tag,
    type Vlan,
} from '@/types/network';
import type { RouteFormDefinition } from '@/wayfinder';

type ImpactIp = {
    id: number;
    subnet_id: number;
    ip: string;
    hostname: string | null;
    description: string | null;
    context?: {
        company_id: number;
        company_name: string;
        site_name: string | null;
        cidr: string;
    };
};
type DeviceImpact = {
    device: { id: number; name: string; serial_number: string | null };
    cables: { id: number; purpose: string | null }[];
    rack_item: { rack: { name: string } } | null;
    interfaces: { id: number; name: string | null }[];
    ips: ImpactIp[];
};
type Impact = { impact_token: string } & (
    | {
          model: { id: number; name: string };
          devices: (DeviceImpact & { company: Company; site: Site })[];
      }
    | ({
          ips: ImpactIp[];
          tag_links: { ip_address_id: number; tag_id: number }[];
      } & (
          | {
                status: IpStatus;
                statuses: IpStatus[];
            }
          | DeviceImpact
          | {
                devices: { id: number; name: string; site_id: number }[];
                cables: { id: number; purpose: string | null }[];
                racks: { id: number; name: string }[];
                rack_items: { id: number }[];
                interfaces: {
                    id: number;
                    device_id: number;
                    name: string | null;
                }[];
                device_links: { id: number; device_id: number }[];
                scope: {
                    company: number;
                    site: number | null;
                    subnet: number | null;
                    vlan: number | null;
                };
                company: Company;
                sites: Site[];
                vlans: (Vlan & { site_id: number })[];
                subnets: (Subnet & { site_id: number })[];
                ranges: {
                    id: number;
                    subnet_id: number;
                    start_ip: string;
                    end_ip: string;
                }[];
                summaries: (SubnetSummaryEntry & { subnet_id: number })[];
                tags: Tag[];
            }
      ))
);

export function GuidedDeletion({
    previewUrl,
    action,
    kind,
    onCancel,
    onSuccess,
}: {
    previewUrl: string;
    action: RouteFormDefinition<'post'>;
    kind:
        | 'company'
        | 'site'
        | 'subnet'
        | 'vlan'
        | 'status'
        | 'device'
        | 'model';
    onCancel: () => void;
    onSuccess: () => void;
}) {
    const id = useId();
    const [impact, setImpact] = useState<Impact | null>(null);
    const [error, setError] = useState('');
    const [revision, setRevision] = useState(0);
    const [stale, setStale] = useState(false);
    const [mode, setMode] = useState(
        kind === 'vlan' ? 'keep_subnets' : 'clear',
    );
    const [replacement, setReplacement] = useState('');

    useEffect(() => {
        const controller = new AbortController();
        fetch(previewUrl, {
            headers: { Accept: 'application/json' },
            cache: 'no-store',
            signal: controller.signal,
        })
            .then(async (response) => {
                if (!response.ok)
                    throw new Error(
                        'Impossibile caricare l’anteprima. Riprova o riapri la pagina.',
                    );
                const data: Impact = await response.json();
                if (!controller.signal.aborted) setImpact(data);
            })
            .catch((failure: unknown) => {
                if (!controller.signal.aborted)
                    setError(
                        errorMessage(
                            failure,
                            'Impossibile caricare l’anteprima. Controlla la connessione e riprova.',
                        ),
                    );
            });
        return () => controller.abort();
    }, [previewUrl, revision]);

    useEffect(() => {
        if (impact) document.getElementById(`${id}-impact`)?.focus();
    }, [impact, id]);

    function refresh() {
        setImpact(null);
        setError('');
        setStale(false);
        setReplacement('');
        setRevision((value) => value + 1);
    }

    if (!impact)
        return (
            <div className="flex flex-col gap-4" aria-live="polite">
                {error ? (
                    <InputError message={error} />
                ) : (
                    <p className="flex items-center gap-2 text-sm">
                        <Spinner /> Caricamento dell’impatto…
                    </p>
                )}
                <div className="flex justify-end gap-2">
                    <Button variant="outline" onClick={onCancel}>
                        Annulla
                    </Button>
                    {error ? <Button onClick={refresh}>Riprova</Button> : null}
                </div>
            </div>
        );

    if ('device' in impact || 'model' in impact) {
        const devices: (DeviceImpact & { company?: Company; site?: Site })[] =
            'model' in impact ? impact.devices : [impact];
        return (
            <DeletionConfirmation
                key={revision}
                action={action}
                onCancel={onCancel}
                onSuccess={onSuccess}
                onError={() => setStale(true)}
                disabled={stale}
                submitLabel={
                    'model' in impact
                        ? impact.devices.length
                            ? 'Elimina modello e dispositivi'
                            : 'Elimina modello'
                        : impact.ips.length
                          ? 'Elimina dispositivo e IP'
                          : 'Elimina dispositivo'
                }
                fields={(processing) => (
                    <>
                        <input
                            type="hidden"
                            name="impact_token"
                            value={impact.impact_token}
                        />
                        {stale && (
                            <InputError message="Aggiorna l’anteprima prima di riprovare." />
                        )}
                        <Button
                            type="button"
                            variant="outline"
                            className="self-start"
                            onClick={refresh}
                            disabled={processing}
                        >
                            <RefreshCw />
                            Aggiorna impatto
                        </Button>
                    </>
                )}
                details={
                    <div
                        id={`${id}-impact`}
                        tabIndex={-1}
                        className="flex max-h-64 flex-col gap-4 overflow-y-auto text-sm"
                    >
                        {'model' in impact && (
                            <p className="font-medium">
                                {counted(
                                    devices.length,
                                    'dispositivo',
                                    'dispositivi',
                                )}{' '}
                                da eliminare
                            </p>
                        )}
                        {devices.map((entry) => (
                            <div
                                key={entry.device.id}
                                className="flex flex-col gap-2"
                            >
                                {entry.company && (
                                    <div>
                                        <p className="font-medium">
                                            {entry.device.name}
                                            {entry.device.serial_number
                                                ? ` · ${entry.device.serial_number}`
                                                : ''}
                                        </p>
                                        <p className="text-muted-foreground">
                                            {entry.company.name}
                                            {entry.site?.name
                                                ? ` · ${entry.site.name}`
                                                : ''}
                                        </p>
                                    </div>
                                )}
                                {entry.rack_item && (
                                    <p>
                                        Verrà rimossa anche la posizione nel
                                        rack «{entry.rack_item.rack.name}».
                                    </p>
                                )}
                                <p>
                                    {counted(
                                        entry.interfaces.length,
                                        'interfaccia',
                                        'interfacce',
                                    )}{' '}
                                    da eliminare · {entry.ips.length} record IP
                                    da eliminare ·{' '}
                                    {counted(
                                        entry.cables.length,
                                        'cavo',
                                        'cavi',
                                    )}{' '}
                                    da scollegare
                                </p>
                                {entry.cables.length > 0 && (
                                    <p>
                                        Cavi:{' '}
                                        {entry.cables
                                            .map(
                                                (cable) =>
                                                    `C-${cable.id}${cable.purpose ? ` · ${cable.purpose}` : ''}`,
                                            )
                                            .join(', ')}
                                    </p>
                                )}
                                <ul className="max-h-52 overflow-y-auto">
                                    {entry.ips.map((ip) => (
                                        <li key={ip.id}>
                                            {ip.ip}
                                            {ip.hostname
                                                ? ` · ${ip.hostname}`
                                                : ''}
                                        </li>
                                    ))}
                                </ul>
                            </div>
                        ))}
                    </div>
                }
            >
                <p>
                    {'model' in impact
                        ? `Il modello «${impact.model.name}», il suo pannello, le immagini e tutti i dispositivi elencati con le loro interfacce saranno eliminati`
                        : `«${impact.device.name}» e le sue interfacce saranno eliminati`}{' '}
                    insieme ai cavi e ai record IP elencati, con hostname,
                    descrizione, MAC, stato e associazioni ai tag. Gli indirizzi
                    resteranno esclusi dai suggerimenti se presenti in un
                    intervallo escluso o nelle ultime osservazioni valide.
                </p>
            </DeletionConfirmation>
        );
    }

    const statuses = 'status' in impact ? impact.statuses : [];
    const lastSite =
        'scope' in impact && kind === 'site' && impact.sites.length === 1;
    const preserveNetworks = kind === 'vlan' && mode === 'keep_subnets';
    const label =
        kind === 'vlan'
            ? preserveNetworks
                ? 'Elimina solo VLAN'
                : 'Elimina VLAN e subnet'
            : kind === 'status'
              ? mode === 'delete_ips'
                  ? 'Elimina stato e IP'
                  : 'Elimina stato'
              : kind === 'company'
                ? 'Elimina azienda'
                : kind === 'site'
                  ? 'Elimina sede'
                  : 'Elimina subnet';
    const selectedStatus = statuses.find(
        (status) => String(status.id) === replacement,
    );

    return (
        <DeletionConfirmation
            key={revision}
            confirmationKey={`${mode}-${replacement}`}
            action={action}
            onCancel={onCancel}
            onSuccess={onSuccess}
            onError={() => setStale(true)}
            submitLabel={label}
            disabled={
                stale ||
                lastSite ||
                (kind === 'status' && mode === 'reassign' && !selectedStatus)
            }
            fields={(processing) => (
                <>
                    <input
                        type="hidden"
                        name="impact_token"
                        value={impact.impact_token}
                    />
                    <input type="hidden" name="mode" value={mode} />
                    <input
                        type="hidden"
                        name="replacement_status_id"
                        value={replacement}
                    />
                    {stale ? (
                        <InputError message="Aggiorna l’anteprima prima di riprovare." />
                    ) : null}
                    <FieldGroup>
                        {kind === 'vlan' || kind === 'status' ? (
                            <Field>
                                <FieldLabel htmlFor={`${id}-mode`}>
                                    Operazione
                                </FieldLabel>
                                <Select
                                    value={mode}
                                    onValueChange={setMode}
                                    disabled={processing}
                                >
                                    <SelectTrigger
                                        id={`${id}-mode`}
                                        className="w-full"
                                    >
                                        <SelectValue />
                                    </SelectTrigger>
                                    <SelectContent>
                                        <SelectGroup>
                                            {kind === 'vlan' ? (
                                                <>
                                                    <SelectItem value="keep_subnets">
                                                        Elimina solo VLAN
                                                    </SelectItem>
                                                    <SelectItem value="delete_subnets">
                                                        Elimina VLAN e subnet
                                                    </SelectItem>
                                                </>
                                            ) : (
                                                <>
                                                    <SelectItem value="clear">
                                                        Conserva gli IP senza
                                                        stato
                                                    </SelectItem>
                                                    <SelectItem
                                                        value="reassign"
                                                        disabled={
                                                            statuses.length ===
                                                            0
                                                        }
                                                    >
                                                        Riassegna gli IP a un
                                                        altro stato
                                                    </SelectItem>
                                                    <SelectItem value="delete_ips">
                                                        Elimina anche i record
                                                        IP
                                                    </SelectItem>
                                                </>
                                            )}
                                        </SelectGroup>
                                    </SelectContent>
                                </Select>
                            </Field>
                        ) : null}
                        {kind === 'status' && mode === 'reassign' ? (
                            <Field>
                                <FieldLabel htmlFor={`${id}-replacement`}>
                                    Nuovo stato
                                </FieldLabel>
                                <Select
                                    value={replacement}
                                    onValueChange={setReplacement}
                                    disabled={processing}
                                >
                                    <SelectTrigger
                                        id={`${id}-replacement`}
                                        className="w-full"
                                    >
                                        <SelectValue placeholder="Scegli uno stato" />
                                    </SelectTrigger>
                                    <SelectContent>
                                        <SelectGroup>
                                            {statuses.map((status) => (
                                                <SelectItem
                                                    key={status.id}
                                                    value={String(status.id)}
                                                >
                                                    {status.name}
                                                </SelectItem>
                                            ))}
                                        </SelectGroup>
                                    </SelectContent>
                                </Select>
                            </Field>
                        ) : null}
                    </FieldGroup>
                    <div className="flex items-center justify-between gap-2">
                        <h3
                            id={`${id}-impact`}
                            tabIndex={-1}
                            className="text-sm font-medium"
                        >
                            Impatto dell’operazione
                        </h3>
                        <Button
                            type="button"
                            variant="outline"
                            size="sm"
                            onClick={refresh}
                            disabled={processing}
                        >
                            <RefreshCw data-icon="inline-start" /> Aggiorna
                        </Button>
                    </div>
                </>
            )}
            details={<ImpactDetails impact={impact} kind={kind} />}
        >
            {'status' in impact ? (
                <p>
                    Lo stato <strong>{impact.status.name}</strong> verrà
                    eliminato.{' '}
                    {mode === 'delete_ips'
                        ? `Eliminazione definitiva anche di ${impact.ips.length} record IP e ${counted(impact.tag_links.length, 'associazione', 'associazioni')} ai tag in tutte le aziende elencate.`
                        : mode === 'reassign'
                          ? `${counted(impact.ips.length, 'IP sarà conservato e riassegnato', 'IP saranno conservati e riassegnati')} a ${selectedStatus?.name ?? 'uno stato da scegliere'}, mantenendo gli altri dati e i tag.`
                          : `${counted(impact.ips.length, 'IP sarà conservato', 'IP saranno conservati')} senza stato, mantenendo gli altri dati e i tag.`}
                </p>
            ) : lastSite ? (
                <p>
                    Questa è l’unica sede dell’azienda. Per rimuovere tutto,
                    elimina l’azienda dal suo modale di modifica.
                </p>
            ) : (
                <>
                    <p>
                        {preserveNetworks && !impact.subnets.length
                            ? 'Verrà eliminata la VLAN, che non ha subnet.'
                            : preserveNetworks
                              ? `Verrà eliminata solo la VLAN. ${counted(impact.subnets.length, 'subnet diventerà', 'subnet diventeranno')} «Senza VLAN»; tutti gli IP, gli intervalli esclusi, i riepiloghi e i tag saranno conservati.`
                              : 'Saranno eliminati definitivamente il contenitore selezionato e tutti i dati elencati, comprese le associazioni ai tag.'}
                    </p>
                    {kind === 'site' && impact.sites.length === 2 ? (
                        <p>
                            L’altra sede sarà conservata e lavorerai
                            direttamente nel contesto azienda.
                        </p>
                    ) : null}
                    {!preserveNetworks && kind !== 'company' ? (
                        <p>Il catalogo aziendale dei tag sarà conservato.</p>
                    ) : null}
                </>
            )}
        </DeletionConfirmation>
    );
}

function ImpactDetails({ impact, kind }: { impact: Impact; kind: string }) {
    if ('device' in impact || 'model' in impact) return null;
    if ('status' in impact) {
        const companies = new Map<number, { name: string; ips: ImpactIp[] }>();
        for (const ip of impact.ips) {
            if (!ip.context) continue;
            const company = companies.get(ip.context.company_id) ?? {
                name: ip.context.company_name,
                ips: [],
            };
            company.ips.push(ip);
            companies.set(ip.context.company_id, company);
        }
        return (
            <div className="flex flex-col gap-3 text-sm">
                <div className="flex flex-wrap gap-2">
                    <Badge variant="secondary">{impact.ips.length} IP</Badge>
                    <Badge variant="secondary">
                        {counted(companies.size, 'azienda', 'aziende')}
                    </Badge>
                </div>
                {[...companies].map(([companyId, company]) => (
                    <div key={companyId} className="rounded-lg border p-3">
                        <h4 className="mb-2 font-medium">
                            {company.name} · {company.ips.length} IP
                        </h4>
                        <ul className="flex max-h-52 flex-col gap-2 overflow-y-auto">
                            {company.ips.map((ip) => (
                                <li key={ip.id} className="break-words">
                                    <span className="tabular-nums">{ip.ip}</span>
                                    {ip.hostname ? ` · ${ip.hostname}` : ''}
                                    <span className="block text-xs text-muted-foreground">
                                        {[
                                            ip.context?.site_name,
                                            ip.context?.cidr,
                                            ip.description,
                                        ]
                                            .filter(Boolean)
                                            .join(' · ')}
                                    </span>
                                </li>
                            ))}
                        </ul>
                    </div>
                ))}
            </div>
        );
    }
    const siteName = (siteId: number) =>
        impact.sites.length > 1
            ? impact.sites.find((site) => site.id === siteId)?.name
            : null;
    const selectedSite = impact.sites.find(
        (site) => site.id === impact.scope.site,
    );
    return (
        <div className="flex flex-col gap-3 text-sm">
            <p className="font-medium">
                {impact.company.name}
                {selectedSite && impact.sites.length > 1
                    ? ` · ${selectedSite.name}`
                    : ''}
            </p>
            {kind === 'company' && impact.sites.length > 1 ? (
                <p>Sedi: {impact.sites.map((site) => site.name).join(', ')}</p>
            ) : null}
            <div className="flex flex-wrap gap-2">
                {kind !== 'subnet' ? (
                    <Badge variant="secondary">
                        {impact.vlans.length} VLAN
                    </Badge>
                ) : null}
                <Badge variant="secondary">
                    {impact.subnets.length} subnet
                </Badge>
                <Badge variant="secondary">
                    {counted(
                        impact.ips.length,
                        'IP documentato',
                        'IP documentati',
                    )}
                </Badge>
                <Badge variant="secondary">
                    {counted(
                        impact.ranges.length,
                        'intervallo escluso',
                        'intervalli esclusi',
                    )}
                </Badge>
                <Badge variant="secondary">
                    {counted(
                        impact.summaries.length,
                        'voce di riepilogo',
                        'voci di riepilogo',
                    )}
                </Badge>
                <Badge variant="secondary">
                    {counted(
                        impact.tag_links.length,
                        'associazione ai tag',
                        'associazioni ai tag',
                    )}
                </Badge>
                {kind === 'company' ? (
                    <Badge variant="secondary">
                        {counted(
                            impact.tags.length,
                            'tag aziendale',
                            'tag aziendali',
                        )}
                    </Badge>
                ) : null}
            </div>
            {(kind === 'company' || kind === 'site') && (
                <div className="flex flex-col gap-2">
                    <p>
                        {impact.racks.length} rack ·{' '}
                        {counted(
                            impact.rack_items.length,
                            'elemento',
                            'elementi',
                        )}{' '}
                        nei rack
                    </p>
                    {impact.racks.length > 0 && (
                        <p>
                            Rack:{' '}
                            {impact.racks.map((rack) => rack.name).join(', ')}
                        </p>
                    )}
                    <p>
                        {[
                            counted(
                                impact.devices.length,
                                'dispositivo',
                                'dispositivi',
                            ),
                            counted(
                                impact.interfaces.length,
                                'interfaccia',
                                'interfacce',
                            ),
                            counted(
                                impact.device_links.length,
                                'collegamento IP',
                                'collegamenti IP',
                            ),
                            counted(impact.cables.length, 'cavo', 'cavi'),
                        ].join(' · ')}
                    </p>
                    <ul className="max-h-40 overflow-y-auto">
                        {impact.devices.map((device) => (
                            <li key={device.id}>
                                {device.name} ·{' '}
                                {counted(
                                    impact.interfaces.filter(
                                        (i) => i.device_id === device.id,
                                    ).length,
                                    'interfaccia',
                                    'interfacce',
                                )}
                            </li>
                        ))}
                    </ul>
                </div>
            )}
            {impact.vlans.length ? (
                <ul className="flex flex-wrap gap-2">
                    {impact.vlans.map((vlan) => (
                        <li key={vlan.id}>
                            <Badge variant="outline">
                                {siteName(vlan.site_id)
                                    ? `${siteName(vlan.site_id)} · `
                                    : ''}
                                {vlanLabel(vlan)}
                            </Badge>
                        </li>
                    ))}
                </ul>
            ) : null}
            {impact.subnets.map((subnet) => {
                const ips = impact.ips.filter(
                    (ip) => ip.subnet_id === subnet.id,
                );
                const ranges = impact.ranges.filter(
                    (range) => range.subnet_id === subnet.id,
                );
                const summaries = impact.summaries.filter(
                    (entry) => entry.subnet_id === subnet.id,
                );
                return (
                    <Collapsible
                        key={subnet.id}
                        className="rounded-lg border p-3"
                    >
                        <CollapsibleTrigger asChild>
                            <Button
                                type="button"
                                variant="ghost"
                                className="h-auto w-full justify-between text-left whitespace-normal"
                            >
                                <span>
                                    <span className="tabular-nums">
                                        {subnet.cidr}
                                    </span>
                                    {subnet.name ? ` · ${subnet.name}` : ''}
                                    <span className="block text-xs text-muted-foreground">
                                        {siteName(subnet.site_id)
                                            ? `${siteName(subnet.site_id)} · `
                                            : ''}
                                        {[
                                            `${ips.length} IP`,
                                            counted(
                                                ranges.length,
                                                'intervallo escluso',
                                                'intervalli esclusi',
                                            ),
                                            counted(
                                                summaries.length,
                                                'voce di riepilogo',
                                                'voci di riepilogo',
                                            ),
                                        ].join(' · ')}
                                    </span>
                                </span>
                                <ChevronDown data-icon="inline-end" />
                            </Button>
                        </CollapsibleTrigger>
                        <CollapsibleContent className="pt-3">
                            <ul className="flex max-h-64 flex-col gap-2 overflow-y-auto break-words">
                                {ips.map((ip) => (
                                    <li key={`ip-${ip.id}`}>
                                        <span className="tabular-nums">
                                            {ip.ip}
                                        </span>
                                        {[ip.hostname, ip.description]
                                            .filter(Boolean)
                                            .map((value, index) => (
                                                <span key={index}>
                                                    {' '}
                                                    · {value}
                                                </span>
                                            ))}
                                    </li>
                                ))}
                                {ranges.map((range) => (
                                    <li key={`range-${range.id}`}>
                                        Intervallo escluso:{' '}
                                        <span className="tabular-nums">
                                            {range.start_ip} – {range.end_ip}
                                        </span>
                                    </li>
                                ))}
                                {summaries.map((entry) => (
                                    <li key={`summary-${entry.id}`}>
                                        {entry.name}: {entry.values.join(', ')}
                                    </li>
                                ))}
                                {!ips.length &&
                                !ranges.length &&
                                !summaries.length ? (
                                    <li className="text-muted-foreground">
                                        Nessun IP, intervallo escluso o voce di
                                        riepilogo
                                    </li>
                                ) : null}
                            </ul>
                        </CollapsibleContent>
                    </Collapsible>
                );
            })}
            {kind === 'company' && impact.tags.length ? (
                <p>Tag: {impact.tags.map((tag) => tag.name).join(', ')}</p>
            ) : null}
        </div>
    );
}
