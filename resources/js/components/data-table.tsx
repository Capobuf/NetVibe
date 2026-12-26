import { ListFilter, Search } from 'lucide-react';
import {
    useState,
    type ComponentProps,
    type ComponentType,
    type ReactNode,
} from 'react';
import { ClickableRow } from '@/components/clickable-row';
import { EmptyState } from '@/components/empty-state';
import { IconButton } from '@/components/icon-button';
import { TableColumns, type TableColumn } from '@/components/table-columns';
import { TableActionsHead, TableSortHead } from '@/components/table-sort-head';
import { TableSearch } from '@/components/table-search';
import { TablePagination } from '@/components/table-pagination';
import { Button } from '@/components/ui/button';
import { Checkbox } from '@/components/ui/checkbox';
import {
    Popover,
    PopoverContent,
    PopoverTrigger,
} from '@/components/ui/popover';
import { useTablePagination } from '@/hooks/use-table-pagination';
import { useTablePreferences } from '@/hooks/use-table-preferences';
import { sortTableRows, type TableSort } from '@/lib/table-sort';
import {
    Table,
    TableBody,
    TableCell,
    TableHead,
    TableHeader,
    TableRow,
} from '@/components/ui/table';
import { cn } from '@/lib/utils';

export function DataTable<
    Row extends { id: number | string },
    Column extends string,
