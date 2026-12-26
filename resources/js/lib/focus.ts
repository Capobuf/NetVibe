/** Focuses the first field marked invalid in the topmost open panel, or in the page. */
export function focusFirstInvalid(): void {
    // The next frame, once the errors are rendered.
    requestAnimationFrame(() => {
        const root =
            [
                ...document.querySelectorAll(
                    '[role="dialog"][data-state="open"]',
                ),
            ].at(-1) ?? document;
        [
            ...root.querySelectorAll<HTMLElement>(
                '[aria-invalid="true"]:not(:disabled)',
            ),
        ]
            .find((field) => field.tabIndex >= 0 && field.checkVisibility())
            ?.focus();
    });
}

/** Esc reaches a panel before the search list open inside it: only the list has to close. */
export function leaveEscapeToList(event: KeyboardEvent): void {
    if (document.querySelector('[data-slot="combobox-content"][data-open]'))
        event.preventDefault();
}

/** A save can remove the element that opened the closed panel: the focus goes to the page title, not to the body. */
export function focusPageIfLost(): void {
    requestAnimationFrame(() => {
        if (document.activeElement === document.body)
            document
                .querySelector<HTMLElement>('#main-content h1')
                ?.focus({ preventScroll: true });
    });
}
