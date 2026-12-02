<?php

namespace App\Http\Middleware;

use Closure;
use Illuminate\Http\Request;

/** Límite de tamaño del cuerpo en KB (express.json({ limit })). */
class BodyLimit
{
    public function handle(Request $request, Closure $next, string $kb = '200')
    {
        $len = (int) $request->header('Content-Length', strlen((string) $request->getContent()));
        if ($len > (int) $kb * 1024) {
            return response()->json(['ok' => false, 'message' => 'La solicitud es demasiado grande.'], 413);
        }

        return $next($request);
    }
}
