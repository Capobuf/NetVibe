import { Cable as CableIcon, Printer } from 'lucide-react';
import { DataTable } from '@/components/data-table';
import { IconButton } from '@/components/icon-button';
import { NewItemButton } from '@/components/new-item-button';
import { Badge } from '@/components/ui/badge';
import { cableCode, cableTypes, endLabel, type Cable } from '@/lib/rack-cabling';
import type { RackDevice } from '@/types/rack';

export function RackCableTable({
    cables,
    devices,
    selectedCableId,
    processing,
    createDisabled,
    onCreate,
    onRowClick,
    onPrint,
}: {
    cables: Cable[];
    devices: RackDevice[];
    selectedCableId: number | null;
    processing: boolean;
    createDisabled: boolean;
    onCreate: () => void;
    onRowClick: (cable: Cable) => void;
    onPrint: (cable: Cable) => void;
}) {
    return (
        <section className="flex flex-col gap-4" aria-label="Cablaggi del rack">
            <div className="flex items-center justify-between gap-3">
                <h2 className="text-base font-medium">Cablaggi</h2>
                {cables.length ? (
                    <NewItemButton
                        variant="outline"
                        disabled={createDisabled}
                        onClick={onCreate}
                    />
                ) : null}
            </div>
            <DataTable
                name="rack-cables"
                rows={cables}
                rowOpensDialog={false}
                columns={[
                    { id: 'code', label: 'Codice', visible: true },
                    { id: 'name', label: 'Nome', visible: true },
                    { id: 'a', label: 'Partenza', visible: true },
                    { id: 'b', label: 'Destinazione', visible: true },
                    { id: 'type', label: 'Tipo', visible: true },
                    { id: 'purpose', label: 'Scopo', visible: true },
                    { id: 'color', label: 'Colore', visible: true },
                ]}
                value={(cable, column) =>
                    column === 'code'
                        ? cableCode(cable)
                        : column === 'a' || column === 'b'
                          ? endLabel(cable[column], devices, '@')
                          : column === 'type'
                            ? cableTypes[cable.type]
                            : cable[column]
                }
                render={(cable, column) =>
                    column === 'color' ? (
                        <span
                            role="img"
                            aria-label={`Colore del cavo ${cable.color}`}
                            className="block h-1 w-16 rounded-sm ring-1 ring-foreground/20 ring-inset"
                            style={{ background: cable.color }}
                        />
                    ) : column === 'code' ? (
                        <Badge
                            variant={
                                selectedCableId === cable.id
                                    ? 'default'
                                    : 'outline'
                            }
                        >
                            {cableCode(cable)}
                        </Badge>
                    ) : column === 'a' || column === 'b' ? (
                        endLabel(cable[column], devices, '@')
                    ) : column === 'type' ? (
                        cableTypes[cable.type]
                    ) : (
                        cable[column] || '—'
                    )
                }
                onRowClick={onRowClick}
                actions={(cable) => (
                    <IconButton
                        label="Prepara etichette"
                        disabled={processing || cable.id < 1}
                        onClick={() => onPrint(cable)}
                    >
                        <Printer />
                    </IconButton>
                )}
                icon={CableIcon}
                empty="Nessun cavo documentato"
                emptyAction={
                    <NewItemButton
                        variant="outline"
                        disabled={createDisabled}
                        onClick={onCreate}
                    >
                        Nuovo cavo
                    </NewItemButton>
                }
            />
        </section>
    );
}
