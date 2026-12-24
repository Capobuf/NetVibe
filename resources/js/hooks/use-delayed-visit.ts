import { useEffect, useRef } from 'react';

/**
 * Runs a server visit now or after a pause. A newer visit replaces the one still waiting,
 * so typing sends a single search and a click on a heading is never overwritten by it.
 */
export function useDelayedVisit() {
    const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
    useEffect(() => () => clearTimeout(timer.current), []);

    return (visit: () => void, delay = 0) => {
        clearTimeout(timer.current);
        if (delay) timer.current = setTimeout(visit, delay);
        else visit();
    };
}
