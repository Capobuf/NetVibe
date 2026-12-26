import { ChevronDown } from 'lucide-react';
import { useId } from 'react';
import { Choice } from '@/components/hardware-editor/editor-fields';
import { Button } from '@/components/ui/button';
import {
    Collapsible,
    CollapsibleContent,
    CollapsibleTrigger,
} from '@/components/ui/collapsible';
import {
    Field,
    FieldError,
    FieldGroup,
    FieldLabel,
} from '@/components/ui/field';
import { Input } from '@/components/ui/input';
import { Slider } from '@/components/ui/slider';
import type { LabelError, LabelSettings } from '@/lib/cable-labels';

export function Millimetres({
    label,
    value,
    min,
    max,
    onChange,
}: {
    label: string;
    value: number;
    min: number;
    max: number;
    onChange: (value: number) => void;
}) {
    const id = useId();
    return (
        <Field>
            <FieldLabel htmlFor={id}>{label}</FieldLabel>
            <div className="flex items-center gap-4">
                <Slider
                    aria-label={label}
                    aria-valuetext={`${value} millimetri`}
                    value={[value]}
                    min={min}
                    max={max}
                    step={0.1}
                    onValueChange={(values) => onChange(values[0])}
                />
                <Input
                    id={id}
                    className="w-24 shrink-0"
                    type="number"
                    min={min}
                    max={max}
                    step={0.1}
                    required
                    value={value}
                    onChange={(event) => {
                        const next = event.target.valueAsNumber;
                        if (Number.isFinite(next)) onChange(next);
                    }}
                />
            </div>
        </Field>
    );
}
export function LabelPhysicalSettings({
    settings,
    errors,
    onChange,
}: {
    settings: LabelSettings;
    errors?: LabelError[];
    onChange: (settings: LabelSettings) => void;
}) {
    return (
        <FieldGroup className="gap-5">
            <Choice
                label="Profilo del cavo"
                value={settings.profile}
                choices={{ round: 'Singolo / tondo', duplex: 'Fibra duplex' }}
                onChange={(profile) =>
                    onChange({
                        ...settings,
                        profile: profile as LabelSettings['profile'],
                    })
                }
            />
            <Millimetres
                label={
                    settings.profile === 'duplex'
                        ? 'Diametro di una guaina (mm)'
                        : 'Diametro del cavo (mm)'
                }
                value={settings.diameter}
                min={0.5}
                max={30}
                onChange={(diameter) => onChange({ ...settings, diameter })}
            />
            <Millimetres
                label="Zona di avvolgimento (mm)"
                value={settings.wrap}
                min={2}
                max={160}
                onChange={(wrap) => onChange({ ...settings, wrap })}
            />
            <FieldError errors={errors} />
        </FieldGroup>
    );
}

export function LabelLengthSettings({
    settings,
    faceLength,
    errors,
    onChange,
}: {
    settings: LabelSettings;
    faceLength: number;
    errors?: LabelError[];
    onChange: (settings: LabelSettings) => void;
}) {
    return (
        <FieldGroup className="gap-5">
            <Choice
                label="Lunghezza delle facce"
                value={settings.length_mode}
                choices={{
                    auto: 'Automatica sul contenuto',
                    fixed: 'Personalizzata',
                }}
                onChange={(length_mode) =>
                    onChange({
                        ...settings,
                        length_mode:
                            length_mode as LabelSettings['length_mode'],
                        face_length: Math.min(
                            settings.max_length,
                            Math.max(8, faceLength),
                        ),
                    })
                }
            />
            <Millimetres
                label="Lunghezza di ogni faccia (mm)"
                value={
                    settings.length_mode === 'auto'
                        ? faceLength
                        : settings.face_length
                }
                min={8}
                max={settings.max_length}
                onChange={(face_length) =>
                    onChange({ ...settings, face_length, length_mode: 'fixed' })
                }
            />
            <FieldError errors={errors} />
            {settings.length_mode === 'fixed' && (
                <Choice
                    label="Se il testo non entra"
                    value={settings.fit}
                    choices={{
                        extend: 'Allunga la faccia',
                        shrink: 'Riduci il carattere (min. 2 mm)',
                        wrap: 'Vai a capo',
                    }}
                    onChange={(fit) =>
                        onChange({
                            ...settings,
                            fit: fit as LabelSettings['fit'],
                        })
                    }
                />
            )}
            <Collapsible>
                <CollapsibleTrigger asChild>
                    <Button
                        type="button"
                        variant="outline"
                        className="group w-full justify-between"
                    >
                        Limite di lunghezza
                        <ChevronDown className="group-data-[state=open]:rotate-180" />
                    </Button>
                </CollapsibleTrigger>
                <CollapsibleContent className="pt-5">
                    <Millimetres
                        label="Lunghezza massima della faccia (mm)"
                        value={settings.max_length}
                        min={8}
                        max={150}
                        onChange={(max_length) =>
                            onChange({
                                ...settings,
                                max_length,
                                face_length: Math.min(
                                    settings.face_length,
                                    max_length,
                                ),
                            })
                        }
                    />
                </CollapsibleContent>
            </Collapsible>
        </FieldGroup>
    );
}
