<?php

use App\Http\Middleware\ForceJson;
use Illuminate\Auth\AuthenticationException;
use Illuminate\Foundation\Application;
use Illuminate\Foundation\Configuration\Exceptions;
use Illuminate\Foundation\Configuration\Middleware;
use Illuminate\Http\Request;
use Symfony\Component\HttpKernel\Exception\HttpExceptionInterface;
use Symfony\Component\HttpKernel\Exception\MethodNotAllowedHttpException;
use Symfony\Component\HttpKernel\Exception\NotFoundHttpException;

return Application::configure(basePath: dirname(__DIR__))
    ->withRouting(
        web: __DIR__.'/../routes/web.php',
        api: __DIR__.'/../routes/api.php',
        commands: __DIR__.'/../routes/console.php',
        health: '/up',
        // Con Apache 'Alias /api …/api/public' Laravel ya ve /api como base: usa API_PREFIX= (vacío)
        apiPrefix: (string) env('API_PREFIX', 'api'),
    )
    ->withMiddleware(function (Middleware $middleware): void {
        // Detrás de Apache / proxy inverso: confiar en X-Forwarded-* para IP real (rate limits) y HTTPS
        $middleware->trustProxies(at: env('TRUSTED_PROXIES', '*'));
        $middleware->prepend(ForceJson::class);
    })
    ->withExceptions(function (Exceptions $exceptions): void {
        // Aplicación sólo API: todos los errores se responden en JSON
        $exceptions->shouldRenderJsonWhen(fn () => true);

        // Mismo formato { ok:false, message } que el API Node para cualquier error en /api
        $exceptions->render(function (Throwable $e, Request $request) {
            if ($e instanceof AuthenticationException) {
                return response()->json(['ok' => false, 'message' => 'Inicia sesión para continuar.'], 401);
            }
            if ($e instanceof NotFoundHttpException) {
                return response()->json(['ok' => false, 'message' => 'Ruta no encontrada.'], 404);
            }
            if ($e instanceof MethodNotAllowedHttpException) {
                return response()->json(['ok' => false, 'message' => 'Método no permitido.'], 405);
            }
            if ($e instanceof HttpExceptionInterface) {
                return response()->json(['ok' => false, 'message' => $e->getMessage() ?: 'Error en la solicitud.'], $e->getStatusCode(), $e->getHeaders());
            }
            if (config('app.debug')) {
                return null; // detalle del error en desarrollo (JSON)
            }

            return response()->json(['ok' => false, 'message' => 'Ocurrió un error inesperado. Intenta de nuevo.'], 500);
        });
    })->create();
