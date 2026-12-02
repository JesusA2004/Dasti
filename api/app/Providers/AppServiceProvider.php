<?php

namespace App\Providers;

use Illuminate\Cache\RateLimiting\Limit;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\RateLimiter;
use Illuminate\Support\ServiceProvider;

class AppServiceProvider extends ServiceProvider
{
    public function register(): void {}

    public function boot(): void
    {
        $this->configureRateLimits();
    }

    /** Límites equivalentes a los de express-rate-limit del API Node (por IP). */
    private function configureRateLimits(): void
    {
        $limit = function (string $name, int $minutes, int $max, string $message) {
            RateLimiter::for($name, fn (Request $request) => Limit::perMinutes($minutes, $max)
                ->by($request->ip())
                ->response(fn ($req, array $headers) => response()->json(['ok' => false, 'message' => $message], 429, $headers)));
        };

        $limit('contact', 15, 10, 'Demasiadas solicitudes. Intenta más tarde.');
        $limit('store-public', 1, 60, 'Demasiadas solicitudes. Espera un momento.');
        $limit('store-checkout', 15, 15, 'Demasiados intentos. Espera unos minutos.');
        $limit('store-admin-login', 15, 8, 'Demasiados intentos de acceso. Espera 15 minutos.');
        $limit('store-track', 15, 20, 'Demasiadas consultas. Espera unos minutos.');
        $limit('store-auth', 15, 20, 'Demasiados intentos. Espera unos minutos.');
        $limit('store-code', 60, 6, 'Ya enviamos varios códigos. Intenta más tarde.');
    }
}
