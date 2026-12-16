<?php

namespace App\Exports;

use App\Support\IpamExport;
use PhpOffice\PhpSpreadsheet\Style\Alignment;
use PhpOffice\PhpSpreadsheet\Worksheet\Worksheet;

/** «Riepilogo» of the Drive copy: an index of the networks, one row per VLAN/subnet pair. */
class IpamDriveSummarySheet extends IpamDriveSheet
{
    public function __construct(IpamExport $export)
    {
        parent::__construct($export, 'Riepilogo', 0);
    }

    protected function render(Worksheet $sheet): void
    {
        $site = $this->export->multiSite();
        // The Drive copy always holds every site, which the Sede column names.
        $this->band($sheet, [120, ...($site ? [170] : []), 210, 240, 185], $this->export->company->name);
        $rows = [];
        foreach ($this->export->groups() as ['site' => $group, 'vlan' => $vlan, 'subnets' => $subnets]) {
            foreach ($subnets->isEmpty() ? [null] : $subnets as $subnet) {
                $rows[] = [
                    $vlan ? (int) $vlan->tag : 'Senza VLAN', ...($site ? [$this->export->siteName($group)] : []),
                    $vlan?->name, $subnet?->name, $subnet?->cidr,
                ];
            }
        }

        $row = $this->headings($sheet, 2, ['VLAN', ...($site ? ['Sede'] : []), 'Nome VLAN', 'Nome subnet', 'CIDR']);
        $sheet->freezePane('A3');
        if ($rows === []) {
            $this->footer($sheet, $this->message($sheet, $row, 'Nessuna VLAN o subnet.'));

            return;
        }
        $end = $this->body($sheet, $row, $rows, [$this->columns]);
        $sheet->getStyle([1, 2, 1, $end - 1])->getAlignment()->setHorizontal(Alignment::HORIZONTAL_CENTER);
        $sheet->getStyle([1, $row, 1, $end - 1])->getFont()->setBold(true)->getColor()->setRGB(self::TEAL);
        $this->footer($sheet, $end);
    }
}
