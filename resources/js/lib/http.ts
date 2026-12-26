import {
    HttpCancelledError,
    HttpNetworkError,
    HttpResponseError,
} from '@inertiajs/core';
import { http } from '@inertiajs/react';

type ErrorBody = { errors?: Record<string, string[]> };

export type RequestFailure = { message: string; reload: boolean };

/**
 * Explains a `useHttp` request that failed without validation errors (those resolve
 * with no result and land on their fields); null when the request was cancelled.
 */
export function requestFailure(error: unknown): RequestFailure | null {
    if (error instanceof HttpCancelledError) return null;
    if (error instanceof HttpResponseError && error.response.status === 419) {
        return {
            message:
                'La sessione è scaduta. Ricarica la pagina per continuare.',
            reload: true,
        };
    }

    return {
        message:
            error instanceof HttpNetworkError
                ? 'NetVibe non è raggiungibile. Controlla la connessione di rete e riprova.'
                : 'NetVibe non ha completato la richiesta. Riprova tra qualche istante.',
        reload: false,
    };
}

/**
 * Text of a failed request for the user. Only plain errors are thrown by the app with a message of its own:
 * those of the browser («Failed to fetch») and of the HTTP client are technical and in English.
 */
export function errorMessage(error: unknown, fallback: string): string {
    return error instanceof Error && error.name === 'Error'
        ? error.message
        : fallback;
}

// Inertia's HTTP client adds Laravel's XSRF header to same-origin requests.
export async function postJson<T>(
    url: string,
    data: unknown,
    signal?: AbortSignal,
): Promise<{ ok: true; data: T | null } | { ok: false; data: ErrorBody | null }> {
    try {
        const response = await http.getClient().request({
            method: 'post',
            url,
            data,
            // Ignored for FormData, which sets its own multipart boundary.
            headers: {
                Accept: 'application/json',
                'Content-Type': 'application/json',
            },
            signal,
        });
        return { ok: true, data: parse(response.data) };
    } catch (error) {
        if (!(error instanceof HttpResponseError)) throw error;
        return { ok: false, data: parse(error.response.data) };
    }
}

function parse(text: string) {
    try {
        return JSON.parse(text);
    } catch {
        return null;
    }
}
