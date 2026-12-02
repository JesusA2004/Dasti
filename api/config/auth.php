<?php

use App\Models\Customer;

return [
    'defaults' => [
        'guard' => env('AUTH_GUARD', 'customers'),
        'passwords' => 'customers',
    ],

    'guards' => [
        // Sólo se usa como base; la API autentica con Sanctum (tokens Bearer).
        'customers' => [
            'driver' => 'session',
            'provider' => 'customers',
        ],
    ],

    'providers' => [
        'customers' => [
            'driver' => 'eloquent',
            'model' => Customer::class,
        ],
    ],

    // Los códigos de verificación / recuperación son propios (6 dígitos, 15 min, 5 intentos).
    'passwords' => [],

    'password_timeout' => 10800,
];
