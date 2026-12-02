<?php

use App\Http\Controllers\ContactController;
use App\Http\Controllers\Store\AccountController;
use App\Http\Controllers\Store\AdminController;
use App\Http\Controllers\Store\StoreController;
use App\Http\Middleware\BodyLimit;
use App\Http\Middleware\NoStore;
use App\Http\Middleware\RequireAdmin;
use App\Http\Middleware\RequireCustomer;
use Illuminate\Support\Facades\Route;

/*
 * API DASTI. Mismos contratos HTTP que el API Node (server/server.js y server/store/*).
 * Prefijo /api (bootstrap/app.php).
 */

// Formulario de contacto
Route::post('/contact', ContactController::class)->middleware([BodyLimit::class.':10', 'throttle:contact']);

// Tienda en línea
Route::prefix('store')->middleware(BodyLimit::class.':200')->group(function () {
    // Público
    Route::get('/config', [StoreController::class, 'config'])->middleware('throttle:store-public');
    Route::post('/quote', [StoreController::class, 'quote'])->middleware('throttle:store-public');
    Route::post('/checkout', [StoreController::class, 'checkout'])->middleware('throttle:store-checkout');
    Route::get('/orders/{id}', [StoreController::class, 'order'])->middleware('throttle:store-public');
    Route::post('/track', [StoreController::class, 'track'])->middleware('throttle:store-track');
    Route::post('/webhook', [StoreController::class, 'webhook']);

    // Mi cuenta
    Route::prefix('account')->group(function () {
        Route::post('/register', [AccountController::class, 'register'])->middleware('throttle:store-auth');
        Route::post('/login', [AccountController::class, 'login'])->middleware('throttle:store-auth');
        Route::post('/password/forgot', [AccountController::class, 'forgot'])->middleware('throttle:store-code');
        Route::post('/password/reset', [AccountController::class, 'reset'])->middleware('throttle:store-auth');

        Route::get('/me', [AccountController::class, 'me'])->middleware([RequireCustomer::class, NoStore::class]);
        Route::put('/me', [AccountController::class, 'updateMe'])->middleware(RequireCustomer::class);
        Route::post('/verify/send', [AccountController::class, 'sendVerify'])->middleware(['throttle:store-code', RequireCustomer::class]);
        Route::post('/verify', [AccountController::class, 'verify'])->middleware(['throttle:store-auth', RequireCustomer::class]);
        Route::get('/orders', [AccountController::class, 'orders'])->middleware(RequireCustomer::class);
    });

    // Panel de administración
    Route::prefix('admin')->group(function () {
        Route::post('/login', [AdminController::class, 'login'])->middleware('throttle:store-admin-login');
        Route::middleware(RequireAdmin::class)->group(function () {
            Route::get('/config', [AdminController::class, 'config']);
            Route::put('/config', [AdminController::class, 'saveConfig']);
            Route::get('/orders', [AdminController::class, 'orders']);
            Route::patch('/orders/{id}/fulfillment', [AdminController::class, 'fulfillment']);
            Route::get('/customers', [AdminController::class, 'customers']);
        });
    });
});

// Cualquier otra ruta /api → 404 JSON
Route::fallback(fn () => response()->json(['ok' => false, 'message' => 'Ruta no encontrada.'], 404));
