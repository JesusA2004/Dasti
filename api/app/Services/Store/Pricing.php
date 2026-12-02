<?php

namespace App\Services\Store;

use App\Exceptions\StoreError;
use App\Support\Js;

/**
 * Cálculo de totales de la tienda DASTI (fuente de verdad en servidor).
 * Port fiel de server/store/pricing.js. El frontend replica esta lógica sólo
 * para vista previa en src/utils/storePricing.ts: si cambias algo aquí, cámbialo allá.
 *
 * Precios de productos: finales con IVA incluido (MXN).
 * Comisión Mercado Pago: porcentaje + cargo fijo, ambos más IVA.
 * passToCustomer siempre es false (DASTI absorbe la comisión); se conserva grossUp
 * por fidelidad: total = (neto + fijo·(1+iva)) / (1 − pct·(1+iva))
 */
class Pricing
{
    /** Distancia en km entre dos coordenadas (Haversine). */
    public static function haversineKm(array $a, array $b): float
    {
        $R = 6371;
        $toRad = fn ($d) => ($d * M_PI) / 180;
        $dLat = $toRad($b['lat'] - $a['lat']);
        $dLng = $toRad($b['lng'] - $a['lng']);
        $h = sin($dLat / 2) ** 2 + cos($toRad($a['lat'])) * cos($toRad($b['lat'])) * sin($dLng / 2) ** 2;

        return 2 * $R * asin(sqrt($h));
    }

    /** Comisión que cobra Mercado Pago sobre un total cobrado. */
    public static function mpFeeOn(float $total, array $fee): float
    {
        $ivaFactor = 1 + $fee['ivaPct'] / 100;

        return Js::round2(($total * ($fee['percent'] / 100) + $fee['fixed']) * $ivaFactor);
    }

    /** Total a cobrar para recibir `net` limpio después de la comisión. */
    public static function grossUp(float $net, array $fee): float
    {
        $ivaFactor = 1 + $fee['ivaPct'] / 100;
        $pct = ($fee['percent'] / 100) * $ivaFactor;
        $fixed = $fee['fixed'] * $ivaFactor;

        return ceil((($net + $fixed) / (1 - $pct)) * 100) / 100;
    }

    /**
     * shipping: ['method'=>'pickup'] | ['method'=>'delivery','zoneId'=>..] | ['method'=>'delivery','lat'=>..,'lng'=>..] | ['method'=>'national']
     * Devuelve { method, available, cost, label?, distanceKm?, reason? } (mismo orden de llaves que Node).
     */
    public static function computeShipping(?array $shipping, array $cfg, float $subtotal): array
    {
        $s = $cfg['shipping'];
        $method = $shipping['method'] ?? 'pickup';
        if (! $shipping || $method === 'pickup') {
            if (empty($s['pickup']['enabled'])) {
                return ['method' => 'pickup', 'available' => false, 'cost' => 0, 'reason' => 'La recolección no está disponible.'];
            }

            return ['method' => 'pickup', 'available' => true, 'cost' => 0, 'label' => $s['pickup']['label'], 'distanceKm' => 0];
        }
        if ($method === 'national') {
            if (empty($s['national']['enabled'])) {
                return ['method' => 'national', 'available' => false, 'cost' => 0, 'reason' => 'Los envíos nacionales no están disponibles en línea.'];
            }
            $free = $s['freeOver'] > 0 && $subtotal >= $s['freeOver'] && ! empty($s['freeOverAppliesToNational']);

            return ['method' => 'national', 'available' => true, 'cost' => $free ? 0 : Js::num($s['national']['cost']), 'label' => $s['national']['label'], 'distanceKm' => null];
        }
        if (empty($s['delivery']['enabled'])) {
            return ['method' => 'delivery', 'available' => false, 'cost' => 0, 'reason' => 'La entrega a domicilio no está disponible.'];
        }

        $point = null;
        if (! empty($shipping['zoneId'])) {
            $z = collect($s['zones'])->firstWhere('id', $shipping['zoneId']);
            if (! $z) {
                return ['method' => 'delivery', 'available' => false, 'cost' => 0, 'reason' => 'Zona no reconocida.'];
            }
            $point = ['lat' => $z['lat'], 'lng' => $z['lng']];
        } elseif (Js::isFiniteNumber($shipping['lat'] ?? null) && Js::isFiniteNumber($shipping['lng'] ?? null)) {
            $point = ['lat' => $shipping['lat'], 'lng' => $shipping['lng']];
        }
        if (! $point) {
            return ['method' => 'delivery', 'available' => false, 'cost' => 0, 'reason' => 'Indica tu zona o ubicación.'];
        }

        $distanceKm = Js::round2(self::haversineKm($s['origin'], $point) * $s['roadFactor']);
        $tiers = $s['tiers'];
        usort($tiers, fn ($a, $b) => $a['upToKm'] <=> $b['upToKm']);
        $tier = null;
        foreach ($tiers as $t) {
            if ($distanceKm <= $t['upToKm']) {
                $tier = $t;
                break;
            }
        }
        if (! $tier) {
            return [
                'method' => 'delivery',
                'available' => false,
                'cost' => 0,
                'distanceKm' => Js::num($distanceKm),
                'reason' => 'Tu ubicación está a ~'.self::jsRound($distanceKm).' km. Para esa distancia usa envío nacional o escríbenos.',
            ];
        }
        $free = $s['freeOver'] > 0 && $subtotal >= $s['freeOver'];

        return [
            'method' => 'delivery',
            'available' => true,
            'cost' => $free ? 0 : Js::num($tier['cost']),
            'distanceKm' => Js::num($distanceKm),
            'label' => ($tier['label'] ?? '') !== '' ? $tier['label'] : 'Hasta '.Js::num($tier['upToKm']).' km',
        ];
    }

