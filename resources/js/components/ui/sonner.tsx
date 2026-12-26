import { useFlashToast } from '@/hooks/use-flash-toast';
import { useAppearance } from '@/hooks/use-appearance';
import { useInvalidFocus } from '@/hooks/use-invalid-focus';
import { Toaster as Sonner, type ToasterProps } from 'sonner';

function Toaster({ ...props }: ToasterProps) {
    const { appearance } = useAppearance();

    useFlashToast();
    useInvalidFocus();

    return (
        <Sonner
            theme={appearance}
            className="toaster group"
            // Panel and dialog actions are at the bottom, page actions at the top right. On a phone the sides
            // stay free for the menu button and for the panel's close button.
            position="top-center"
            mobileOffset={{ top: 16, left: 64, right: 64 }}
            style={
                {
                    '--normal-bg': 'var(--popover)',
                    '--normal-text': 'var(--popover-foreground)',
                    '--normal-border': 'var(--border)',
                } as React.CSSProperties
            }
            {...props}
        />
    );
}

export { Toaster };
