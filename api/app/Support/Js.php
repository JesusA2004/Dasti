<?php

namespace App\Support;

use Carbon\CarbonInterface;
use Illuminate\Support\Carbon;

/**
 * Utilidades que replican la semántica de JavaScript del API Node original
 * (Number(), String.trim/slice, toISOString, toLocaleString es-MX…), para que
 * las respuestas sean idénticas.
 */
final class Js
{
    /** Marca un valor ausente (equivalente a `undefined`). */
    public const UNDEFINED = "\0__undefined__";

    /** `clean(v, max)`: sólo strings, sin < >, recortado y limitado. */
    public static function clean(mixed $v, int $max = 200): string
    {
        if (! is_string($v)) {
            return '';
        }
        $s = self::trim(str_replace(['<', '>'], '', $v));

        return mb_substr($s, 0, $max);
    }

    public static function trim(string $s): string
    {
        return preg_replace('/^[\s\x{FEFF}\x{A0}]+|[\s\x{FEFF}\x{A0}]+$/u', '', $s) ?? trim($s);
    }

    public static function isEmail(string $v): bool
    {
        return (bool) preg_match('/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/u', $v);
    }

    /** Lee una ruta 'a.b.c' de un arreglo; devuelve UNDEFINED si no existe. */
    public static function get(mixed $arr, string $path): mixed
    {
        $cur = $arr;
        foreach (explode('.', $path) as $k) {
            if (! is_array($cur) || ! array_key_exists($k, $cur)) {
                return self::UNDEFINED;
            }
            $cur = $cur[$k];
        }

        return $cur;
    }

    /** `v ?? fallback` de JS (null o ausente). */
    public static function coalesce(mixed $v, mixed $fallback): mixed
    {
        return ($v === null || $v === self::UNDEFINED) ? $fallback : $v;
    }

    /** `Number(v)` de JS. Devuelve NAN cuando JS devolvería NaN. */
    public static function number(mixed $v): float
    {
        if ($v === self::UNDEFINED) {
            return NAN;
        }
        if ($v === null || $v === false) {
            return 0.0;
        }
        if ($v === true) {
            return 1.0;
        }
        if (is_int($v) || is_float($v)) {
            return (float) $v;
        }
        if (is_string($v)) {
            $t = self::trim($v);
            if ($t === '') {
                return 0.0;
            }
            if (preg_match('/^[+-]?(\d+\.?\d*|\.\d+)([eE][+-]?\d+)?$/', $t)) {
                return (float) $t;
            }
            if (preg_match('/^0[xX][0-9a-fA-F]+$/', $t)) {
                return (float) hexdec($t);
            }
            if (preg_match('/^[+-]?Infinity$/', $t)) {
                return str_starts_with($t, '-') ? -INF : INF;
            }

            return NAN;
        }
        if (is_array($v)) {
            if (count($v) === 0) {
                return 0.0;
            }
            if (count($v) === 1 && array_is_list($v)) {
                return self::number($v[0] ?? null);
            }
        }

        return NAN;
    }

    /** `Number.isFinite(v)`: sólo números reales (no strings). */
    public static function isFiniteNumber(mixed $v): bool
    {
        return (is_int($v) || is_float($v)) && is_finite((float) $v);
    }

    /** `Math.round((n + EPSILON) * 100) / 100` */
    public static function round2(float $n): float
    {
        return round($n, 2);
    }

    /** Número limpio para JSON: entero si no tiene decimales. */
    public static function num(float|int $n): int|float
    {
        $f = (float) $n;

        return (floor($f) === $f && abs($f) < PHP_INT_MAX) ? (int) $f : $f;
    }

    /** `new Date().toISOString()` */
    public static function nowIso(): string
    {
        return self::iso(Carbon::now());
    }

    public static function iso(?CarbonInterface $d): ?string
    {
        return $d ? $d->copy()->utc()->format('Y-m-d\TH:i:s.v\Z') : null;
    }

    /** Convierte un ISO (o null) a Carbon en la zona de la app para guardarlo en BD. */
    public static function parseIso(mixed $v): ?Carbon
    {
        if (! is_string($v) || $v === '') {
            return null;
        }
        try {
            return Carbon::parse($v)->setTimezone(config('app.timezone'));
        } catch (\Throwable) {
            return null;
        }
    }

    /** `$1,234.50` (toLocaleString es-MX con 2 decimales). */
    public static function money(float|int $n): string
    {
        return '$'.number_format((float) $n, 2, '.', ',');
    }

    /** `n.toLocaleString('es-MX')` (hasta 3 decimales, sin ceros sobrantes). */
    public static function localeNumber(float|int $n): string
    {
        $s = number_format((float) $n, 3, '.', ',');

        return rtrim(rtrim($s, '0'), '.');
    }

    /** Fecha legible en Ciudad de México (ICU, como toLocaleString es-MX). */
    public static function mxDate(?string $iso, int $dateStyle = \IntlDateFormatter::LONG): string
    {
        $d = $iso ? Carbon::parse($iso) : Carbon::now();
        $f = new \IntlDateFormatter('es_MX', $dateStyle, \IntlDateFormatter::SHORT, 'America/Mexico_City');

        return (string) $f->format($d->getTimestamp());
    }

    /** Primer nombre (`name.split(' ')[0]`). */
    public static function firstName(string $name): string
    {
        return explode(' ', $name)[0];
    }

    /** Comparación de strings en tiempo constante. */
    public static function safeEquals(string $a, string $b): bool
    {
        return strlen($a) === strlen($b) && hash_equals($a, $b);
    }
}
