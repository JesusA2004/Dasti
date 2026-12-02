<?php

namespace App\Http\Middleware;

use Closure;
use Illuminate\Http\Request;

class NoStore
{
    public function handle(Request $request, Closure $next)
    {
        $res = $next($request);
        $res->headers->set('Cache-Control', 'no-store');

        return $res;
    }
}
