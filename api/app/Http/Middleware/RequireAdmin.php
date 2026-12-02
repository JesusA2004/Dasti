<?php

namespace App\Http\Middleware;

use App\Services\Store\AdminToken;
use Closure;
use Illuminate\Http\Request;

class RequireAdmin
{
    public function handle(Request $request, Closure $next)
    {
        if ((string) config('store.admin_password') === '') {
            return response()->json(['ok' => false, 'message' => 'Panel deshabilitado: define STORE_ADMIN_PASSWORD en api/.env.'], 503);
        }
        $error = AdminToken::check((string) $request->bearerToken());
        if ($error !== null) {
            return response()->json(['ok' => false, 'message' => $error], 401);
        }

        return $next($request);
    }
}
