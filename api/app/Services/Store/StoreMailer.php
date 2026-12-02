<?php

namespace App\Services\Store;

use App\Mail\PlainMessage;
use App\Models\Customer;
use App\Models\Order;
use App\Support\Js;
use Illuminate\Support\Facades\Log;
use Illuminate\Support\Facades\Mail;

/** Correos de la tienda (mismos textos que server/store/routes.js y accounts.js). */
class StoreMailer
{
    /** Equivale a `mailer()` de Node: null si no hay SMTP configurado. */
    public static function available(): bool
    {
        return (bool) config('store.mail_enabled');
    }

    private static function mailTo(): string
    {
        return (string) config('store.mail_to');
    }

    /** Envía un código de 6 dígitos. Devuelve false si no hay correo disponible. Lanza si falla el envío. */
    public static function sendCode(Customer $customer, string $purpose): bool
    {
        if (! self::available()) {
            return false;
        }
        $code = CodeService::issue($customer, $purpose);
        $subject = $purpose === 'verify' ? 'Confirma tu correo · DASTI' : 'Código para cambiar tu contraseña · DASTI';
        $intro = $purpose === 'verify'
            ? 'Para confirmar tu correo en tu cuenta DASTI, escribe este código:'
            : 'Para cambiar la contraseña de tu cuenta DASTI, escribe este código:';
        $text = implode("\n", [
            'Hola '.Js::firstName($customer->name).',', '', $intro, '', "    {$code}", '',
            'El código vence en 15 minutos. Si no lo pediste, ignora este correo.', '', 'DASTI · dasti.cloud',
        ]);
        Mail::to($customer->email)->send(new PlainMessage($subject, $text, kind: "code-{$purpose}"));

        return true;
    }

    public static function ticketText(array $order): string
    {
        $b = $order['breakdown'];
        $lines = array_map(fn ($l) => "{$l['qty']} × {$l['name']} ({$l['variant']})  ".Js::money($l['total']), $b['lines']);
        $ship = $b['shipping'];
        $fecha = Js::mxDate(($order['payment']['approvedAt'] ?? null) ?: $order['updatedAt']);
        $shipLabel = ($ship['label'] ?? '') !== '' ? $ship['label'] : ($ship['method'] === 'pickup' ? 'Recoger con DASTI' : $ship['method']);

        return implode("\n", [
            'DASTI · Ticket de compra',
            "Pedido: {$order['id']}",
            "Fecha de pago: {$fecha}",
            'Pago Mercado Pago: '.(($order['payment']['id'] ?? null) ?: '-'),
            '',
            ...$lines,
            "Entrega: {$shipLabel}  ".($ship['cost'] > 0 ? Js::money($ship['cost']) : 'Sin costo'),
            '',
            'Total pagado: '.Js::money($b['total']).' MXN (IVA incluido)',
            '',
            ($order['billing']['mode'] ?? null) === 'invoice'
                ? "Factura: la emitiremos con los datos fiscales que nos compartiste y la enviaremos a {$order['billing']['email']}."
                : 'Este ticket es tu comprobante de compra. Si más adelante necesitas factura, respóndenos este correo.',
            '',
            'Gracias por tu compra. Te contactaremos para coordinar la entrega.',
            'DASTI · dasti.cloud',
        ]);
    }

