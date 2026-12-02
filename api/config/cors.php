<?php

$origins = array_values(array_filter(array_unique(array_merge(
    ['http://localhost:5180', 'http://localhost:5173', 'http://127.0.0.1:5180', 'http://127.0.0.1:5173'],
    array_map('trim', explode(',', (string) env('FRONTEND_ORIGIN', ''))),
))));

return [
    'paths' => ['*'], // aplicación sólo API (funciona con o sin prefijo /api)
    'allowed_methods' => ['GET', 'POST', 'PUT', 'PATCH', 'OPTIONS'],
    'allowed_origins' => $origins,
    'allowed_origins_patterns' => [],
    'allowed_headers' => ['Content-Type', 'Authorization', 'Accept', 'X-Requested-With'],
    'exposed_headers' => ['RateLimit-Limit', 'RateLimit-Remaining', 'Retry-After'],
    'max_age' => 600,
    'supports_credentials' => false,
];
