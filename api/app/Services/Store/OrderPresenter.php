<?php

namespace App\Services\Store;

use App\Models\Order;

/** Vistas de un pedido para el público y el panel. */
class OrderPresenter
{
    public const FULFILLMENT = [
        'recibido' => 'Pedido recibido',
        'diseno' => 'Preparando tu diseño',
        'produccion' => 'En producción',
        'listo' => 'Listo para entrega',
        'enviado' => 'En camino',
        'entregado' => 'Entregado',
        'cancelado' => 'Cancelado',
    ];

    public static function fulfillmentLabel(string $status): string
    {
        return self::FULFILLMENT[$status] ?? $status;
    }

    /** Vista pública (sin llave, sin datos fiscales completos, sin comisiones). */
    public static function publicOrder(Order $order): array
    {
        $doc = $order->toDocument();
        $b = $doc['breakdown'] ?? null;
        $f = $doc['fulfillment'] ?? null;
        $p = $doc['payment'] ?? null;
        $ship = $b['shipping'] ?? null;

        if ($b) {
            unset($b['estimatedNet'], $b['estimatedMpFee'], $b['couponError']);
            $b['paymentFee'] = 0;
        }

        return [
            'id' => $doc['id'],
            'status' => $doc['status'],
            'createdAt' => $doc['createdAt'],
            'customerName' => explode(' ', (string) ($doc['customer']['name'] ?? ''))[0],
            'breakdown' => $b,
            'delivery' => ($ship['label'] ?? '') !== '' ? $ship['label'] : (($ship['method'] ?? null) === 'pickup' ? 'Recoger con DASTI' : ''),
            'billing' => ($doc['billing']['mode'] ?? null) === 'invoice'
                ? ['mode' => 'invoice', 'rfc' => Billing::maskRfc($doc['billing']['rfc'] ?? ''), 'email' => $doc['billing']['email'] ?? '']
                : ['mode' => 'ticket'],
            'payment' => $p ? [
                'id' => $p['id'] ?? null,
                'status' => $p['status'] ?? null,
                'method' => $p['method'] ?? null,
                'type' => $p['type'] ?? null,
                'installments' => $p['installments'] ?? null,
                'approvedAt' => $p['approvedAt'] ?? null,
            ] : null,
            'fulfillment' => $f ? [
                'status' => $f['status'],
                'label' => self::fulfillmentLabel($f['status']),
                'carrier' => $f['carrier'] ?? '',
                'trackingNumber' => $f['trackingNumber'] ?? '',
                'trackingUrl' => $f['trackingUrl'] ?? '',
                'note' => $f['note'] ?? '',
                'history' => array_map(fn ($h) => [
                    'status' => $h['status'],
                    'label' => self::fulfillmentLabel($h['status']),
                    'at' => $h['at'] ?? null,
                    'note' => $h['note'] ?? '',
                ], $f['history'] ?? []),
            ] : null,
        ];
    }

    /** Pedido para el panel (todo excepto la llave). */
    public static function adminOrder(Order $order): array
    {
        return $order->toDocument(false);
    }
}
