<?php

namespace App\Services\Store;

use App\Models\Order;
use App\Support\Js;
use Illuminate\Support\Carbon;

/**
 * Cupones y promociones de la tienda (port de server/store/coupons.js).
 *
 * Un cupón vive en config.coupons (se edita desde /admin/tienda):
 *   code, label, type ('percent'|'fixed'), value, auto, minSubtotal, productIds,
 *   startsAt/endsAt ('YYYY-MM-DD', hora de Ciudad de México), maxUses, perCustomer,
 *   accountOnly, firstOrderOnly, active.
 *
 * Los usos se cuentan sobre pedidos pagados (approved / review).
 */
class Coupons
{
    public static function normCode(mixed $c): string
    {
        return is_string($c) ? preg_replace('/\s+/u', '', mb_strtoupper(Js::trim($c))) : '';
    }

    /** Fecha de hoy en Ciudad de México, 'YYYY-MM-DD'. */
    public static function todayMx(): string
    {
        return Carbon::now('America/Mexico_City')->format('Y-m-d');
    }

    public static function couponAmount(array $coupon, array $lines): float
    {
        $ids = $coupon['productIds'] ?? [];
        $eligible = Js::round2(array_sum(array_map(
            fn ($l) => $l['total'],
            array_filter($lines, fn ($l) => empty($ids) || in_array($l['productId'], $ids, true)),
        )));
        if ($eligible <= 0) {
            return 0;
        }
        $raw = $coupon['type'] === 'percent' ? ($eligible * $coupon['value']) / 100 : $coupon['value'];

        return Js::round2(min($raw, $eligible));
    }

    /**
     * Revisa si un cupón aplica. Devuelve ['ok'=>true,'amount'] o ['ok'=>false,'reason'].
     * ctx: ['email','accountId','orders' => [['status','email','code'], ...] (pedidos pagados)]
     */
    public static function checkCoupon(?array $coupon, array $lines, float $subtotal, array $ctx): array
    {
        if (! $coupon || empty($coupon['active'])) {
            return ['ok' => false, 'reason' => 'Ese código no existe o ya no está vigente.'];
        }
        $today = self::todayMx();
        if (! empty($coupon['startsAt']) && $today < $coupon['startsAt']) {
            return ['ok' => false, 'reason' => 'Ese código todavía no está vigente.'];
        }
        if (! empty($coupon['endsAt']) && $today > $coupon['endsAt']) {
            return ['ok' => false, 'reason' => 'Ese código ya venció.'];
        }
        if (($coupon['minSubtotal'] ?? 0) > 0 && $subtotal < $coupon['minSubtotal']) {
            return ['ok' => false, 'reason' => 'Este código aplica en compras desde $'.Js::localeNumber($coupon['minSubtotal']).'.'];
        }
        if (! empty($coupon['accountOnly']) && empty($ctx['accountId'])) {
            return ['ok' => false, 'reason' => 'Inicia sesión en tu cuenta para usar este código.'];
        }

        $orders = $ctx['orders'] ?? [];
        $used = array_values(array_filter($orders, fn ($o) => in_array($o['status'], Order::PAID, true) && ($o['code'] ?? null) === $coupon['code']));
        if (($coupon['maxUses'] ?? 0) > 0 && count($used) >= $coupon['maxUses']) {
            return ['ok' => false, 'reason' => 'Este código ya se agotó.'];
        }
        $email = strtolower((string) ($ctx['email'] ?? ''));
        if (($coupon['perCustomer'] ?? 0) > 0 && $email !== '' && count(array_filter($used, fn ($o) => $o['email'] === $email)) >= $coupon['perCustomer']) {
            return ['ok' => false, 'reason' => 'Ya usaste este código.'];
        }
        if (! empty($coupon['firstOrderOnly']) && $email !== '') {
            foreach ($orders as $o) {
                if (in_array($o['status'], Order::PAID, true) && $o['email'] === $email) {
                    return ['ok' => false, 'reason' => 'Este código es sólo para tu primera compra.'];
                }
            }
        }

        $amount = self::couponAmount($coupon, $lines);
        if ($amount <= 0) {
            return ['ok' => false, 'reason' => 'Este código no aplica a los productos de tu carrito.'];
        }

        return ['ok' => true, 'amount' => $amount];
    }

    /**
     * Elige el descuento del pedido: el código escrito (si es válido) o la mejor
     * promoción automática. Un solo descuento por pedido.
     * Devuelve ['discount' => ['code','label','amount','auto']|null, 'couponError' => ?string]
     */
    public static function resolveDiscount(array $cfg, array $lines, float $subtotal, array $ctx): array
    {
        $coupons = is_array($cfg['coupons'] ?? null) ? $cfg['coupons'] : [];
        $code = self::normCode($ctx['couponCode'] ?? '');
        $typed = null;
        $couponError = null;
        if ($code !== '') {
            $c = null;
            foreach ($coupons as $x) {
                if ($x['code'] === $code && empty($x['auto'])) {
                    $c = $x;
                    break;
                }
            }
            $r = self::checkCoupon($c, $lines, $subtotal, $ctx);
            if ($r['ok']) {
                $typed = ['code' => $c['code'], 'label' => ($c['label'] ?? '') !== '' ? $c['label'] : $c['code'], 'amount' => Js::num($r['amount']), 'auto' => false];
            } else {
                $couponError = $r['reason'];
            }
        }
        $bestAuto = null;
        foreach (array_filter($coupons, fn ($x) => ! empty($x['auto'])) as $c) {
            $r = self::checkCoupon($c, $lines, $subtotal, $ctx);
            if ($r['ok'] && (! $bestAuto || $r['amount'] > $bestAuto['amount'])) {
                $bestAuto = ['code' => $c['code'], 'label' => ($c['label'] ?? '') !== '' ? $c['label'] : 'Promoción', 'amount' => Js::num($r['amount']), 'auto' => true];
            }
        }
        $discount = $typed && (! $bestAuto || $typed['amount'] >= $bestAuto['amount']) ? $typed : ($bestAuto ?: $typed);

        return ['discount' => $discount, 'couponError' => $couponError];
    }

    /** Promociones automáticas visibles al público (sin datos internos). */
    public static function publicPromotions(array $cfg): array
    {
        $today = self::todayMx();
        $out = [];
        foreach ($cfg['coupons'] ?? [] as $c) {
            if (! empty($c['active']) && ! empty($c['auto'])
                && (empty($c['startsAt']) || $today >= $c['startsAt'])
                && (empty($c['endsAt']) || $today <= $c['endsAt'])) {
                $out[] = [
                    'label' => $c['label'],
                    'type' => $c['type'],
                    'value' => $c['value'],
                    'minSubtotal' => $c['minSubtotal'],
                    'endsAt' => ! empty($c['endsAt']) ? $c['endsAt'] : null,
                    'accountOnly' => ! empty($c['accountOnly']),
                ];
            }
        }

        return $out;
    }

    /** Pedidos pagados en forma compacta para contar usos de cupones. */
    public static function paidOrdersContext(): array
    {
        return Order::query()
            ->whereIn('status', Order::PAID)
            ->get(['status', 'customer_email', 'breakdown'])
            ->map(fn (Order $o) => [
                'status' => $o->status,
                'email' => $o->customer_email,
                'code' => $o->breakdown['discount']['code'] ?? null,
            ])
            ->all();
    }
}
