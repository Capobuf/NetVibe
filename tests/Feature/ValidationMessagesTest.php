<?php

namespace Tests\Feature;

use Illuminate\Support\Facades\Validator;
use Illuminate\Validation\Rule;
use Tests\TestCase;

class ValidationMessagesTest extends TestCase
{
    /** A rule without its Italian message shows its key («validation.mac_address») next to the field. */
    public function test_every_rule_used_by_the_forms_has_an_italian_message(): void
    {
        $failures = [
            'accepted' => [null, ['accepted']],
            'array' => ['x', ['array']],
            'array_keys' => [['b' => 1], ['array:a']],
            'between' => [9, ['integer', 'between:1,2']],
            'boolean' => ['x', ['boolean']],
            'gt' => [0, ['numeric', 'gt:0']],
            'integer' => ['x', ['integer']],
            'ipv4' => ['x', ['ipv4']],
            'list' => [['a' => 1], ['list']],
            'lte' => [9, ['numeric', 'lte:2']],
            'mac_address' => ['x', ['mac_address']],
            'max_array' => [[1, 2], ['array', 'max:1']],
            'max_numeric' => [9, ['numeric', 'max:2']],
            'max_string' => ['xyz', ['string', 'max:2']],
            'min_array' => [[1], ['array', 'min:2']],
            'min_numeric' => [1, ['numeric', 'min:2']],
            'min_string' => ['x', ['string', 'min:2']],
            'not_in' => ['x', ['not_in:x']],
            'not_regex' => ['x', ['not_regex:/x/']],
            'numeric' => ['x', ['numeric']],
            'prohibited' => ['x', ['prohibited']],
            'prohibited_if' => ['x', ['prohibited_if:integer,x']],
            'prohibits' => ['x', ['prohibits:integer']],
            'regex' => ['x', ['regex:/y/']],
            'required' => ['', ['required']],
            'required_if' => ['', ['required_if:integer,x']],
            'required_with' => ['', ['required_with:integer']],
            'required_without' => ['', ['required_without:missing']],
            'required_without_all' => ['', ['required_without_all:missing']],
            'rule_in' => ['x', [Rule::in(['y'])]],
            'size' => ['x', ['string', 'size:2']],
            'string' => [1, ['string']],
            'url' => ['x', ['url']],
            'uuid' => ['x', ['uuid']],
            'items' => [['x', 'x'], ['array']],
            'items.*' => [null, ['distinct']],
        ];
        $data = array_map(fn ($failure) => $failure[0], $failures);
        unset($data['items.*']);

        $errors = Validator::make($data, [...array_map(fn ($failure) => $failure[1], $failures), 'missing' => ['present']])->errors();

        $this->assertSame([], array_values(array_filter($errors->all(), fn ($message) => str_contains($message, 'validation.'))));
        $this->assertCount(count($failures) + 1, $errors->keys(), 'Every rule above has to fail: '.implode(', ', $errors->keys()));
    }
}
