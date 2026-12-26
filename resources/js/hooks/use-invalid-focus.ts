import { router } from '@inertiajs/react';
import { useEffect, useRef, useState } from 'react';
import { focusFirstInvalid } from '@/lib/focus';

/**
 * Forms are `noValidate`: each field shows the message of the server instead of the browser's bubble.
 * After a rejected save the focus goes to the first invalid field, in every form.
 */
export function useInvalidFocus(): void {
    const rejected = useRef(false);
    const [rejections, setRejections] = useState(0);
    useEffect(() => {
        const stopError = router.on('error', () => {
            rejected.current = true;
        });
        // Fields are disabled until the request ends: this update renders together with the one that enables them.
        const stopFinish = router.on('finish', () => {
            if (!rejected.current) return;
            rejected.current = false;
            setRejections((count) => count + 1);
        });
        return () => {
            stopError();
            stopFinish();
        };
    }, []);
    useEffect(() => {
        if (rejections) focusFirstInvalid();
    }, [rejections]);
}
