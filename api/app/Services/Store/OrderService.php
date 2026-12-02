<?php

namespace App\Services\Store;

use App\Models\Order;
use App\Support\Js;
use Illuminate\Support\Facades\DB;

class OrderService
{
    /** Actualiza el pedido a partir de un pago de MP (valida importe y referencia). */
    public static function applyPayment(Order $order, array $payment): Order
    {
        $notify = false;
        DB::transaction(function () use (&$order, $payment, &$notify) {
            $order = Order::lockForUpdate()->find($order->id) ?? $order;
            $total = (float) ($order->breakdown['total'] ?? 0);
            $amountOk = abs(Js::number($payment['transaction_amount'] ?? null) - $total) < 0.01;
            $status = ($payment['status'] ?? null) === 'approved' && ! $amountOk ? 'review' : (string) ($payment['status'] ?? 'pending');
            $wasPaid = $order->status === 'approved';
            $now = Js::nowIso();
            $order->status = $status;
            $order->payment = [
                'id' => $payment['id'] ?? null,
                'status' => $payment['status'] ?? null,
                'statusDetail' => $payment['status_detail'] ?? null,
                'method' => $payment['payment_method_id'] ?? null,
                'type' => $payment['payment_type_id'] ?? null,
                'amount' => $payment['transaction_amount'] ?? null,
                'installments' => $payment['installments'] ?? null,
                'approvedAt' => $payment['date_approved'] ?? null,
            ];
            $order->updated_at = Js::parseIso($now);
            if ($status === 'approved' && ! $order->fulfillment) {
                $order->fulfillment = ['status' => 'recibido', 'history' => [['status' => 'recibido', 'at' => $now]]];
            }
            $order->timestamps = false;
            $order->save();
            $notify = $status === 'approved' && ! $wasPaid;
        });
        if ($notify) {
            StoreMailer::notifyPaid($order);
        }

        return $order;
    }
}
