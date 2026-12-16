<?php

namespace App\Exports;

use PhpOffice\PhpSpreadsheet\Cell\DataType;
use PhpOffice\PhpSpreadsheet\Style\Alignment;
use PhpOffice\PhpSpreadsheet\Style\Conditional;
use PhpOffice\PhpSpreadsheet\Style\Fill;
use PhpOffice\PhpSpreadsheet\Worksheet\Drawing;
use PhpOffice\PhpSpreadsheet\Worksheet\Worksheet;

/**
 * Presentation shared by every sheet of the Google Drive copy: NetVibe band, headings, banded rows and footer.
 * Plain ranges with a standard filter instead of Excel tables, which Google turns into «Table1» controls.
 * The sheet records its final grid, so the sync can cut the larger grid Google creates back to it.
 */
abstract class IpamDriveSheet extends IpamSheet
{
    protected const FONT = 'Roboto';

    protected const MONO = 'Roboto Mono';

    protected const TEAL = '135C56';

    protected const MUTED = '415B6D';

    private const NAVY = '152735';

    private const MINT = 'D8F2ED';

    protected const INK = '233849';

    protected const RULE = 'D5E0E7';

    private const STRIPE = 'F3F7F9';

    private const FOOTER = 'E3EBF0';

    private const AMBER = 'FFF1D6';

    private const AMBER_INK = '7A4D00';

    // Digits of Roboto 11 pt, the default font: Google sizes columns in these characters.
    private const CHAR_PX = 8;

    private const LINE_PX = 18;

    /** Excel truncates longer cells; Google accepts more, so this is the real limit of the intermediate file. */
    protected const CELL_CHARS = 32767;

    public private(set) int $rows = 0;

    public private(set) int $columns = 0;

    /** @var array{0: string, 1: string} First and last footer cell, read back to recognise the converted sheet. */
    public private(set) array $footer = ['', ''];

    /** @var list<int> */
    private array $widths = [];

    /**
     * Dark band with the logo. With a title (VLAN sheets) the context is secondary; without, it is the headline.
     *
     * @param  list<int>  $widths  Column widths in pixels; they also fix the number of columns of the sheet.
     */
    protected function band(Worksheet $sheet, array $widths, string $context, ?string $title = null): void
    {
        $this->widths = $widths;
        $this->columns = count($widths);
        foreach ($widths as $index => $width) {
            $sheet->getColumnDimensionByColumn($index + 1)->setWidth($width / self::CHAR_PX);
        }
        // Rows left at this default grow to fit wrapped text in Google; an explicit height would clip it.
        $sheet->getDefaultRowDimension()->setRowHeight(30, 'px');
        $sheet->getStyle([1, 1, $this->columns, 1])->applyFromArray([
            'fill' => ['fillType' => Fill::FILL_SOLID, 'startColor' => ['rgb' => self::NAVY]],
            'font' => ['color' => ['rgb' => 'FFFFFF']],
            'alignment' => ['vertical' => Alignment::VERTICAL_CENTER],
        ]);
        $sheet->getRowDimension(1)->setRowHeight(66, 'px');

        // Embedded in the file: the band stays readable when NetVibe is unreachable.
        $logo = new Drawing;
        $logo->setName('NetVibe');
        $logo->setPath(public_path('branding/netvibe-wordmark-white.png'));
        $logo->setCoordinates('A1');
        $logo->setOffsetX(16);
        $logo->setOffsetY(13);
        $logo->setHeight(40);
        $logo->setWorksheet($sheet);

        if ($title !== null) {
            // Third column: the first one that is not frozen together with the IP.
            $this->text($sheet, 3, 1, $title)->getStyle()->getFont()->setBold(true)->setSize(15);
        }
        $style = $this->text($sheet, $this->columns, 1, $context)->getStyle();
        $style->getAlignment()->setHorizontal(Alignment::HORIZONTAL_RIGHT);
        $title === null ? $style->getFont()->setBold(true)->setSize(14) : $style->getFont()->getColor()->setRGB('C5D3DD');
    }

    /** @param list<string> $headings */
    protected function headings(Worksheet $sheet, int $row, array $headings): int
    {
        foreach ($headings as $column => $heading) {
            $this->text($sheet, $column + 1, $row, $heading);
        }
        $sheet->getStyle([1, $row, count($headings), $row])->applyFromArray([
            'fill' => ['fillType' => Fill::FILL_SOLID, 'startColor' => ['rgb' => self::MINT]],
            'font' => ['bold' => true, 'color' => ['rgb' => self::TEAL]],
            'alignment' => ['vertical' => Alignment::VERTICAL_CENTER],
        ]);
        $sheet->getRowDimension($row)->setRowHeight(34, 'px');

        return $row + 1;
    }

