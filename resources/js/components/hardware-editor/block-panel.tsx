import { Check, Grid2X2 } from 'lucide-react';
import { useId, type ComponentProps, type ReactNode } from 'react';
import { Button } from '@/components/ui/button';
import { Field, FieldGroup, FieldLabel } from '@/components/ui/field';
import { Slider } from '@/components/ui/slider';
import {
    insertableConnectors,
    rotationChoices,
    type BlockOptions,
    type ConnectorType,
} from '@/lib/hardware-editor/document';
import { counted } from '@/lib/utils';
import { ConnectorIcon } from './connector-icon';
import { Choice, NumberField } from './editor-fields';

const portCounts = [2, 4, 6, 8, 12, 16, 24, 48, 52];

/** One label for a slider and for the number field that sets the same value precisely. */
function SliderField({
    label,
    ticks,
    children,
    ...slider
}: ComponentProps<typeof Slider> & {
    label: string;
    /** Values under the track, each with its position from 0 to 1. */
    ticks: [position: number, value: number][];
    children: ReactNode;
}) {
    const id = useId();
    return (
        <Field className="gap-1.5">
            <FieldLabel id={id}>{label}</FieldLabel>
            <div className="grid grid-cols-[minmax(0,1fr)_5rem] items-start gap-4">
                <div>
                    <Slider aria-labelledby={id} className="h-10" {...slider} />
                    {/* Inset by half a thumb, so that each value sits under the thumb. */}
                    <div
                        className="relative mx-2 h-4 text-xs text-muted-foreground tabular-nums"
                        aria-hidden="true"
                    >
                        {ticks.map(([position, value]) => (
                            <span
                                key={value}
                                className="absolute -translate-x-1/2"
                                style={{ left: `${position * 100}%` }}
                            >
                                {value}
                            </span>
                        ))}
                    </div>
                </div>
                {children}
            </div>
        </Field>
    );
}

