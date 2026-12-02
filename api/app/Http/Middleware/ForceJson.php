<?php

namespace App\Http\Middleware;

use Closure;
use Illuminate\Http\Request;

/** Todas las respuestas de /api son JSON (nunca páginas HTML de error). */
class ForceJson
{
    public function handle(Request $request, Closure $next)
    {
        $request->headers->set('Accept', 'application/json');

        return $next($request);
    }
}
