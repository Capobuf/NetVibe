<?php

namespace Tests\Feature;

use App\Exceptions\UnifiException;
use App\Support\SafeHttp;
use Tests\TestCase;

class SafeHttpTest extends TestCase
{
    public function test_responses_are_not_decompressed_so_the_size_limit_counts_what_reaches_memory(): void
    {
        $options = SafeHttp::request('https://unifi.example.test', '192.0.2.1', 1000, UnifiException::class)->getOptions();

        $this->assertFalse($options['decode_content']);
    }
}
