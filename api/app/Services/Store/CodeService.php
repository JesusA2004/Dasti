<?php

namespace App\Services\Store;

use App\Models\Customer;

/**
 * Códigos de 6 dígitos por correo (verificar correo / cambiar contraseña):
 * se guarda sólo el hash SHA-256, vencen en 15 minutos y admiten 5 intentos.
 */
class CodeService
{
    public const TTL_MINUTES = 15;

    public const MAX_TRIES = 5;

    private static function prefix(string $purpose): string
    {
        return $purpose === 'verify' ? 'verify_code' : 'reset_code';
    }

    public static function issue(Customer $c, string $purpose): string
    {
        $code = str_pad((string) random_int(0, 999999), 6, '0', STR_PAD_LEFT);
        $p = self::prefix($purpose);
        $c->forceFill([
            "{$p}_hash" => hash('sha256', $code),
            "{$p}_expires_at" => now()->addMinutes(self::TTL_MINUTES),
            "{$p}_tries" => 0,
        ])->save();

        return $code;
    }

    /** Revisa el código (cuenta el intento y lo guarda). */
    public static function check(Customer $c, string $purpose, mixed $code): bool
    {
        $p = self::prefix($purpose);
        $hash = $c->{"{$p}_hash"};
        $exp = $c->{"{$p}_expires_at"};
        if (! $hash || ! $exp || now()->greaterThan($exp) || $c->{"{$p}_tries"} >= self::MAX_TRIES) {
            return false;
        }
        $c->forceFill(["{$p}_tries" => $c->{"{$p}_tries"} + 1])->save();
        $given = hash('sha256', trim(is_scalar($code) ? (string) $code : ''));

        return hash_equals($hash, $given);
    }

    public static function clear(Customer $c, string $purpose): void
    {
        $p = self::prefix($purpose);
        $c->forceFill(["{$p}_hash" => null, "{$p}_expires_at" => null, "{$p}_tries" => 0]);
    }
}