    /** Math.round de JS (mitades hacia +∞). */
    public static function jsRound(float $n): int
    {
        return (int) floor($n + 0.5);
    }

    /**
     * items: [['productId','variantId','qty']]
     * resolveDiscount: fn(array $lines, float $subtotal): ['discount'=>?array,'couponError'=>?string]
     * Devuelve el desglose o lanza StoreError con mensaje para el cliente.
     */
    public static function computeOrder(array $items, ?array $shipping, array $cfg, ?callable $resolveDiscount = null): array
    {
        if (empty($cfg['store']['enabled'])) {
            throw new StoreError('La tienda en línea no está disponible por el momento.');
        }
        if (count($items) === 0) {
            throw new StoreError('Tu carrito está vacío.');
        }
        if (count($items) > 30) {
            throw new StoreError('Demasiados artículos en el carrito.');
        }

        $lines = [];
        foreach ($items as $it) {
            $p = collect($cfg['products'])->firstWhere('id', $it['productId']);
            if (! $p || empty($p['active'])) {
                throw new StoreError('Uno de los productos ya no está disponible.');
            }
            if (empty($p['sellOnline'])) {
                throw new StoreError("{$p['name']} se cotiza directamente con DASTI.");
            }
            $v = collect($p['variants'])->firstWhere('id', $it['variantId']) ?? (count($p['variants']) === 1 ? $p['variants'][0] : null);
            if (! $v) {
                throw new StoreError("Selecciona una opción para {$p['name']}.");
            }
            $n = Js::number($it['qty']);
            $max = ! empty($p['maxQty']) ? $p['maxQty'] : 20;
            $t = is_finite($n) ? ($n < 0 ? ceil($n) : floor($n)) : NAN; // Math.trunc
            if (! is_finite($t) || $t < 1 || $t > $max) {
                throw new StoreError("Cantidad no válida para {$p['name']}.");
            }
            $qty = (int) $t;
            $lines[] = [
                'productId' => $p['id'],
                'variantId' => $v['id'],
                'name' => $p['name'],
                'variant' => $v['label'],
                'unitPrice' => Js::num($v['price']),
                'qty' => $qty,
                'total' => Js::num(Js::round2($v['price'] * $qty)),
            ];
        }

        $subtotal = Js::round2(array_sum(array_column($lines, 'total')));
        $ship = self::computeShipping($shipping, $cfg, $subtotal);
        if (! $ship['available']) {
            throw new StoreError($ship['reason'] ?? 'El envío seleccionado no está disponible.');
        }

        // Descuento (cupón o promoción): sólo sobre productos, nunca sobre el envío
        $discount = null;
        $couponError = null;
        if ($resolveDiscount) {
            $r = $resolveDiscount($lines, $subtotal);
            $discount = $r['discount'];
            $couponError = $r['couponError'];
        }
        // El total cobrado debe ser de al menos $10 (mínimo razonable del procesador)
        if ($discount) {
            $discount['amount'] = Js::num(Js::round2(max(0, min($discount['amount'], $subtotal + $ship['cost'] - 10))));
            if ($discount['amount'] <= 0) {
                $discount = null;
            }
        }
        $net = Js::round2($subtotal - ($discount['amount'] ?? 0) + $ship['cost']);
        $fee = $cfg['payments']['mercadoPago'];
        if (! empty($fee['passToCustomer'])) {
            $total = self::grossUp($net, $fee);
            $feeCharged = Js::round2($total - $net);
        } else {
            $total = $net;
            $feeCharged = 0;
        }
        $mpFee = self::mpFeeOn($total, $fee);

        return [
            'lines' => $lines,
            'subtotal' => Js::num($subtotal),
            'discount' => $discount,
            'couponError' => $couponError,
            'shipping' => $ship,
            'paymentFee' => Js::num($feeCharged),
            'total' => Js::num($total),
            // Lo que DASTI recibe estimado tras la comisión (informativo, sólo panel)
            'estimatedNet' => Js::num(Js::round2($total - $mpFee)),
            'estimatedMpFee' => Js::num($mpFee),
        ];
    }
}
