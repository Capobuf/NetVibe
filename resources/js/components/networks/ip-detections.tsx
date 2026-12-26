import { ChevronDown, Radar, TriangleAlert } from 'lucide-react';
import {
    MacConflictAlert,
    SourceDetails,
    type MikrotikSource,
} from '@/components/networks/mikrotik-source';
import {
    UnifiDetails,
    type UnifiObservation,
} from '@/components/networks/unifi-observation';
import { Alert, AlertTitle } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import {
    Collapsible,
    CollapsibleContent,
    CollapsibleTrigger,
} from '@/components/ui/collapsible';

/** What the integrations report about an address, inside its panel: one place and one title for every source. */
export function IpDetections({
    sources,
    unifi,
    company,
    site,
    mac,
    collapsible = false,
}: {
    sources: MikrotikSource[];
    unifi: UnifiObservation[];
    company: number;
    site: number;
    /** MAC documented in NetVibe. */
    mac?: string | null;
    /** Closed at first, above a form. */
    collapsible?: boolean;
}) {
    if (!sources.length && !unifi.length) return null;
    const macs = [
        ...new Set(
            [...sources, ...unifi]
                .filter((source) => source.state !== 'missing')
                .map((source) => source.data.mac?.toUpperCase())
                .filter((value): value is string => Boolean(value)),
        ),
    ];
    const documented = mac?.toUpperCase().replaceAll('-', ':');
    const title = (
        <span className="flex items-center gap-2 text-sm font-medium">
            <Radar
                className="size-4 text-muted-foreground"
                aria-hidden="true"
            />
            Rilevamenti
        </span>
    );
    const content = (
        <div className="flex flex-col gap-3">
            {macs.length > 1 ? (
                <MacConflictAlert macs={macs} />
            ) : documented && macs.length && macs[0] !== documented ? (
                <Alert>
                    <TriangleAlert />
                    <AlertTitle>MAC diverso dal documentato</AlertTitle>
                </Alert>
            ) : null}
            {sources.length ? <SourceDetails sources={sources} /> : null}
            {unifi.length ? (
                <UnifiDetails
                    observations={unifi}
                    company={company}
                    site={site}
                />
            ) : null}
        </div>
    );

    return collapsible ? (
        <Collapsible className="rounded-lg border">
            <CollapsibleTrigger asChild>
                <Button
                    type="button"
                    variant="ghost"
                    className="group w-full justify-between px-3"
                >
                    {title}
                    <ChevronDown className="transition-transform group-data-[state=open]:rotate-180" />
                </Button>
            </CollapsibleTrigger>
            <CollapsibleContent className="p-3 pt-0">
                {content}
            </CollapsibleContent>
        </Collapsible>
    ) : (
        <section className="flex flex-col gap-3">
            <h3>{title}</h3>
            {content}
        </section>
    );
}
