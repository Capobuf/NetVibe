import type { ReactNode } from 'react';
import { ArrowDown, ArrowUp, ArrowUpDown } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { TableHead } from '@/components/ui/table';
import { nextTableSort, type TableSort } from '@/lib/table-sort';

/** Last header cell, with the column selector: it stays at the right edge when a wide table scrolls. */
export function TableActionsHead({ children }: { children: ReactNode }) {
    return (
        // The header background is translucent: mixed here with the page, so scrolled labels do not show through.
        <TableHead className="sticky right-0 w-16 bg-[color-mix(in_oklab,var(--muted)_50%,var(--background))]">
            <div className="flex items-center justify-end gap-1">
                {children}
            </div>
        </TableHead>
    );
}

export function TableSortHead<Id extends string>({
    column,
    sort,
    onSort,
}: {
    column: { id: Id; label: string; sortable?: boolean };
    sort: TableSort<Id>;
    onSort: (sort: TableSort<Id>) => void;
}) {
    const direction = sort?.column === column.id ? sort.direction : null;
    if (column.sortable === false)
        return <TableHead scope="col">{column.label}</TableHead>;
    return (
        <TableHead
            scope="col"
            aria-sort={
                direction === 'asc'
                    ? 'ascending'
                    : direction === 'desc'
                      ? 'descending'
                      : 'none'
            }
        >
            <Button
                type="button"
                variant="ghost"
                size="sm"
                className="-ml-2"
                onClick={() => onSort(nextTableSort(sort, column.id))}
                aria-label={`${column.label}: ${direction === 'asc' ? 'ordina decrescente' : direction === 'desc' ? 'ripristina ordine predefinito' : 'ordina crescente'}`}
            >
                {column.label}
                {direction === 'asc' ? (
                    <ArrowUp />
                ) : direction === 'desc' ? (
                    <ArrowDown />
                ) : (
                    <ArrowUpDown className="text-muted-foreground" />
                )}
            </Button>
        </TableHead>
    );
}
