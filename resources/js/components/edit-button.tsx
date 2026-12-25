import type { ComponentProps } from 'react';
import { Pencil } from 'lucide-react';
import { Button } from '@/components/ui/button';

/** «Modifica» of a detail page or panel; in a table row the same action is an `IconButton`. */
export function EditButton(props: ComponentProps<typeof Button>) {
    return (
        <Button type="button" variant="outline" {...props}>
            <Pencil data-icon="inline-start" />
            Modifica
        </Button>
    );
}
