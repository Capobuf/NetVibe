<?php

namespace App\Exports;

use App\Models\Site;
use App\Models\Subnet;
use App\Models\Vlan;
use App\Support\IpamExport;
use Illuminate\Support\Collection;
use PhpOffice\PhpSpreadsheet\Style\Alignment;
use PhpOffice\PhpSpreadsheet\Style\Border;
use PhpOffice\PhpSpreadsheet\Worksheet\Worksheet;

/**
 * One VLAN (or the «Senza VLAN» subnets of a site) in the Drive copy: what each subnet is, then a single
 * address table for all of them, so one filter covers the whole VLAN.
 */
class IpamDriveVlanSheet extends IpamDriveSheet
{
    // A taller subnet block would take most of a laptop screen if frozen with the headings: only the band stays.
    private const FROZEN_INFO_PX = 120;

    /** @param array{site: Site, vlan: ?Vlan, subnets: Collection<int, Subnet>} $group */
    public function __construct(IpamExport $export, string $title, int $index, private array $group)
    {
        parent::__construct($export, $title, $index);
    }

    protected function render(Worksheet $sheet): void
    {
        ['site' => $site, 'vlan' => $vlan, 'subnets' => $subnets] = $this->group;
        $several = $subnets->count() > 1;
        $columns = [
            'IP' => 130, 'Hostname' => 200, 'Dispositivo' => 200, 'Interfaccia' => 150, ...($several ? ['Subnet' => 160] : []),
            'Descrizione' => 280, 'MAC Address' => 160, 'Tipo' => 125, 'Stato' => 130, 'Tag' => 170, 'Fonti' => 150,
        ];
        $headings = array_keys($columns);
        $title = $vlan ? collect(["VLAN {$vlan->tag}", $vlan->name])->filter()->implode(' · ') : 'Senza VLAN';
        $this->band($sheet, array_values($columns), collect([$this->export->company->name, $site->name])->filter()->implode(' · '), $title);

        $row = 2;
        $info = 0;
        foreach ($subnets as $subnet) {
            [$row, $height] = $this->subnet($sheet, $row, $subnet);
            $info += $height;
        }
        $rows = $subnets->flatMap(fn (Subnet $subnet) => array_map(fn (array $record) => [
            $record['ip'], $record['hostname'], $record['device'], $record['interface'], ...($several ? [$subnet->cidr] : []),
            $record['description'], $record['mac'], $record['type'], $record['status'], $record['tags'], $record['sources'],
        ], $this->export->records($subnet)))->all();

        if ($rows === []) {
            $sheet->freezePane('A2');
            $message = $subnets->isEmpty() ? 'Nessuna subnet associata a questa VLAN.' : 'Nessun IP documentato o rilevato.';
            $this->footer($sheet, $this->message($sheet, $row, $message), $title);

            return;
        }
        $first = $this->headings($sheet, $row, $headings);
        $column = fn (string $heading) => array_search($heading, $headings, true) + 1;
        $mono = [$column('IP'), ...($several ? [$column('Subnet')] : []), $column('MAC Address')];
        // Observed-only addresses stay recognisable whatever Stato says, without relying on colour alone.
        $end = $this->body($sheet, $first, $rows, $mono, [$column('Tipo') => 'Rilevato']);
        $sheet->getStyle([1, $first, 1, $end - 1])->getFont()->setBold(true);
        $sheet->getStyle([$column('Tipo'), $first, $this->columns, $end - 1])->getFont()->setSize(10)->getColor()->setRGB(self::MUTED);
        // IP and hostname stay in view; the headings too, unless the subnet block would fill the screen.
        $sheet->freezePane('C'.($info <= self::FROZEN_INFO_PX ? $first : 2));
        $this->footer($sheet, $end, $title);
    }

    /**
     * Label row and value row for the subnet: name, CIDR, description and every custom summary entry, in the
     * order of the UI. Entries that do not fit in one row continue on the next pair of rows.
     *
     * @return array{0: int, 1: int} next free row and the height used, in pixels
     */
    private function subnet(Worksheet $sheet, int $row, Subnet $subnet): array
    {
        $pairs = [['Subnet', $subnet->name], ['CIDR', $subnet->cidr], ...($subnet->description ? [['Descrizione', $subnet->description]] : [])];
        foreach ($subnet->summaryEntries as $entry) {
            $values = [];
            $length = 0;
            foreach ($entry->values as $value) {
                // A list longer than a cell can hold continues in the next cell under the same name.
                if ($values && $length + 3 + mb_strlen($value) > self::CELL_CHARS) {
                    $pairs[] = [$entry->name, implode(' · ', $values)];
                    [$values, $length] = [[], 0];
                }
                $length += ($values ? 3 : 0) + mb_strlen($value);
                $values[] = $value;
            }
            $pairs[] = [$entry->name, implode(' · ', $values)];
        }

        $first = $row;
        $height = 0;
        foreach (array_chunk($pairs, $this->columns) as $chunk) {
            $height += $this->cells($sheet, $row, array_column($chunk, 0));
            $height += $this->cells($sheet, $row + 1, array_column($chunk, 1));
            $sheet->getStyle([1, $row, $this->columns, $row])->applyFromArray([
                'font' => ['bold' => true, 'size' => 10, 'color' => ['rgb' => self::MUTED]],
                'alignment' => ['vertical' => Alignment::VERTICAL_BOTTOM, 'wrapText' => true],
                'borders' => ['top' => ['borderStyle' => Border::BORDER_THIN, 'color' => ['rgb' => self::RULE]]],
            ]);
            $sheet->getStyle([1, $row + 1, $this->columns, $row + 1])->applyFromArray([
                'font' => ['color' => ['rgb' => self::INK]],
                'alignment' => ['vertical' => Alignment::VERTICAL_TOP, 'wrapText' => true],
            ]);
            $row += 2;
        }
        // The first value row names the subnet: name in teal, CIDR in the monospaced font.
        $sheet->getStyle([1, $first + 1, 1, $first + 1])->getFont()->setBold(true)->getColor()->setRGB(self::TEAL);
        $sheet->getStyle([2, $first + 1, 2, $first + 1])->getFont()->setName(self::MONO)->setSize(10);

        return [$row, $height];
    }
}
