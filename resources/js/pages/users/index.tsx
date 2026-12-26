import { Head, router, usePage } from '@inertiajs/react';
import { ShieldCheck, UserPlus, Users } from 'lucide-react';
import { useRef, useState } from 'react';
import { DeletionConfirmation } from '@/components/companies/deletion-confirmation';
import { DataTable } from '@/components/data-table';
import { DeleteRowButton } from '@/components/delete-button';
import { ListPageHeader } from '@/components/list-page-header';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogHeader,
    DialogTitle,
} from '@/components/ui/dialog';
import InviteUser from '@/components/users/invite-user';
import { useDelayedVisit } from '@/hooks/use-delayed-visit';
import { index as administration } from '@/routes/administration';
import { index, destroy } from '@/routes/administration/users';
import { show as companySettings } from '@/routes/companies/settings';
import {
    index as companyIndex,
    destroy as companyDestroy,
} from '@/routes/companies/settings/users';
import type { Company } from '@/types/company';

type UserColumn = 'name' | 'email' | 'is_superadmin' | 'companies_count';
type ManagedUser = {
    id: number;
    name: string;
    email: string;
    is_superadmin: boolean;
    companies: Company[];
    companies_count: number;
};
type Props = {
    company: Company | null;
    users: {
        data: ManagedUser[];
        total: number;
        current_page: number;
        last_page: number;
        per_page: number;
        from: number | null;
        to: number | null;
    };
    query: {
        search: string;
        sort: UserColumn | null;
        direction: 'asc' | 'desc';
    };
    superadminCount: number;
};

