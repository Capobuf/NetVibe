import { usePage } from '@inertiajs/react';
import { Download, FileSpreadsheet, FileText } from 'lucide-react';
import { useId, useState, type ReactNode } from 'react';
import { Button } from '@/components/ui/button';
import { Checkbox } from '@/components/ui/checkbox';
import { Field, FieldLabel } from '@/components/ui/field';
import {
    Popover,
    PopoverContent,
    PopoverTrigger,
} from '@/components/ui/popover';
import { ToggleGroup, ToggleGroupItem } from '@/components/ui/toggle-group';
import { download } from '@/routes/companies/sites/ipam';
import type { Company, Site } from '@/types/company';

type Format = 'xlsx' | 'csv';

/** «Esporta» of a page header: the options of the page, then one button per format that downloads the file. */
export function ExportButton({
    href,
    children,
}: {
    href: (format: Format) => string;
    children?: ReactNode;
}) {
    const [open, setOpen] = useState(false);

    return (
        <Popover open={open} onOpenChange={setOpen}>
            <PopoverTrigger asChild>
                <Button variant="outline">
                    <Download data-icon="inline-start" />
                    Esporta
                </Button>
            </PopoverTrigger>
            <PopoverContent
                align="end"
                // On a phone the button is at the left edge of the page.
                collisionPadding={16}
                aria-label="Esporta"
                className="flex w-72 flex-col gap-4"
            >
                {children}
                <div className="grid grid-cols-2 gap-2">
                    {(
                        [
                            ['xlsx', 'Excel', FileSpreadsheet],
                            ['csv', 'CSV', FileText],
                        ] as const
                    ).map(([format, label, Icon]) => (
                        <Button key={format} variant="outline" asChild>
                            {/* Plain navigation: the attachment downloads in place, an error returns to the page with a toast. */}
                            <a
                                href={href(format)}
                                aria-label={`Scarica ${label} (.${format})`}
                                onClick={() => setOpen(false)}
                            >
                                <Icon data-icon="inline-start" />
                                {label}
                            </a>
                        </Button>
                    ))}
                </div>
            </PopoverContent>
        </Popover>
    );
}

export function IpamExport({
    company,
    site,
    excludedInSite,
    excludedInCompany,
}: {
    company: Company;
    site: Site;
    excludedInSite: boolean;
    excludedInCompany: boolean;
}) {
    const { companyNavigation } = usePage().props;
    const multiSite = (companyNavigation?.sites.length ?? 0) > 1;
    const [scope, setScope] = useState('site');
    const [excluded, setExcluded] = useState(false);
    const id = useId();
    const hasExcluded =
        scope === 'company' ? excludedInCompany : excludedInSite;

    return (
        <ExportButton
            href={(format) =>
                download.url(
                    { company: company.id, site: site.id },
                    {
                        query: {
                            format,
                            scope:
                                multiSite && scope === 'company'
                                    ? 'company'
                                    : undefined,
                            excluded: hasExcluded && excluded ? 1 : undefined,
                        },
                    },
                )
            }
        >
            {multiSite ? (
                <ToggleGroup
                    type="single"
                    variant="outline"
                    value={scope}
                    onValueChange={(value) => {
                        if (value) setScope(value);
                    }}
                    aria-label="Sedi da esportare"
                    className="w-full"
                >
                    <ToggleGroupItem value="site" className="flex-1">
                        Questa sede
                    </ToggleGroupItem>
                    <ToggleGroupItem value="company" className="flex-1">
                        Tutte le sedi
                    </ToggleGroupItem>
                </ToggleGroup>
            ) : null}
            {hasExcluded ? (
                <Field orientation="horizontal">
                    <Checkbox
                        id={`${id}-excluded`}
                        checked={excluded}
                        onCheckedChange={(checked) =>
                            setExcluded(checked === true)
                        }
                    />
                    <FieldLabel htmlFor={`${id}-excluded`}>
                        Includi reti escluse
                    </FieldLabel>
                </Field>
            ) : null}
        </ExportButton>
    );
}
