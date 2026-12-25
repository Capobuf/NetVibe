import { useId, useRef, useState, type ComponentProps } from 'react';
import {
    Combobox,
    ComboboxContent,
    ComboboxInput,
    ComboboxItem,
    ComboboxList,
} from '@/components/ui/combobox';
import { Field, FieldLabel } from '@/components/ui/field';
import InputError from '@/components/input-error';

const floorNames: Record<string, string> = {
    PT: 'Piano terra',
    P1: 'Primo piano',
    P2: 'Secondo piano',
    P3: 'Terzo piano',
    'P-1': 'Primo piano interrato',
    'P-2': 'Secondo piano interrato',
    'P-3': 'Terzo piano interrato',
};

/** Floor code: the list only suggests, any typed code is the value. */
export function FloorCombobox({
    value,
    onChange,
    codes = [],
    container,
    disabled,
    ...input
}: Omit<ComponentProps<typeof ComboboxInput>, 'value' | 'onChange'> &
    Pick<ComponentProps<typeof ComboboxContent>, 'container'> & {
        value: string;
        onChange: (code: string) => void;
        codes?: string[];
    }) {
    return (
        <Combobox
            items={[...new Set([...codes, ...Object.keys(floorNames)])]}
            // The typed text is also the selection, so closing the list keeps it.
            value={value || null}
            inputValue={value}
            onInputValueChange={(code) => onChange(code)}
            onValueChange={(code) => {
                if (code) onChange(code);
            }}
            disabled={disabled}
        >
            <ComboboxInput
                maxLength={12}
                pattern="PT|P-?[1-9][0-9]*"
                disabled={disabled}
                {...input}
            />
            <ComboboxContent
                container={container}
                className="w-auto data-empty:hidden"
            >
                <ComboboxList>
                    {(code: string) => (
                        <ComboboxItem key={code} value={code}>
                            {code}
                            <span className="text-muted-foreground">
                                {floorNames[code]}
                            </span>
                        </ComboboxItem>
                    )}
                </ComboboxList>
            </ComboboxContent>
        </Combobox>
    );
}

export function RackFloorField({
    value,
    defaultValue,
    onChange,
    disabled,
    required,
    autoFocus,
    error,
}: {
    value?: string | null;
    defaultValue?: string | null;
    onChange?: (value: string | null) => void;
    disabled?: boolean;
    required?: boolean;
    autoFocus?: boolean;
    error?: string;
}) {
    const id = useId();
    // Keep the popup inside the dialog's focus and pointer boundary.
    const container = useRef<HTMLDivElement>(null);
    const [typed, setTyped] = useState(defaultValue ?? '');
    return (
        <Field data-invalid={!!error}>
            <FieldLabel htmlFor={id}>Piano{required ? ' *' : ''}</FieldLabel>
            <div ref={container}>
                <FloorCombobox
                    id={id}
                    name="floor"
                    value={value === undefined ? typed : (value ?? '')}
                    onChange={(code) => {
                        setTyped(code);
                        onChange?.(code || null);
                    }}
                    container={container}
                    className="w-full"
                    placeholder="PT, P1, P2, P-1…"
                    disabled={disabled}
                    required={required}
                    autoFocus={autoFocus}
                    aria-invalid={!!error}
                />
            </div>
            <InputError message={error} />
        </Field>
    );
}