export default function UserIndex({
    company,
    users,
    query,
    superadminCount,
}: Props) {
    const { auth, errors } = usePage().props;
    const [search, setSearch] = useState(query.search);
    const [deleting, setDeleting] = useState<ManagedUser | null>(null);
    const deleteOpener = useRef<HTMLButtonElement | null>(null);

    const visit = useDelayedVisit();
    function updateTable(
        options: Partial<Props['query']> & { page?: number; per_page?: number },
        delay = 0,
    ) {
        const data = {
            ...query,
            search,
            per_page: users.per_page,
            page: 1,
            ...options,
        };
        visit(
            () =>
                router.get(
                    company ? companyIndex.url(company.id) : index.url(),
                    data,
                    {
                        preserveState: true,
                        preserveScroll: true,
                        replace: true,
                    },
                ),
            delay,
        );
    }

    return (
        <>
            <Head title={`Utenti · ${company?.name ?? 'Amministrazione'}`} />
            <div className="flex min-w-0 flex-1 flex-col gap-6 p-4 md:p-6">
                {/* In the company settings the shared layout holds the header. */}
                {company ? null : (
                    <ListPageHeader
                        id="users-heading"
                        title="Utenti"
                        icon={Users}
                        actions={<InviteUser company={null} />}
                    />
                )}
                <DataTable<ManagedUser, UserColumn>
                    name={company ? 'company-users' : 'users'}
                    variant="list"
                    searchLabel="Cerca nome, email o azienda"
                    total={users.total}
                    rows={users.data}
                    columns={[
                        { id: 'name', label: 'Nome', visible: true },
                        { id: 'email', label: 'Email', visible: true },
                        {
                            id: 'is_superadmin',
                            label: 'Tipo account',
                            visible: !company,
                        },
                        {
                            id: 'companies_count',
                            label: 'Aziende',
                            visible: true,
                        },
                    ]}
                    server={{
                        search,
                        searchError: errors.search,
                        isEmpty: users.total === 0 && query.search === '',
                        onSearch: (value) => {
                            setSearch(value);
                            // The search runs on the server: wait for a pause in typing.
                            updateTable({ search: value }, 200);
                        },
                        sort: query.sort
                            ? { column: query.sort, direction: query.direction }
                            : null,
                        onSort: (next) =>
                            updateTable({
                                sort: next?.column ?? null,
                                direction: next?.direction ?? 'asc',
                            }),
                        pagination:
                            users.total > 25 || users.last_page > 1
                                ? {
                                      summary: `${users.from ?? 0}–${users.to ?? 0} di ${users.total} utenti`,
                                      page: users.current_page,
                                      pageCount: users.last_page,
                                      pageSize: users.per_page,
                                      onPageChange: (page) =>
                                          updateTable({ page }),
                                      onPageSizeChange: (per_page) =>
                                          updateTable({ per_page }),
                                  }
                                : null,
                    }}
                    value={(user, column) =>
                        column === 'is_superadmin'
                            ? user.is_superadmin
                                ? 'Superadmin'
                                : 'Utente aziendale'
                            : user[column]
                    }
                    render={(user, column) =>
                        column === 'is_superadmin' ? (
                            <Badge
                                variant={
                                    user.is_superadmin ? 'default' : 'secondary'
                                }
                            >
                                {user.is_superadmin ? (
                                    <ShieldCheck data-icon="inline-start" />
                                ) : null}
                                {user.is_superadmin
                                    ? 'Superadmin'
                                    : 'Utente aziendale'}
                            </Badge>
                        ) : column === 'companies_count' ? (
                            user.is_superadmin ? (
                                'Tutte le aziende'
                            ) : (
                                <div className="flex flex-wrap gap-1">
                                    {user.companies.length
                                        ? user.companies.map((item) => (
                                              <Badge
                                                  key={item.id}
                                                  variant="outline"
                                              >
                                                  {item.name}
                                              </Badge>
                                          ))
                                        : 'Nessuna azienda'}
                                </div>
                            )
                        ) : (
                            <>
                                {user[column]}
                                {column === 'name' &&
                                user.id === auth.user.id ? (
                                    <span className="ml-2 text-xs text-muted-foreground">
                                        Tu
                                    </span>
                                ) : null}
                            </>
                        )
                    }
                    actions={(user) =>
                        user.is_superadmin && superadminCount === 1 ? (
                            <Badge variant="outline">Ultimo Superadmin</Badge>
                        ) : (
                            <DeleteRowButton
                                name={`utente ${user.email}`}
                                onClick={(event) => {
                                    deleteOpener.current = event.currentTarget;
                                    setDeleting(user);
                                }}
                            />
                        )
                    }
                    icon={Users}
                    empty="Nessun utente"
                    emptyAction={
                        <InviteUser
                            company={company}
                            trigger={
                                <Button variant="outline">
                                    <UserPlus data-icon="inline-start" />
                                    {company
                                        ? 'Invita utente'
                                        : 'Invita Superadmin'}
                                </Button>
                            }
                        />
                    }
                />
            </div>
            <Dialog
                open={deleting !== null}
                onOpenChange={(open) => {
                    if (!open) setDeleting(null);
                }}
            >
                <DialogContent
                    onCloseAutoFocus={(event) => {
                        event.preventDefault();
                        (deleteOpener.current?.isConnected
                            ? deleteOpener.current
                            : document.getElementById(
                                  company
                                      ? 'company-settings-heading'
                                      : 'users-heading',
                              )
                        )?.focus();
                    }}
                >
                    <DialogHeader>
                        <DialogTitle>Elimina utente</DialogTitle>
                        <DialogDescription>{deleting?.email}</DialogDescription>
                    </DialogHeader>
                    {deleting ? (
                        <DeletionConfirmation
                            action={
                                company
                                    ? companyDestroy.form({
                                          company: company.id,
                                          user: deleting.id,
                                      })
                                    : destroy.form(deleting.id)
                            }
                            submitLabel="Elimina utente"
                            onCancel={() => setDeleting(null)}
                            onSuccess={() => setDeleting(null)}
                        >
                            <p>
                                L’intero account sarà eliminato definitivamente
                                da NetVibe, con tutte le sue associazioni
                                aziendali. Non potrà più accedere. I dati IPAM
                                saranno conservati.
                            </p>
                            {deleting.companies.length ? (
                                <p>
                                    Aziende associate:{' '}
                                    {deleting.companies
                                        .map((item) => item.name)
                                        .join(', ')}
                                    .
                                </p>
                            ) : null}
                            {deleting.id === auth.user.id ? (
                                <p>
                                    Stai eliminando il tuo account: verrai
                                    disconnesso.
                                </p>
                            ) : null}
                        </DeletionConfirmation>
                    ) : null}
                </DialogContent>
            </Dialog>
        </>
    );
}

UserIndex.layout = ({ company }: Props) => ({
    breadcrumbs: company
        ? [
              {
                  title: 'Impostazioni azienda',
                  href: companySettings(company.id),
              },
              { title: 'Utenti', href: companyIndex(company.id) },
          ]
        : [
              { title: 'Amministrazione', href: administration() },
              { title: 'Utenti', href: index() },
          ],
});
