<?php

namespace App\Exceptions;

use Illuminate\Contracts\Debug\ShouldntReport;
use RuntimeException;

class SnipeItException extends RuntimeException implements ShouldntReport
{
    public function __construct(public readonly string $status)
    {
        parent::__construct(self::messageFor($status));
    }

    public static function messageFor(string $status): string
    {
        return match ($status) {
            'ok' => 'Accesso ad aziende e hardware verificato.',
            'unauthorized' => 'API key non valida o scaduta (401).',
            'forbidden' => 'Permessi insufficienti (403). Verifica l’utente del token in Snipe-IT.',
            'rate_limit' => 'Limite di richieste raggiunto (429). Attendi e riprova.',
            'network' => 'Server non raggiungibile. Verifica URL, DNS e firewall.',
            'timeout' => 'Il server non ha risposto in tempo. Riprova quando è raggiungibile.',
            'tls' => 'Certificato HTTPS non verificabile. Controlla nome, scadenza e catena del certificato.',
            'html' => 'Il server ha restituito una pagina web anziché le API Snipe-IT. Verifica l’URL dell’installazione.',
            'api_error' => 'Snipe-IT ha restituito un errore applicativo. Verifica credenziali e permessi.',
            'access' => 'Cloudflare Access ha bloccato la richiesta prima di Snipe-IT. Configura un service token in Avanzate o consenti l’IP del server NetVibe.',
            'access_token' => 'Cloudflare Access ha rifiutato il service token. Controlla Client ID e Client Secret e che l’applicazione Access abbia una policy «Service Auth» che includa il token.',
            'blocked' => 'Richiesta bloccata da un firewall o proxy (ad es. Cloudflare) prima di Snipe-IT. Consenti al server NetVibe l’accesso alle API.',
            'redirect' => 'Il server richiede un reindirizzamento. Inserisci l’URL HTTPS finale dell’installazione.',
            'unsafe_url' => 'Destinazione non consentita. Usa un server HTTPS, senza credenziali, parametri o frammenti nell’URL.',
            'limit' => 'Risposta troppo grande o elenco incompleto. Riduci le aziende visibili al token e riprova.',
            'missing_company' => 'Le aziende Snipe-IT già associate non sono tutte visibili con questo URL e questa API key.',
            'http_error' => 'Il server ha restituito un errore HTTP. Verifica URL e servizio Snipe-IT.',
            default => 'Risposta Snipe-IT non valida o in formato inatteso.',
        };
    }
}
