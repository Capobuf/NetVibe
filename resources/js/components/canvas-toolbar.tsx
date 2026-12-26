import { Eye, Pencil, Undo2 } from 'lucide-react';
import type { ReactNode } from 'react';
import { SaveButton } from '@/components/save-button';
import { Button } from '@/components/ui/button';
import { Separator } from '@/components/ui/separator';
import { ToggleGroup, ToggleGroupItem } from '@/components/ui/toggle-group';

/**
 * Bar above a drawing: view switches on the left, then the tools, zoom always at the right end. Where they
 * do not fit on one row, the tools go below.
 */
export function CanvasToolbar({
    views,
    tools,
    zoom,
}: {
    views: ReactNode;
    /** Tools of the edit mode, or actions on the drawing. */
    tools?: ReactNode;
    zoom: ReactNode;
}) {
    return (
        <div className="@container border-b bg-background p-2">
            <div className="flex flex-wrap items-start gap-2 @2xl:flex-nowrap">
                <div className="flex shrink-0 items-center gap-2">{views}</div>
                {tools && (
                    <div className="order-last flex w-full flex-wrap items-center gap-2 @2xl:order-none @2xl:w-auto @2xl:min-w-0 @2xl:flex-1">
                        <Separator
                            orientation="vertical"
                            className="mx-1 hidden data-[orientation=vertical]:h-5 @2xl:block"
                        />
                        {tools}
                    </div>
                )}
                <div className="ml-auto flex shrink-0 items-center gap-1">
                    {zoom}
                </div>
            </div>
        </div>
    );
}

/**
 * Mode switch of a drawing, at the right end of the page header. «Annulla» and «Salva» come first and only
 * when there is something to save, so that the switch never moves.
 */
export function EditModeActions({
    editing,
    dirty,
    processing,
    onModeChange,
    onSave,
}: {
    editing: boolean;
    /** False also while a tool is active: the tool has its own «Annulla». */
    dirty: boolean;
    processing: boolean;
    onModeChange: (mode: string) => void;
    onSave: () => void;
}) {
    return (
        <>
            {editing && dirty && (
                <>
                    <Button
                        variant="outline"
                        disabled={processing}
                        onClick={() => onModeChange('view')}
                    >
                        <Undo2 data-icon="inline-start" />
                        Annulla
                    </Button>
                    <SaveButton
                        type="button"
                        processing={processing}
                        onClick={onSave}
                    />
                </>
            )}
            <ToggleGroup
                type="single"
                variant="outline"
                size="lg"
                value={editing ? 'edit' : 'view'}
                onValueChange={onModeChange}
                disabled={processing}
                aria-label="Modalità"
            >
                <ToggleGroupItem value="view" className="px-3">
                    <Eye />
                    Visualizza
                </ToggleGroupItem>
                <ToggleGroupItem value="edit" className="px-3">
                    <Pencil />
                    Modifica
                </ToggleGroupItem>
            </ToggleGroup>
        </>
    );
}
