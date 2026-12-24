import { usePage } from '@inertiajs/react';
import { useState } from 'react';
import { toast } from 'sonner';
import type { TableColumn } from '@/components/table-columns';
import {
    restoreTablePreferences,
    type TablePreferences,
} from '@/lib/table-preferences';

export function useTablePreferences<Id extends string>(
    table: string,
    defaultColumns: TableColumn<Id>[],
    defaultSeparators = false,
    // Columns the current data makes pointless: out of the table and its selector, keeping their saved choice and place.
    hiddenColumns: Id[] = [],
) {
    const { auth } = usePage().props;
    const key = `netvibe:tables:v1:${auth.user.id}:${table}`;
    const [preferences, setPreferences] = useState<TablePreferences<Id>>(() => {
        const defaults = {
            columns: defaultColumns,
            separators: defaultSeparators,
        };
        try {
            return restoreTablePreferences(defaults, localStorage.getItem(key));
        } catch {
            return defaults;
        }
    });

    function update(changes: Partial<TablePreferences<Id>>) {
        const next = { ...preferences, ...changes };
        setPreferences(next);
        try {
            localStorage.setItem(
                key,
                JSON.stringify({
                    columns: next.columns.map(({ id, visible }) => ({
                        id,
                        visible,
                    })),
                    separators: next.separators,
                }),
            );
        } catch {
            toast.error(
                'Impossibile salvare le preferenze. Consenti il salvataggio dei dati del sito nel browser.',
            );
        }
    }

    return {
        ...preferences,
        columns: preferences.columns.filter(
            (column) => !hiddenColumns.includes(column.id),
        ),
        setColumns: (columns: TableColumn<Id>[]) => {
            let index = 0;
            update({
                columns: preferences.columns.map((column) =>
                    hiddenColumns.includes(column.id)
                        ? column
                        : columns[index++],
                ),
            });
        },
        setSeparators: (separators: boolean) => update({ separators }),
    };
}
