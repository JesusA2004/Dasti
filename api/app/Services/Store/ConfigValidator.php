<?php

namespace App\Services\Store;

use App\Exceptions\StoreError;
use App\Support\Js;

/**
 * Validación estricta de la configuración enviada desde el panel
 * (port de server/store/validate.js). Devuelve una copia saneada o lanza
 * StoreError con el mismo mensaje legible.
 */
class ConfigValidator
{
    private static function str(mixed $v, int $max = 200): string
    {
        return Js::clean($v, $max);
    }

    private static function bool(mixed $v): bool
    {
        return $v === true;
    }

    private static function fmt(float|int $n): string
    {
        // Como JS al interpolar números: 1e7 → 10000000, 0.1 → 0.1
        return (string) Js::num($n);
    }

    private static function num(mixed $v, float|int $min = 0, float|int $max = 1e7, string $label = 'valor'): int|float
    {
        $n = Js::number($v);
        if (! is_finite($n) || $n < $min || $n > $max) {
            throw new StoreError("{$label}: debe ser un número entre ".self::fmt($min).' y '.self::fmt($max).'.');
        }

        return Js::num(round($n * 100) / 100);
    }

    private static function int(mixed $v, float|int $min, float|int $max, string $label): int
    {
        $n = self::num($v, $min, $max, $label);

        return (int) ($n < 0 ? ceil($n) : floor($n));
    }

    private static function slug(mixed $v, string $label): string
    {
        $s = self::str($v, 60);
        if (! preg_match('/^[a-z0-9][a-z0-9-]*$/', $s)) {
            throw new StoreError("{$label}: usa sólo minúsculas, números y guiones.");
        }

        return $s;
    }

    private static function arr(mixed $v): array
    {
        return is_array($v) && array_is_list($v) ? $v : [];
    }

    private static function obj(mixed $v): array
    {
        return is_array($v) ? $v : [];
    }