    public static function paidNoticeText(array $order): string
    {
        $c = $order['customer'];
        $b = $order['breakdown'];
        $ship = $b['shipping'];
        $lines = implode("\n", array_map(fn ($l) => "• {$l['qty']} × {$l['name']} ({$l['variant']}) — ".Js::money($l['total']), $b['lines']));
        $bill = $order['billing'] ?? ['mode' => 'ticket'];
        $invoice = ($bill['mode'] ?? null) === 'invoice'
            ? "FACTURA SOLICITADA\nRFC: {$bill['rfc']}\nRazón social: {$bill['name']}\nRégimen: {$bill['regimen']} {$bill['regimenLabel']}\nCP fiscal: {$bill['zip']}\nUso CFDI: {$bill['usoCfdi']} {$bill['usoCfdiLabel']}\nEnviar a: {$bill['email']}"
            : 'Sin factura (se envió ticket de compra al cliente)';
        $distance = ! empty($ship['distanceKm']) ? ' (~'.Pricing::jsRound((float) $ship['distanceKm']).' km)' : '';
        $parts = [
            "Pedido pagado {$order['id']}",
            '',
            "Cliente: {$c['name']}",
            "Teléfono: {$c['phone']}",
            "Correo: {$c['email']}",
            '',
            $lines,
            '',
            'Entrega: '.((($ship['label'] ?? '') !== '') ? $ship['label'] : $ship['method']).$distance.' — '.Js::money($ship['cost']),
            ! empty($c['address']) ? "Dirección: {$c['address']}" : '',
            ! empty($c['notes']) ? "Notas: {$c['notes']}" : '',
            '',
            $invoice,
            '',
            'Subtotal: '.Js::money($b['subtotal']),
            'Total cobrado (IVA incluido): '.Js::money($b['total']),
            'Comisión Mercado Pago estimada (absorbe DASTI): '.Js::money($b['estimatedMpFee'] ?? 0),
            'Pago Mercado Pago: '.(($order['payment']['id'] ?? null) ?: '-'),
        ];

        return implode("\n", array_values(array_filter($parts, fn ($x) => $x !== '')));
    }

    /** Ticket al cliente + aviso a DASTI cuando un pedido se paga. */
    public static function notifyPaid(Order $model): void
    {
        if (! self::available()) {
            return;
        }
        $order = $model->toDocument();
        $email = $order['customer']['email'] ?? '';
        if ($email) {
            try {
                Mail::to($email)->send(new PlainMessage(
                    "Tu ticket de compra DASTI · {$order['id']}",
                    self::ticketText($order),
                    replyToAddress: self::mailTo() ?: null,
                    kind: 'ticket',
                ));
            } catch (\Throwable $e) {
                Log::error('[store] customer mail error: '.$e->getMessage());
            }
        }
        if (! self::mailTo()) {
            return;
        }
        try {
            Mail::to(self::mailTo())->send(new PlainMessage(
                "Tienda DASTI · pedido pagado {$order['id']}",
                self::paidNoticeText($order),
                replyToAddress: $email ?: null,
                kind: 'paid-notice',
            ));
        } catch (\Throwable $e) {
            Log::error('[store] mail error: '.$e->getMessage());
        }
    }

    /** Aviso al cliente cuando cambia el estado de seguimiento. */
    public static function notifyFulfillment(Order $model): void
    {
        $order = $model->toDocument();
        if (! self::available() || empty($order['customer']['email'])) {
            return;
        }
        $f = $order['fulfillment'];
        $label = OrderPresenter::fulfillmentLabel($f['status']);
        $site = config('store.public_site_url');
        $raw = [
            'Hola '.Js::firstName($order['customer']['name']).',',
            '',
            "Tu pedido {$order['id']} ahora está: {$label}.",
            (! empty($f['carrier']) || ! empty($f['trackingNumber'])) ? 'Paquetería: '.(($f['carrier'] ?? '') ?: '-').' · Guía: '.(($f['trackingNumber'] ?? '') ?: '-') : '',
            ! empty($f['trackingUrl']) ? "Rastrea tu envío: {$f['trackingUrl']}" : '',
            ! empty($f['note']) ? "Nota: {$f['note']}" : '',
            '',
            "Consulta tu pedido: {$site}/tienda/pedido/{$order['id']}?k={$order['key']}",
            '',
            'DASTI · dasti.cloud',
        ];
        // .filter((x, i, a) => x !== '' || a[i - 1] !== '')
        $lines = [];
        foreach ($raw as $i => $x) {
            if ($x !== '' || ($raw[$i - 1] ?? null) !== '') {
                $lines[] = $x;
            }
        }
        try {
            Mail::to($order['customer']['email'])->send(new PlainMessage(
                "Tu pedido DASTI {$order['id']}: {$label}",
                implode("\n", $lines),
                replyToAddress: self::mailTo() ?: null,
                kind: 'fulfillment',
            ));
        } catch (\Throwable $e) {
            Log::error('[store] fulfillment mail: '.$e->getMessage());
        }
    }
}