>({
    name,
    rows,
    columns: defaults,
    hiddenColumns = [],
    value,
    render,
    actions,
    onRowClick,
    isRowClickable,
    rowOpensDialog = true,
    filters,
    activeFilters = 0,
    headerActions,
    bulkActions,
    icon,
    empty = 'Nessun risultato',
    emptyAction,
    variant = 'default',
    total = rows.length,
    filterKey = '',
    searchLabel = 'Cerca nell’elenco',
    defaultSort = null,
    server,
}: {
    name: string;
    rows: Row[];
    columns: TableColumn<Column>[];
    hiddenColumns?: Column[];
    value: (row: Row, column: Column) => string | number | null;
    render?: (row: Row, column: Column) => ReactNode;
    actions?: (row: Row) => ReactNode;
    onRowClick?: (row: Row) => void;
    isRowClickable?: (row: Row) => boolean;
    rowOpensDialog?: boolean;
    filters?: ReactNode;
    activeFilters?: number;
    headerActions?: ReactNode;
    bulkActions?: (rows: Row[], clearSelection: () => void) => ReactNode;
    /** Icon of the listed object, for the empty state. */
    icon: ComponentType<{ className?: string }>;
    /** Title when the list has nothing yet; under a search or a filter it is «Nessun risultato». */
    empty?: string;
    /** Creation button of the empty state. */
    emptyAction?: ReactNode;
    variant?: 'default' | 'list';
    total?: number;
    filterKey?: string;
    searchLabel?: string;
    defaultSort?: TableSort<Column>;
    /** The server searches, sorts and pages the list: `rows` is its current page. */
    server?: {
        search: string;
        searchError?: string;
        onSearch: (search: string) => void;
        sort: TableSort<Column>;
        onSort: (sort: TableSort<Column>) => void;
        /**
         * Nothing listed for an empty search, as answered by the server: `rows` alone still holds the old
         * results while the search is being cleared.
         */
        isEmpty: boolean;
        /** Null while a single page is enough. */
        pagination: ComponentProps<typeof TablePagination> | null;
    };
}) {
    const [localSearch, setLocalSearch] = useState('');
    const [localSort, setLocalSort] = useState<TableSort<Column>>(defaultSort);
    const search = server ? server.search : localSearch;
    const sort = server ? server.sort : localSort;
    const [selectedIds, setSelectedIds] = useState<Row['id'][]>([]);
    const { columns, setColumns, separators, setSeparators } =
        useTablePreferences(name, defaults, false, hiddenColumns);
    const availableColumns = [...columns];
    if (availableColumns.length && !availableColumns.some((c) => c.visible)) {
        availableColumns[0] = { ...availableColumns[0], visible: true };
    }
    const visible = availableColumns.filter((c) => c.visible);
    const filtered = server
        ? rows
        : rows.filter((row) =>
              defaults
                  .map((c) => value(row, c.id))
                  .join(' ')
                  .toLocaleLowerCase()
                  .includes(search.trim().toLocaleLowerCase()),
          );
    const sorted = server
        ? rows
        : sortTableRows(filtered, sort ?? defaultSort, value);
    const local = useTablePagination(
        sorted,
        JSON.stringify([search, sort, filterKey]),
    );
    const pageRows = server ? rows : local.pageRows;
    const pagination = server
        ? server.pagination
        : local.needsPagination
          ? {
                summary: `${pageRows.length}/${sorted.length}`,
                page: local.page,
                pageCount: local.pageCount,
                pageSize: local.pageSize,
                onPageChange: local.setPage,
                onPageSizeChange: local.setPageSize,
            }
          : null;
    const isList = variant === 'list';
    const selected = filtered.filter((row) => selectedIds.includes(row.id));
    const allSelected =
        filtered.length > 0 && selected.length === filtered.length;
    function clearSelection() {
        setSelectedIds([]);
    }
    function changeSearch(value: string) {
        (server?.onSearch ?? setLocalSearch)(value);
        clearSelection();
    }
    const narrowed = search !== '' || activeFilters > 0;
    // With nothing to search, sort or filter the table would only frame a void.
    if (server ? server.isEmpty : !rows.length && !narrowed && !filters)
        return (
            <EmptyState icon={icon} title={empty} className="border">
                {emptyAction}
            </EmptyState>
        );
    return (
        <div className="flex min-w-0 flex-col gap-4">
            <div className="flex flex-wrap items-center gap-3">
                <TableSearch
                    value={search}
                    onChange={changeSearch}
                    total={total}
                    label={searchLabel}
                    // Same limit as the server validation.
                    maxLength={server && 255}
                    error={server?.searchError}
                />
                {bulkActions && selected.length > 0 ? (
                    <div className="flex flex-wrap items-center gap-2">
                        <span role="status" className="text-sm tabular-nums">
                            {selected.length}{' '}
                            {selected.length === 1
                                ? 'selezionato'
                                : 'selezionati'}
                        </span>
                        {bulkActions(selected, clearSelection)}
                        <Button
                            variant="ghost"
                            size="sm"
                            onClick={clearSelection}
                        >
                            Annulla selezione
                        </Button>
                    </div>
                ) : null}
            </div>
            <div className="min-w-0">
                <Table
                    className={cn(
                        separators && '[&_td+td]:border-l [&_th+th]:border-l',
                    )}
                >
                    <TableHeader>
                        <TableRow>
                            {bulkActions ? (
                                <TableHead className="w-12">
                                    <Checkbox
                                        aria-label="Seleziona tutti i risultati"
                                        checked={
                                            allSelected
                                                ? true
                                                : selected.length > 0
                                                  ? 'indeterminate'
                                                  : false
                                        }
                                        disabled={!filtered.length}
                                        onCheckedChange={(checked) =>
                                            setSelectedIds(
                                                checked === true
                                                    ? filtered.map(
                                                          (row) => row.id,
                                                      )
                                                    : [],
                                            )
                                        }
                                    />
                                </TableHead>
                            ) : null}
                            {visible.map((column) => (
                                <TableSortHead
                                    key={column.id}
                                    column={column}
                                    sort={sort}
                                    onSort={server?.onSort ?? setLocalSort}
                                />
                            ))}
                            <TableActionsHead>
                                {headerActions}
                                {filters ? (
                                    <Popover>
                                        <PopoverTrigger asChild>
                                            <IconButton
                                                label={
                                                    activeFilters
                                                        ? `Filtri, ${activeFilters} ${activeFilters === 1 ? 'attivo' : 'attivi'}`
                                                        : 'Filtri'
                                                }
                                                className="relative"
                                            >
                                                <ListFilter />
                                                {activeFilters ? (
                                                    <span
                                                        aria-hidden
                                                        className="absolute -top-1.5 -right-1.5 flex size-4 items-center justify-center rounded-full bg-primary text-[10px] font-medium text-primary-foreground tabular-nums"
                                                    >
                                                        {activeFilters}
                                                    </span>
                                                ) : null}
                                            </IconButton>
                                        </PopoverTrigger>
                                        <PopoverContent
                                            align="end"
                                            className="flex w-64 flex-col gap-2"
                                        >
                                            {filters}
                                        </PopoverContent>
                                    </Popover>
                                ) : null}
                                <TableColumns
                                    columns={availableColumns}
                                    onChange={setColumns}
                                    separators={separators}
                                    onSeparatorsChange={setSeparators}
                                />
                            </TableActionsHead>
                        </TableRow>
                    </TableHeader>
                    <TableBody>
                        {pageRows.map((row) => {
                            const clickable =
                                onRowClick && isRowClickable?.(row) !== false;
                            return (
                                <ClickableRow
                                    key={row.id}
                                    data-state={
                                        bulkActions &&
                                        selectedIds.includes(row.id)
                                            ? 'selected'
                                            : undefined
                                    }
                                    id={
                                        clickable
                                            ? `row-${name}-${row.id}`
                                            : undefined
                                    }
                                    onOpen={
                                        clickable
                                            ? () => onRowClick(row)
                                            : undefined
                                    }
                                    opensDialog={rowOpensDialog}
                                    className="even:bg-muted/20 focus-within:bg-muted/40"
                                >
                                    {bulkActions ? (
                                        <TableCell
                                            // Missing the checkbox by a few pixels must not open the row.
                                            className="cursor-default"
                                            onClick={(event) =>
                                                event.stopPropagation()
                                            }
                                        >
                                            <Checkbox
                                                aria-label={`Seleziona ${value(row, defaults[0].id)}`}
                                                checked={selectedIds.includes(
                                                    row.id,
                                                )}
                                                onCheckedChange={(checked) =>
                                                    setSelectedIds((current) =>
                                                        checked === true
                                                            ? [
                                                                  ...current,
                                                                  row.id,
                                                              ]
                                                            : current.filter(
                                                                  (id) =>
                                                                      id !==
                                                                      row.id,
                                                              ),
                                                    )
                                                }
                                            />
                                        </TableCell>
                                    ) : null}
                                    {visible.map((c) => (
                                        <TableCell
                                            key={c.id}
                                            className={cn(
                                                'max-w-lg py-4 break-words whitespace-normal',
                                                isList &&
                                                    c.id === defaults[0]?.id &&
                                                    'text-sm font-medium',
                                                isList &&
                                                    typeof value(row, c.id) ===
                                                        'number' &&
                                                    'tabular-nums',
                                            )}
                                        >
                                            {render
                                                ? render(row, c.id)
                                                : (value(row, c.id) ?? '—')}
                                        </TableCell>
                                    ))}
                                    <TableCell>
                                        <div className="flex justify-end gap-1">
                                            {actions?.(row)}
                                        </div>
                                    </TableCell>
                                </ClickableRow>
                            );
                        })}
                        {!sorted.length && (
                            <TableRow>
                                <TableCell
                                    colSpan={
                                        visible.length +
                                        1 +
                                        (bulkActions ? 1 : 0)
                                    }
                                >
                                    <EmptyState
                                        icon={search ? Search : icon}
                                        title={
                                            narrowed
                                                ? 'Nessun risultato'
                                                : empty
                                        }
                                    >
                                        {narrowed ? null : emptyAction}
                                    </EmptyState>
                                </TableCell>
                            </TableRow>
                        )}
                    </TableBody>
                </Table>
            </div>
            {pagination ? (
                <TablePagination {...pagination} />
            ) : (
                <p
                    role="status"
                    className={
                        isList
                            ? 'sr-only'
                            : 'text-sm text-muted-foreground tabular-nums'
                    }
                >
                    {sorted.length}{' '}
                    {sorted.length === 1 ? 'risultato' : 'risultati'}
                </p>
            )}
        </div>
    );
}
