import { EyeOff, MoreHorizontal, Trash2 } from 'lucide-react';
import { useRef, useState } from 'react';
import { IconButton } from '@/components/icon-button';
import { GuidedDeletion } from '@/components/networks/guided-deletion';
import { NetworkExclusionAction } from '@/components/networks/network-exclusion';
import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogHeader,
    DialogTitle,
} from '@/components/ui/dialog';
import {
    DropdownMenu,
    DropdownMenuContent,
    DropdownMenuItem,
    DropdownMenuSeparator,
    DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import {
    deletionImpact as subnetImpact,
    destroy as subnetDestroy,
} from '@/routes/companies/sites/subnets';
import {
    deletionImpact as vlanImpact,
    destroy as vlanDestroy,
} from '@/routes/companies/sites/vlans';

/** Secondary actions of a subnet or VLAN row; «Modifica» stays outside as an `IconButton`. */
export function NetworkRowMenu({
    company,
    site,
    context,
    kind,
    id,
    label,
}: {
    company: number;
    site: number;
    context: string;
    kind: 'subnet' | 'vlan';
    id: number;
    label: string;
}) {
    const [dialog, setDialog] = useState<'exclusion' | 'deletion' | null>(null);
    const trigger = useRef<HTMLButtonElement>(null);
    const route = { company, site };
    const close = () => setDialog(null);

    return (
        <>
            <DropdownMenu>
                <DropdownMenuTrigger asChild>
                    <IconButton ref={trigger} label={`Azioni per ${label}`}>
                        <MoreHorizontal />
                    </IconButton>
                </DropdownMenuTrigger>
                <DropdownMenuContent
                    align="end"
                    onCloseAutoFocus={(event) => {
                        if (dialog) event.preventDefault();
                    }}
                >
                    <DropdownMenuItem onSelect={() => setDialog('exclusion')}>
                        <EyeOff />
                        Escludi
                    </DropdownMenuItem>
                    <DropdownMenuSeparator />
                    <DropdownMenuItem
                        variant="destructive"
                        onSelect={() => setDialog('deletion')}
                    >
                        <Trash2 />
                        Elimina
                    </DropdownMenuItem>
                </DropdownMenuContent>
            </DropdownMenu>
            <NetworkExclusionAction
                company={company}
                site={site}
                kind={kind}
                id={id}
                label={label}
                open={dialog === 'exclusion'}
                onOpenChange={close}
                onRestoreFocus={() => trigger.current?.focus()}
            />
            <Dialog open={dialog === 'deletion'} onOpenChange={close}>
                <DialogContent
                    className="max-h-[90dvh] overflow-y-auto sm:max-w-xl"
                    onCloseAutoFocus={(event) => {
                        event.preventDefault();
                        trigger.current?.focus();
                    }}
                >
                    <DialogHeader>
                        <DialogTitle>
                            {kind === 'vlan'
                                ? `Elimina ${label}`
                                : 'Elimina subnet'}
                        </DialogTitle>
                        <DialogDescription>
                            {kind === 'vlan'
                                ? context
                                : `${context} · ${label}`}
                        </DialogDescription>
                    </DialogHeader>
                    <GuidedDeletion
                        kind={kind}
                        previewUrl={
                            kind === 'vlan'
                                ? vlanImpact.url({ ...route, vlan: id })
                                : subnetImpact.url({ ...route, subnet: id })
                        }
                        action={
                            kind === 'vlan'
                                ? vlanDestroy.form({ ...route, vlan: id })
                                : subnetDestroy.form({ ...route, subnet: id })
                        }
                        onCancel={close}
                        onSuccess={close}
                    />
                </DialogContent>
            </Dialog>
        </>
    );
}
