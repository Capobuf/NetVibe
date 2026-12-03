<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Attributes\Hidden;
use Illuminate\Database\Eloquent\Model;

#[Fillable(['server_url', 'api_key', 'access_client_id', 'access_client_secret', 'checked_at', 'check_status', 'field_mapping'])]
#[Hidden(['api_key', 'access_client_secret'])]
class SnipeItConnection extends Model
{
    public const DEFAULT_MAPPING = [
        'ip' => 'label:IP Address [eth]', 'mac' => 'label:MAC Address [eth]',
        'name' => 'name', 'description' => null,
    ];

    protected function casts(): array
    {
        return ['api_key' => 'encrypted', 'access_client_secret' => 'encrypted', 'checked_at' => 'datetime', 'field_mapping' => 'array'];
    }

    public function mapping(): array
    {
        return $this->field_mapping ?? self::DEFAULT_MAPPING;
    }

    public function summary(): array
    {
        return [
            ...$this->only('id', 'server_url', 'access_client_id', 'checked_at', 'check_status'),
            'has_key' => true, 'has_access_secret' => $this->access_client_secret !== null,
        ];
    }
}
