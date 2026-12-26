import { router } from '@inertiajs/react';
import { Factory } from 'lucide-react';
import type { ReactNode } from 'react';
import { CatalogForm } from '@/components/devices/catalog-form';
import { CatalogBulkDelete } from '@/components/devices/catalog-bulk-delete';
import { DataTable } from '@/components/data-table';
import TextLink from '@/components/text-link';
import { update, destroy, bulkDestroy } from '@/routes/manufacturers';
import { index } from '@/routes/device-models';
import type { Manufacturer } from '@/types/device';

export function ManufacturerTable({
    manufacturers,
    emptyAction,
}: {
    manufacturers: Manufacturer[];
    emptyAction: ReactNode;
}) {
    return (
        <DataTable
            name="manufacturers"
            variant="list"
            searchLabel="Cerca produttori"
            rows={manufacturers}
            columns={[
                { id: 'name', label: 'Produttore', visible: true },
                { id: 'models_count', label: 'Modelli', visible: true },
                {
                    id: 'devices_count',
                    label: 'Dispositivi',
                    visible: true,
                },
            ]}
            value={(m, c) => m[c] ?? 0}
            render={(m, c) =>
                c === 'name' ? (
                    <TextLink href={index({ query: { manufacturer: m.id } })}>
                        {m.name}
                    </TextLink>
                ) : (
                    m[c]
                )
            }
            icon={Factory}
            empty="Nessun produttore"
            emptyAction={emptyAction}
            bulkActions={(items, clearSelection) => (
                <CatalogBulkDelete
                    items={items}
                    action={bulkDestroy.form()}
                    onSuccess={clearSelection}
                />
            )}
            onRowClick={(m) =>
                router.visit(index({ query: { manufacturer: m.id } }))
            }
            rowOpensDialog={false}
            actions={(m) => (
                <CatalogForm
                    title="Modifica produttore"
                    item={m}
                    action={update.form(m.id)}
                    deletion={destroy.form(m.id)}
                />
            )}
        />
    );
}