    public static function validate(mixed $input, ?array $previous): array
    {
        if (! is_array($input)) {
            throw new StoreError('Configuración inválida.');
        }
        $mp = self::obj(Js::get($input, 'payments.mercadoPago'));
        $sh = self::obj($input['shipping'] ?? null);

        $products = [];
        foreach (array_slice(self::arr($input['products'] ?? null), 0, 100) as $i => $p) {
            $p = self::obj($p);
            $label = 'Producto '.($i + 1);
            $variants = [];
            foreach (array_slice(self::arr($p['variants'] ?? null), 0, 10) as $j => $v) {
                $v = self::obj($v);
                $variants[] = [
                    'id' => self::slug($v['id'] ?? null, "{$label}, opción ".($j + 1).' (id)'),
                    'label' => self::str($v['label'] ?? null, 80) ?: 'Opción '.($j + 1),
                    'price' => self::num(Js::get($v, 'price'), 1, 500000, "{$label}, precio de opción ".($j + 1)),
                ];
            }
            if (count($variants) === 0) {
                throw new StoreError("{$label}: agrega al menos un precio.");
            }
            $image = $p['image'] ?? '';
            $products[] = [
                'id' => self::slug($p['id'] ?? null, "{$label} (id)"),
                'category' => self::str($p['category'] ?? null, 60) ?: 'General',
                'name' => self::str($p['name'] ?? null, 100) ?: $label,
                'summary' => self::str($p['summary'] ?? null, 300),
                'includes' => array_slice(array_values(array_filter(array_map(fn ($x) => self::str($x, 120), self::arr($p['includes'] ?? null)), fn ($x) => $x !== '')), 0, 12),
                'image' => is_string($image) && preg_match('/^\/img\/[\w\/.-]+$/', $image) ? $image : null,
                'active' => self::bool($p['active'] ?? null),
                'sellOnline' => self::bool($p['sellOnline'] ?? null),
                'maxQty' => self::int(Js::coalesce(Js::get($p, 'maxQty'), 10), 1, 999, "{$label}, cantidad máxima"),
                'variants' => $variants,
            ];
        }
        $ids = array_column($products, 'id');
        if (count(array_unique($ids)) !== count($products)) {
            throw new StoreError('Hay productos con el mismo id.');
        }

        $tiers = [];
        foreach (array_slice(self::arr($sh['tiers'] ?? null), 0, 20) as $i => $t) {
            $t = self::obj($t);
            $n = $i + 1;
            $tiers[] = [
                'upToKm' => self::num(Js::get($t, 'upToKm'), 0.1, 2000, "Rango {$n}, km"),
                'cost' => self::num(Js::get($t, 'cost'), 0, 100000, "Rango {$n}, costo"),
                'label' => self::str($t['label'] ?? null, 60),
            ];
        }
        usort($tiers, fn ($a, $b) => $a['upToKm'] <=> $b['upToKm']);

        $zones = [];
        foreach (array_slice(self::arr($sh['zones'] ?? null), 0, 80) as $i => $z) {
            $z = self::obj($z);
            $n = $i + 1;
            $zones[] = [
                'id' => self::slug($z['id'] ?? null, "Zona {$n} (id)"),
                'name' => self::str($z['name'] ?? null, 60) ?: "Zona {$n}",
                'lat' => self::num(Js::get($z, 'lat'), -90, 90, "Zona {$n}, latitud"),
                'lng' => self::num(Js::get($z, 'lng'), -180, 180, "Zona {$n}, longitud"),
            ];
        }

        $dateOrEmpty = function (mixed $v, string $label): string {
            $d = self::str($v, 10);
            if ($d !== '' && ! preg_match('/^\d{4}-\d{2}-\d{2}$/', $d)) {
                throw new StoreError("{$label}: usa el formato AAAA-MM-DD.");
            }

            return $d;
        };

        $coupons = [];
        foreach (array_slice(self::arr($input['coupons'] ?? null), 0, 200) as $i => $c) {
            $c = self::obj($c);
            $label = 'Cupón '.($i + 1);
            $code = preg_replace('/\s+/u', '', mb_strtoupper(self::str($c['code'] ?? null, 24)));
            if (! preg_match('/^[A-Z0-9][A-Z0-9-]{2,23}$/', $code)) {
                throw new StoreError("{$label}: el código usa de 3 a 24 letras, números o guiones.");
            }
            $type = ($c['type'] ?? null) === 'fixed' ? 'fixed' : 'percent';
            $value = $type === 'percent'
                ? self::num(Js::get($c, 'value'), 1, 90, "{$code}, porcentaje")
                : self::num(Js::get($c, 'value'), 1, 100000, "{$code}, monto");
            $startsAt = $dateOrEmpty($c['startsAt'] ?? null, "{$code}, inicio");
            $endsAt = $dateOrEmpty($c['endsAt'] ?? null, "{$code}, fin");
            if ($startsAt !== '' && $endsAt !== '' && $endsAt < $startsAt) {
                throw new StoreError("{$code}: la fecha de fin es anterior a la de inicio.");
            }
            $coupons[] = [
                'code' => $code,
                'label' => self::str($c['label'] ?? null, 80) ?: ($type === 'percent' ? "{$value}% de descuento" : "\${$value} de descuento"),
                'type' => $type,
                'value' => $value,
                'auto' => self::bool($c['auto'] ?? null),
                'minSubtotal' => self::num(Js::coalesce(Js::get($c, 'minSubtotal'), 0), 0, 1e6, "{$code}, compra mínima"),
                'productIds' => array_slice(array_values(array_filter(self::arr($c['productIds'] ?? null), fn ($id) => in_array($id, $ids, true))), 0, 100),
                'startsAt' => $startsAt,
                'endsAt' => $endsAt,
                'maxUses' => self::int(Js::coalesce(Js::get($c, 'maxUses'), 0), 0, 1e6, "{$code}, usos totales"),
                'perCustomer' => self::int(Js::coalesce(Js::get($c, 'perCustomer'), 0), 0, 1000, "{$code}, usos por cliente"),
                'accountOnly' => self::bool($c['accountOnly'] ?? null),
                'firstOrderOnly' => self::bool($c['firstOrderOnly'] ?? null),
                'active' => self::bool($c['active'] ?? null),
            ];
        }
        if (count(array_unique(array_column($coupons, 'code'))) !== count($coupons)) {
            throw new StoreError('Hay cupones con el mismo código.');
        }

        $percent = self::num(Js::get($mp, 'percent'), 0, 30, 'Comisión %');
        $ivaPct = self::num(Js::get($mp, 'ivaPct'), 0, 30, 'IVA sobre comisión');
        if (($percent / 100) * (1 + $ivaPct / 100) >= 0.5) {
            throw new StoreError('La comisión es demasiado alta.');
        }

        $store = self::obj($input['store'] ?? null);
        $origin = self::obj($sh['origin'] ?? null);
        $pickup = self::obj($sh['pickup'] ?? null);
        $delivery = self::obj($sh['delivery'] ?? null);
        $national = self::obj($sh['national'] ?? null);

        return [
            'version' => ($previous['version'] ?? null) ?: 1,
            'updatedAt' => $previous['updatedAt'] ?? null,
            'store' => ['enabled' => self::bool($store['enabled'] ?? null), 'notice' => self::str($store['notice'] ?? null, 300)],
            'payments' => [
                'mercadoPago' => [
                    'enabled' => self::bool($mp['enabled'] ?? null),
                    'percent' => $percent,
                    'fixed' => self::num(Js::get($mp, 'fixed'), 0, 100, 'Cargo fijo'),
                    'ivaPct' => $ivaPct,
                    'passToCustomer' => false, // precios finales: la comisión la absorbe DASTI
                    'maxInstallments' => self::int(Js::coalesce(Js::get($mp, 'maxInstallments'), 1), 1, 24, 'Meses'),
                    'statementDescriptor' => self::str($mp['statementDescriptor'] ?? null, 22) ?: 'DASTI',
                ],
            ],
            'shipping' => [
                'origin' => [
                    'lat' => self::num(Js::get($origin, 'lat'), -90, 90, 'Latitud de origen'),
                    'lng' => self::num(Js::get($origin, 'lng'), -180, 180, 'Longitud de origen'),
                    'label' => self::str($origin['label'] ?? null, 80),
                ],
                'roadFactor' => self::num(Js::coalesce(Js::get($sh, 'roadFactor'), 1.3), 1, 3, 'Factor de carretera'),
                'freeOver' => self::num(Js::coalesce(Js::get($sh, 'freeOver'), 0), 0, 1e6, 'Envío gratis desde'),
                'freeOverAppliesToNational' => self::bool($sh['freeOverAppliesToNational'] ?? null),
                'pickup' => [
                    'enabled' => self::bool($pickup['enabled'] ?? null),
                    'label' => self::str($pickup['label'] ?? null, 80) ?: 'Recoger con DASTI',
                    'instructions' => self::str($pickup['instructions'] ?? null, 400),
                ],
                'delivery' => [
                    'enabled' => self::bool($delivery['enabled'] ?? null),
                    'label' => self::str($delivery['label'] ?? null, 80) ?: 'Entrega a domicilio',
                ],
                'tiers' => $tiers,
                'national' => [
                    'enabled' => self::bool($national['enabled'] ?? null),
                    'label' => self::str($national['label'] ?? null, 80) ?: 'Envío nacional',
                    'cost' => self::num(Js::coalesce(Js::get($national, 'cost'), 0), 0, 100000, 'Costo envío nacional'),
                    'eta' => self::str($national['eta'] ?? null, 120),
                ],
                'zones' => $zones,
            ],
            'products' => $products,
            'coupons' => $coupons,
            // Sin `quoter` en la petición se conserva lo guardado (ver QuoterCatalog::validate)
            'quoter' => QuoterCatalog::validate($input['quoter'] ?? null, $previous['quoter'] ?? null),
        ];
    }
}
