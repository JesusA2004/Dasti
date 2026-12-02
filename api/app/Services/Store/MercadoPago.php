<?php

namespace App\Services\Store;

use Illuminate\Support\Facades\Http;
use RuntimeException;

/** Cliente mínimo de la API de Mercado Pago (Checkout Pro + consulta de pagos). */
class MercadoPago
{
    public static function configured(): bool
    {
        return (string) config('store.mp_access_token') !== '';
    }

    /** Llama a MP y devuelve el JSON; lanza RuntimeException si falla. */
    public static function request(string $method, string $path, ?array $body = null, array $headers = []): array
    {
        $token = (string) config('store.mp_access_token');
        if ($token === '') {
            throw new RuntimeException('MP_NOT_CONFIGURED');
        }
        $req = Http::withToken($token)->acceptJson()->asJson()->timeout(15)->withHeaders($headers);
        $res = $body !== null
            ? $req->send($method, config('store.mp_api').$path, ['json' => $body])
            : $req->send($method, config('store.mp_api').$path);
        $json = $res->json();
        if (! $res->successful()) {
            throw new RuntimeException('MP '.$res->status().': '.(is_array($json) ? ($json['message'] ?? 'error') : 'error'));
        }

        return is_array($json) ? $json : [];
    }

    public static function createPreference(array $pref, string $idempotencyKey): array
    {
        return self::request('POST', '/checkout/preferences', $pref, ['X-Idempotency-Key' => $idempotencyKey]);
    }

    public static function getPayment(string $id): array
    {
        return self::request('GET', '/v1/payments/'.rawurlencode($id));
    }

    public static function latestPaymentFor(string $orderId): ?array
    {
        $found = self::request('GET', '/v1/payments/search?external_reference='.rawurlencode($orderId).'&sort=date_created&criteria=desc&limit=1');

        return $found['results'][0] ?? null;
    }
}
