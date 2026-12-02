<?php

use Illuminate\Support\Facades\Route;

// Sólo API: cualquier ruta web responde JSON.
Route::get('/', fn () => response()->json(['ok' => true, 'message' => 'API DASTI']));
