<?php

namespace App\Http\Middleware;

use App\Models\Customer;
use Closure;
use Illuminate\Http\Request;

/** Exige sesión de cliente (token Sanctum Bearer). */
class RequireCustomer
{
    public function handle(Request $request, Closure $next)
    {
        $c = auth('sanctum')->user();
        if (! $c instanceof Customer) {
            return response()->json(['ok' => false, 'message' => 'Inicia sesión para continuar.'], 401);
        }
        $request->attributes->set('customer', $c);

        return $next($request);
    }
}
