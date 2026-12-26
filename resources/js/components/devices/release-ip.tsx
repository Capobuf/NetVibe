import type { ComponentProps } from 'react';
import { DeletionConfirmation } from '@/components/companies/deletion-confirmation';
import {
    Dialog,
    DialogContent,
    DialogHeader,
    DialogTitle,
} from '@/components/ui/dialog';
import { destroy } from '@/routes/companies/sites/devices/ip-addresses';

export function ReleaseIp({
    company,
    site,
    device,
    ip,
    onClose,
    onCloseAutoFocus,
    embedded = false,
}: {
    company: number;
    site: number;
    device: number;
    ip: { id: number; ip: string };
    onClose: () => void;
    onCloseAutoFocus?: ComponentProps<typeof DialogContent>['onCloseAutoFocus'];
    /** Step of a dialog already open, which shows the title. */
    embedded?: boolean;
}) {
    const confirmation = (
        <DeletionConfirmation
            action={destroy.form({
                company,
                site,
                device,
                ipAddress: ip.id,
            })}
            submitLabel="Elimina IP"
            onCancel={onClose}
            onSuccess={onClose}
        >
            <p>
                Verrà eliminato il record di <strong>{ip.ip}</strong>{' '}
                con hostname, descrizione, MAC, stato, associazioni ai
                tag e al dispositivo/interfaccia. L’indirizzo resterà
                escluso dai suggerimenti se presente in un intervallo
                escluso o nelle ultime osservazioni valide.
            </p>
        </DeletionConfirmation>
    );
    if (embedded) return confirmation;
    return (
        <Dialog
            open
            onOpenChange={(open) => {
                if (!open) onClose();
            }}
        >
            <DialogContent
                aria-describedby={undefined}
                onCloseAutoFocus={onCloseAutoFocus}
            >
                <DialogHeader>
                    <DialogTitle>Elimina IP {ip.ip}</DialogTitle>
                </DialogHeader>
                {confirmation}
            </DialogContent>
        </Dialog>
    );
}