    /**
     * Banded rows right under the headings, filterable and sortable together. Numbers stay numbers;
     * strings are stored as literal text, so IPs keep their form and nothing is evaluated as a formula.
     *
     * @param  list<list<string|int|null>>  $rows
     * @param  list<int>  $mono  1-based columns of IPs, CIDRs and MAC addresses
     * @param  array<int, string>  $accents  1-based column => value whose cells get a discreet amber accent
     */
    protected function body(Worksheet $sheet, int $row, array $rows, array $mono = [], array $accents = []): int
    {
        $last = $row + count($rows) - 1;
        if ($last + 1 > self::MAX_ROWS) {
            throw new \OverflowException('Il foglio «'.$this->title().'» supera il numero massimo di righe di Excel.');
        }
        foreach ($rows as $offset => $values) {
            $this->cells($sheet, $row + $offset, $values);
        }
        $range = [1, $row, $this->columns, $last];
        $sheet->getStyle($range)->applyFromArray([
            'font' => ['color' => ['rgb' => self::INK]],
            'alignment' => ['vertical' => Alignment::VERTICAL_CENTER, 'wrapText' => true],
        ]);
        foreach ($mono as $column) {
            $sheet->getStyle([$column, $row, $column, $last])->getFont()->setName(self::MONO)->setSize(10);
        }
        // Google applies the first matching rule only, so accents are written before the banding.
        foreach ($accents as $column => $value) {
            $accent = (new Conditional)->setConditionType(Conditional::CONDITION_CELLIS)->setOperatorType(Conditional::OPERATOR_EQUAL)
                ->addCondition('"'.$value.'"')->setPriority(1);
            self::fill($accent, self::AMBER);
            $accent->getStyle()->getFont()->getColor()->setRGB(self::AMBER_INK);
            $sheet->getStyle([$column, $row, $column, $last])->setConditionalStyles([$accent]);
        }
        // Conditional banding stays regular when rows are sorted; static fills would move with them.
        $stripe = (new Conditional)->setConditionType(Conditional::CONDITION_EXPRESSION)->addCondition('MOD(ROW(),2)=0')->setPriority(2);
        self::fill($stripe, self::STRIPE);
        $sheet->getStyle($range)->setConditionalStyles([$stripe]);
        $sheet->setAutoFilter([1, $row - 1, $this->columns, $last]);

        return $last + 1;
    }

    /**
     * Writes one row and returns the height Google will give it once the text is wrapped, roughly, in pixels.
     *
     * @param  array<int, string|int|null>  $values  0-based columns
     */
    protected function cells(Worksheet $sheet, int $row, array $values): int
    {
        $lines = 1;
        foreach ($values as $column => $value) {
            if ($value === null || $value === '') {
                continue;
            }
            $cell = $sheet->getCell([$column + 1, $row]);
            is_int($value) ? $cell->setValueExplicit($value, DataType::TYPE_NUMERIC) : $cell->setValueExplicit($value, DataType::TYPE_STRING);
            $chars = max(1, intdiv($this->widths[$column] - 12, self::CHAR_PX));
            $lines = max($lines, collect(explode("\n", (string) $value))->sum(fn ($line) => max(1, (int) ceil(mb_strlen($line) / $chars))));
        }

        return max(30, $lines * self::LINE_PX + 12);
    }

    protected function message(Worksheet $sheet, int $row, string $message): int
    {
        $style = $this->text($sheet, 1, $row, $message)->getStyle();
        $style->getFont()->setItalic(true)->getColor()->setRGB(self::MUTED);
        $style->getAlignment()->setVertical(Alignment::VERTICAL_CENTER);
        $sheet->getRowDimension($row)->setRowHeight(34, 'px');

        return $row + 1;
    }

    /** Last row of the sheet: what it is on the left, when it was generated on the right. */
    protected function footer(Worksheet $sheet, int $row, string $label): void
    {
        $generated = 'Generato il '.$this->export->generatedAt->copy()->timezone('Europe/Rome')->format('d/m/Y H:i');
        $this->text($sheet, 1, $row, $label);
        $this->text($sheet, $this->columns, $row, $generated)->getStyle()->getAlignment()->setHorizontal(Alignment::HORIZONTAL_RIGHT);
        $sheet->getStyle([1, $row, $this->columns, $row])->applyFromArray([
            'fill' => ['fillType' => Fill::FILL_SOLID, 'startColor' => ['rgb' => self::FOOTER]],
            'font' => ['size' => 10, 'color' => ['rgb' => self::MUTED]],
            'alignment' => ['vertical' => Alignment::VERTICAL_CENTER],
        ]);
        $sheet->getRowDimension($row)->setRowHeight(36, 'px');
        $this->rows = $row;
        $this->footer = [$label, $generated];
    }

    // Excel reads the background of a conditional fill from one colour, other readers from the other.
    private static function fill(Conditional $rule, string $rgb): void
    {
        $fill = $rule->getStyle()->getFill()->setFillType(Fill::FILL_SOLID);
        $fill->getStartColor()->setRGB($rgb);
        $fill->getEndColor()->setRGB($rgb);
    }
}
