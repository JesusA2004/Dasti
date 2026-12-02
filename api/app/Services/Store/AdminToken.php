<?php

namespace App\Services\Store;

use App\Support\Js;

/**
 * Sesión del panel: token firmado con HMAC-SHA256 válido 12 h (mismo formato que Node:
 * base64url(JSON {exp}) + "." + base64url(hmac)). El secreto es STORE_ADMIN_SECRET o,
 * si falta, se deriva de STORE_ADMIN_PASSWORD (cambiar la contraseña invalida las sesiones).
 */
class AdminToken
{
    public const TTL_MS = 12 * 3600 * 1000;

    private static function b64url(string $raw): string
    {
        return rtrim(strtr(base64_encode($raw), '+/', '-_'), '=');
    }

    private static function secret(): string
    {
        $base = (string) config('store.admin_secret') ?: config('store.admin_password').'::dasti-store';

        return hash('sha256', $base, true);
    }

    private static function mac(string $payload): string
    {
        return self::b64url(hash_hmac('sha256', $payload, self::secret(), true));
    }

    public static function issue(): string
    {
        $payload = self::b64url(json_encode(['exp' => now()->getTimestampMs() + self::TTL_MS]));

        return $payload.'.'.self::mac($payload);
    }

    /** null si es válido; si no, el mensaje de error 401. */
    public static function check(string $token): ?string
    {
        $parts = explode('.', $token);
        $payload = $parts[0] ?? '';
        $mac = $parts[1] ?? '';
        if ($payload === '' || $mac === '') {
            return 'Sesión no válida.';
        }
        if (! Js::safeEquals(self::mac($payload), $mac)) {
            return 'Sesión no válida.';
        }
        $data = json_decode((string) base64_decode(strtr($payload, '-_', '+/')), true);
        if (! is_array($data) || ! isset($data['exp'])) {
            return 'Sesión no válida.';
        }
        if (now()->getTimestampMs() > $data['exp']) {
            return 'Tu sesión expiró. Vuelve a entrar.';
        }

        return null;
    }

    /** Compara la contraseña en tiempo constante (sha256 de ambas). */
    public static function passwordMatches(string $given): bool
    {
        return hash_equals(hash('sha256', (string) config('store.admin_password')), hash('sha256', $given));
    }
}
