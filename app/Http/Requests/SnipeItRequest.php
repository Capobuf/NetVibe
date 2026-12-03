<?php

namespace App\Http\Requests;

use App\Exceptions\SnipeItException;
use App\Support\SnipeItClient;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\ValidationException;

class SnipeItRequest extends FormRequest
{
    public function rules(): array
    {
        return [
            'use_global' => ['required', 'boolean'],
            'server_url' => ['nullable', 'string', 'max:2048'],
            'api_key' => ['nullable', 'string', 'max:8192', 'regex:/\A[\x21-\x7E]+\z/'],
            // Optional Cloudflare Access service token; both values travel as HTTP headers.
            'access_client_id' => ['nullable', 'string', 'max:255', 'regex:/\A[\x21-\x7E]+\z/'],
            'access_client_secret' => ['nullable', 'string', 'max:1024', 'regex:/\A[\x21-\x7E]+\z/'],
            'revision' => ['required', 'integer', 'min:0'],
            'global_revision' => ['required', 'integer', 'min:0'],
            // Required when the URL of a saved connection changes: same installation or a new one.
            'installation' => ['nullable', 'in:same,replace'],
            // Explicit consent to send the saved credentials (API key, service token secret) to a changed URL of the same installation.
            'reuse_key' => ['sometimes', 'boolean'],
        ];
    }

    public function connectionData(): array
    {
        $data = $this->validated();
        if ($this->route('company') && $data['use_global']) {
            return $data;
        }
        try {
            $data['server_url'] = SnipeItClient::normalizeUrl($data['server_url'] ?? '');
        } catch (SnipeItException) {
            throw ValidationException::withMessages(['server_url' => 'Inserisci l’URL HTTPS dell’installazione, senza /api/v1, credenziali, parametri o frammenti.']);
        }

        return $data;
    }

    public function attributes(): array
    {
        return ['api_key' => 'API key', 'server_url' => 'URL server', 'access_client_id' => 'Client ID', 'access_client_secret' => 'Client Secret'];
    }
}