export function BlockPanel({
    options,
    onChange,
    onInsert,
    onClose,
}: {
    options: BlockOptions;
    onChange: (options: BlockOptions) => void;
    onInsert: () => void;
    onClose: () => void;
}) {
    const rows = Math.ceil(options.count / options.columns);
    const patch = (changes: Partial<BlockOptions>) =>
        onChange({ ...options, ...changes });
    const setCount = (count: number) =>
        patch({ count, columns: Math.min(options.columns, count) });
    const upperStep = portCounts.findIndex((count) => count >= options.count);
    const sliderValue =
        upperStep < 0
            ? portCounts.length - 1
            : upperStep === 0
              ? 0
              : upperStep -
                1 +
                (options.count - portCounts[upperStep - 1]) /
                    (portCounts[upperStep] - portCounts[upperStep - 1]);
    return (
        <form
            noValidate
            className="flex h-full flex-col"
            onKeyDown={(event) => {
                if (event.key === 'Escape' && !event.defaultPrevented) {
                    event.preventDefault();
                    onClose();
                }
            }}
            onSubmit={(event) => {
                event.preventDefault();
                // The field already shows its limits: the options still hold its last valid value.
                const invalid = event.currentTarget.querySelector<HTMLElement>(
                    '[type="number"][aria-invalid="true"]',
                );
                if (invalid) invalid.focus();
                else onInsert();
            }}
        >
            <h2 className="flex min-h-14 items-center gap-2 border-b px-4 py-2 text-sm font-medium">
                <Grid2X2 className="size-4" />
                Blocco porte
            </h2>
            <div className="flex-1 overflow-y-auto p-4">
                <FieldGroup>
                    <Choice
                        label="Connettore"
                        value={options.type}
                        choices={Object.fromEntries(
                            insertableConnectors.map(([key, item]) => [
                                key,
                                <span className="flex items-center gap-2">
                                    <ConnectorIcon type={key} />
                                    {item.name}
                                </span>,
                            ]),
                        )}
                        onChange={(type) =>
                            patch({ type: type as ConnectorType })
                        }
                    />
                    <SliderField
                        label="Numero di porte"
                        ticks={portCounts.map((count, index) => [
                            index / (portCounts.length - 1),
                            count,
                        ])}
                        aria-valuetext={counted(
                            options.count,
                            'porta',
                            'porte',
                        )}
                        min={0}
                        max={portCounts.length - 1}
                        step={1}
                        value={[sliderValue]}
                        onValueChange={([index]) => setCount(portCounts[index])}
                    >
                        <NumberField
                            live
                            hideLabel
                            label="Numero di porte"
                            value={options.count}
                            min={1}
                            max={96}
                            onChange={setCount}
                        />
                    </SliderField>
                    <div className="grid grid-cols-2 gap-3">
                        <NumberField
                            live
                            label="Colonne"
                            value={options.columns}
                            min={1}
                            max={options.count}
                            onChange={(columns) => patch({ columns })}
                        />
                        <NumberField
                            live
                            label="Righe"
                            value={rows}
                            min={1}
                            max={options.count}
                            onChange={(rows) =>
                                patch({
                                    columns: Math.ceil(options.count / rows),
                                })
                            }
                        />
                    </div>
                    {(
                        [
                            ['gapX', 'Spazio orizzontale'],
                            ['gapY', 'Spazio verticale'],
                        ] as const
                    ).map(([key, label]) => (
                        <SliderField
                            key={key}
                            label={label}
                            ticks={[0, 75, 150, 225, 300].map((value) => [
                                value / 300,
                                value,
                            ])}
                            min={0}
                            max={300}
                            step={0.1}
                            value={[options[key]]}
                            onValueChange={([value]) => patch({ [key]: value })}
                        >
                            <NumberField
                                live
                                hideLabel
                                label={label}
                                value={options[key]}
                                min={0}
                                max={300}
                                step={0.1}
                                onChange={(value) => patch({ [key]: value })}
                            />
                        </SliderField>
                    ))}
                    <SliderField
                        label="Scala porte %"
                        ticks={[20, 200, 400, 600, 800].map((value) => [
                            (value - 20) / 780,
                            value,
                        ])}
                        min={20}
                        max={800}
                        step={0.1}
                        value={[options.scale * 100]}
                        onValueChange={([scale]) =>
                            patch({ scale: scale / 100 })
                        }
                    >
                        <NumberField
                            live
                            hideLabel
                            label="Scala porte %"
                            value={options.scale * 100}
                            min={20}
                            max={800}
                            step={0.1}
                            onChange={(scale) => patch({ scale: scale / 100 })}
                        />
                    </SliderField>
                    <Choice
                        label="Rotazione porte"
                        value={String(options.rotation)}
                        choices={rotationChoices}
                        onChange={(rotation) =>
                            patch({ rotation: Number(rotation) })
                        }
                    />
                    <Choice
                        label="Disposizione"
                        value={options.columnFirst ? 'columns' : 'rows'}
                        choices={{ rows: 'Per righe', columns: 'Per colonne' }}
                        onChange={(value) =>
                            patch({ columnFirst: value === 'columns' })
                        }
                    />
                    <div className="grid grid-cols-2 gap-3">
                        <NumberField
                            live
                            label="Centro X"
                            value={options.x}
                            step={0.01}
                            onChange={(x) => patch({ x })}
                        />
                        <NumberField
                            live
                            label="Centro Y"
                            value={options.y}
                            step={0.01}
                            onChange={(y) => patch({ y })}
                        />
                    </div>
                </FieldGroup>
            </div>
            <div className="flex items-center justify-between gap-2 border-t p-3">
                <Button type="button" variant="outline" onClick={onClose}>
                    Annulla
                </Button>
                <Button type="submit">
                    <Check />
                    Inserisci {counted(options.count, 'porta', 'porte')}
                </Button>
            </div>
        </form>
    );
}
