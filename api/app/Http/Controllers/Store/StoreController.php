<?php

namespace App\Http\Controllers\Store;

use App\Exceptions\StoreError;
use App\Http\Controllers\Controller;
use App\Models\Customer;
use App\Models\Order;
use App\Services\Store\Billing;
use App\Services\Store\Coupons;
use App\Services\Store\MercadoPago;
use App\Services\Store\OrderPresenter;
use App\Services\Store\OrderService;
use App\Services\Store\Pricing;
use App\Services\Store\QuoterCatalog;
use App\Services\Store\SettingsRepository;
use App\Support\Js;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Log;
use Symfony\Component\HttpFoundation\Response;

use function Illuminate\Support\defer;

/**
 * API pública de la tienda en /api/store (port de server/store/routes.js).
 *   GET  /config, POST /quote, POST /checkout, GET /orders/{id}?k=, POST /track, POST /webhook
 */
class StoreController extends Controller
{
    public function __construct(private SettingsRepository $settings) {}

    public static function fail(int $status, string $message): JsonResponse
    {
        return response()->json(['ok' => false, 'message' => $message], $status);
    }

    /** Configuración visible al público (sin datos sensibles). */
    public static function publicConfig(array $cfg): array
    {
        $mp = $cfg['payments']['mercadoPago'];
        $sh = $cfg['shipping'];
        $configured = MercadoPago::configured();

        return [
            'store' => $cfg['store'],
            'payments' => [
                'mercadoPago' => [
                    'enabled' => ! empty($mp['enabled']) && $configured,
                    'configured' => $configured,
                    'percent' => $mp['percent'],
                    'fixed' => $mp['fixed'],
                    'ivaPct' => $mp['ivaPct'],
                    'passToCustomer' => $mp['passToCustomer'],
                    'maxInstallments' => $mp['maxInstallments'],
                ],
            ],
            'shipping' => [
                'freeOver' => $sh['freeOver'],
                'pickup' => $sh['pickup'],
                'delivery' => $sh['delivery'],
                'tiers' => $sh['tiers'],
                'national' => $sh['national'],
                'zones' => array_map(fn ($z) => ['id' => $z['id'], 'name' => $z['name']], $sh['zones']),
                'originLabel' => $sh['origin']['label'],
            ],
            'products' => array_values(array_filter($cfg['products'], fn ($p) => ! empty($p['active']))),
            'promotions' => Coupons::publicPromotions($cfg),
            'couponsEnabled' => collect($cfg['coupons'] ?? [])->contains(fn ($c) => ! empty($c['active']) && empty($c['auto'])),
            // Precios del cotizador de servicios (/cotizador)
            'quoter' => QuoterCatalog::merge($cfg['quoter'] ?? null),
            'updatedAt' => $cfg['updatedAt'] ?? null,
        ];
    }

    public static function parseShipping(mixed $raw): array
    {
        if (! is_array($raw)) {
            return ['method' => 'pickup'];
        }
        $method = in_array($raw['method'] ?? null, ['pickup', 'delivery', 'national'], true) ? $raw['method'] : 'pickup';
        $out = ['method' => $method];
        if (is_string($raw['zoneId'] ?? null)) {
            $out['zoneId'] = Js::clean($raw['zoneId'], 60);
        }
        if (Js::isFiniteNumber($raw['lat'] ?? null) && Js::isFiniteNumber($raw['lng'] ?? null)) {
            $out['lat'] = max(-90, min(90, $raw['lat']));
            $out['lng'] = max(-180, min(180, $raw['lng']));
        }

        return $out;
    }

    public static function parseItems(mixed $raw): array
    {
        if (! is_array($raw) || ! array_is_list($raw)) {
            return [];
        }

        return array_map(fn ($it) => [
            'productId' => Js::clean(is_array($it) ? ($it['productId'] ?? null) : null, 60),
            'variantId' => Js::clean(is_array($it) ? ($it['variantId'] ?? null) : null, 60),
            'qty' => is_array($it) && array_key_exists('qty', $it) ? $it['qty'] : Js::UNDEFINED,
        ], array_slice($raw, 0, 30));
    }

    private static function sessionCustomer(): ?Customer
    {
        $c = auth('sanctum')->user();

        return $c instanceof Customer ? $c : null;
    }

    private static function resolver(array $cfg, array $ctx): callable
    {
        $ctx['orders'] = Coupons::paidOrdersContext();

        return fn (array $lines, float $subtotal) => Coupons::resolveDiscount($cfg, $lines, $subtotal, $ctx);
    }

    public function config(): JsonResponse
    {
        return response()->json(['ok' => true, 'config' => self::publicConfig($this->settings->get())])
            ->header('Cache-Control', 'no-store');
    }

    public function quote(Request $request): JsonResponse
    {
        $body = $request->json()->all();
        try {
            $cfg = $this->settings->get();
            $who = self::sessionCustomer();
            $ctx = [
                'couponCode' => Js::clean($body['couponCode'] ?? null, 40),
                'email' => $who?->email ?: strtolower(Js::clean($body['email'] ?? null, 120)),
                'accountId' => $who?->id,
            ];
            $breakdown = Pricing::computeOrder(self::parseItems($body['items'] ?? null), self::parseShipping($body['shipping'] ?? null), $cfg, self::resolver($cfg, $ctx));
            unset($breakdown['estimatedNet'], $breakdown['estimatedMpFee']);

            return response()->json(['ok' => true, 'breakdown' => $breakdown]);
        } catch (StoreError $e) {
            return self::fail(400, $e->getMessage());
        }
    }

    public function checkout(Request $request): JsonResponse
    {
        $body = $request->json()->all();
        $cfg = $this->settings->get();
        if (empty($cfg['payments']['mercadoPago']['enabled'])) {
            return self::fail(400, 'El pago en línea no está disponible por el momento.');
        }
        if (! MercadoPago::configured()) {
            return self::fail(503, 'El pago en línea aún no está configurado. Escríbenos por WhatsApp para completar tu pedido.');
        }

        $account = self::sessionCustomer();
        $c = is_array($body['customer'] ?? null) ? $body['customer'] : [];
        $customer = [
            'name' => Js::clean($c['name'] ?? null, 100),
            'email' => strtolower(Js::clean($c['email'] ?? null, 120)),
            'phone' => Js::clean($c['phone'] ?? null, 30),
            'address' => Js::clean($c['address'] ?? null, 300),
            'notes' => Js::clean($c['notes'] ?? null, 600),
        ];
        if (mb_strlen($customer['name']) < 3) {
            return self::fail(400, 'Escribe tu nombre completo.');
        }
        if (! Js::isEmail($customer['email'])) {
            return self::fail(400, 'Escribe un correo válido.');
        }
        if (strlen(preg_replace('/\D/', '', $customer['phone'])) < 10) {
            return self::fail(400, 'Escribe un teléfono de 10 dígitos.');
        }
        try {
            $billing = Billing::parse($body['billing'] ?? null, $customer['email']);
        } catch (StoreError $e) {
            return self::fail(400, $e->getMessage());
        }

        $shipping = self::parseShipping($body['shipping'] ?? null);
        try {
            $breakdown = Pricing::computeOrder(self::parseItems($body['items'] ?? null), $shipping, $cfg, self::resolver($cfg, [
                'couponCode' => Js::clean($body['couponCode'] ?? null, 40),
                'email' => $customer['email'],
                'accountId' => $account?->id,
            ]));
        } catch (StoreError $e) {
            return self::fail(400, $e->getMessage());
        }
        if ($breakdown['couponError']) {
            return self::fail(400, $breakdown['couponError']);
        }
        unset($breakdown['couponError']);
        if ($breakdown['shipping']['method'] !== 'pickup' && mb_strlen($customer['address']) < 10) {
            return self::fail(400, 'Escribe tu dirección de entrega completa.');
        }

        $id = Order::newId();
        $key = bin2hex(random_bytes(12));
        $now = now();

        // Con descuento, los productos van en un solo renglón (el procesador no acepta importes negativos)
        if ($breakdown['discount']) {
            $count = array_sum(array_column($breakdown['lines'], 'qty'));
            $items = [[
                'id' => 'pedido',
                'title' => mb_substr("Pedido DASTI {$id} · {$count} artículo(s), {$breakdown['discount']['label']}", 0, 250),
                'quantity' => 1,
                'unit_price' => Js::num(Js::round2($breakdown['subtotal'] - $breakdown['discount']['amount'])),
                'currency_id' => 'MXN',
            ]];
        } else {
            $items = array_map(fn ($l) => [
                'id' => "{$l['productId']}:{$l['variantId']}",
                'title' => mb_substr("{$l['name']} · {$l['variant']}", 0, 250),
                'quantity' => $l['qty'],
                'unit_price' => $l['unitPrice'],
                'currency_id' => 'MXN',
            ], $breakdown['lines']);
        }
        if ($breakdown['shipping']['cost'] > 0) {
            $items[] = ['id' => 'envio', 'title' => ($breakdown['shipping']['label'] ?? '') ?: 'Envío', 'quantity' => 1, 'unit_price' => $breakdown['shipping']['cost'], 'currency_id' => 'MXN'];
        }
        // Comprobación de integridad: la suma de renglones debe igualar el total
        $sum = Js::round2(array_sum(array_map(fn ($i) => $i['unit_price'] * $i['quantity'], $items)));
        if (abs($sum - $breakdown['total']) > 0.01) {
            Log::error('[store] total mismatch', ['sum' => $sum, 'total' => $breakdown['total']]);

            return self::fail(500, 'No pudimos preparar tu pago. Intenta de nuevo.');
        }

        $site = config('store.public_site_url');
        $back = "{$site}/tienda/pedido/{$id}?k={$key}";
        $mp = $cfg['payments']['mercadoPago'];
        $pref = [
            'items' => $items,
            'payer' => ['name' => $customer['name'], 'email' => $customer['email'], 'phone' => ['number' => $customer['phone']]],
            'external_reference' => $id,
            'back_urls' => ['success' => $back, 'pending' => $back, 'failure' => $back],
            'auto_return' => 'approved',
            'statement_descriptor' => $mp['statementDescriptor'],
            'payment_methods' => [
                'installments' => $mp['maxInstallments'],
                // Tarjeta (crédito/débito) y saldo MP: se excluyen efectivo y transferencias
                'excluded_payment_types' => [['id' => 'ticket'], ['id' => 'atm'], ['id' => 'bank_transfer']],
            ],
            'metadata' => ['order_id' => $id],
        ];
        if (config('store.public_api_url')) {
            $pref['notification_url'] = config('store.public_api_url').'/api/store/webhook';
        }

        try {
            $created = MercadoPago::createPreference($pref, $id);
        } catch (\Throwable $e) {
            Log::error('[store] preference error: '.$e->getMessage());

            return self::fail(502, 'Mercado Pago no respondió. Intenta de nuevo en un momento.');
        }

        $order = new Order;
        $order->timestamps = false;
        $order->forceFill([
            'id' => $id,
            'key' => $key,
            'status' => 'pending',
            'account_id' => $account?->id,
            'customer_email' => $customer['email'],
            'customer' => $customer,
            'billing' => $billing,
            'shipping_request' => $shipping,
            'breakdown' => $breakdown,
            'payment' => null,
            'preference_id' => isset($created['id']) ? (string) $created['id'] : null,
            'created_at' => $now,
            'updated_at' => $now,
        ])->save();

        return response()->json(['ok' => true, 'orderId' => $id, 'key' => $key, 'initPoint' => $created['init_point'] ?? null]);
    }

    public function order(Request $request, string $id): JsonResponse
    {
        $order = Order::find(Js::clean($id, 40));
        $k = $request->query('k');
        if (! $order || ! is_string($k) || ! Js::safeEquals($order->key, $k)) {
            return self::fail(404, 'No encontramos ese pedido.');
        }
        // Si aún no está confirmado, consulta a Mercado Pago (sirve aunque el webhook no llegue)
        if ($order->status !== 'approved' && MercadoPago::configured()) {
            try {
                $p = MercadoPago::latestPaymentFor($order->id);
                if ($p) {
                    $order = OrderService::applyPayment($order, $p);
                }
            } catch (\Throwable $e) {
                Log::error('[store] status lookup: '.$e->getMessage());
            }
        }

        return response()->json(['ok' => true, 'order' => OrderPresenter::publicOrder($order)])->header('Cache-Control', 'no-store');
    }

    /** Rastreo sin cuenta: número de pedido + correo con el que se compró. */
    public function track(Request $request): JsonResponse
    {
        $body = $request->json()->all();
        $id = strtoupper(Js::clean($body['orderId'] ?? null, 40));
        $email = strtolower(Js::clean($body['email'] ?? null, 120));
        $order = $id !== '' ? Order::find($id) : null;
        if (! $order || ($order->customer['email'] ?? null) !== $email) {
            return self::fail(404, 'No encontramos un pedido con ese número y correo.');
        }

        return response()->json(['ok' => true, 'order' => OrderPresenter::publicOrder($order), 'key' => $order->key])->header('Cache-Control', 'no-store');
    }

    /** Valida x-signature de Mercado Pago (igual que validSignature de Node). */
    public static function validSignature(Request $request): bool
    {
        $secret = (string) config('store.mp_webhook_secret');
        if ($secret === '') {
            return true;
        }
        $sig = (string) $request->header('x-signature', '');
        $reqId = (string) $request->header('x-request-id', '');
        $parts = [];
        foreach (explode(',', $sig) as $kv) {
            $p = array_map('trim', explode('=', $kv));
            if (isset($p[0])) {
                $parts[$p[0]] = $p[1] ?? null;
            }
        }
        $body = $request->json()->all();
        $dataId = strtolower((string) (self::queryDataId($request) ?: ($body['data']['id'] ?? '')));
        if (empty($parts['ts']) || empty($parts['v1'])) {
            return false;
        }
        $manifest = "id:{$dataId};request-id:{$reqId};ts:{$parts['ts']};";
        $expected = hash_hmac('sha256', $manifest, $secret);

        return Js::safeEquals($expected, (string) $parts['v1']);
    }

    /** `req.query['data.id']` (PHP convierte el punto en guion bajo; se lee del query crudo). */
    private static function queryDataId(Request $request): ?string
    {
        $qs = (string) $request->server('QUERY_STRING', '');
        foreach (explode('&', $qs) as $pair) {
            [$k, $v] = array_pad(explode('=', $pair, 2), 2, '');
            if (urldecode($k) === 'data.id') {
                return urldecode($v);
            }
        }

        return null;
    }

    public function webhook(Request $request): Response
    {
        if (! self::validSignature($request)) {
            return response('Unauthorized', 401)->header('Content-Type', 'text/plain; charset=utf-8');
        }
        $body = $request->json()->all();
        $type = $request->query('type') ?: ($request->query('topic') ?: ($body['type'] ?? null));
        $paymentId = self::queryDataId($request) ?: ($body['data']['id'] ?? null);

        if ($type === 'payment' && $paymentId) {
            // Responder rápido; procesar después de enviar la respuesta
            defer(function () use ($paymentId) {
                try {
                    $p = MercadoPago::getPayment((string) $paymentId);
                    $order = ! empty($p['external_reference']) ? Order::find($p['external_reference']) : null;
                    if ($order) {
                        OrderService::applyPayment($order, $p);
                    }
                } catch (\Throwable $e) {
                    Log::error('[store] webhook: '.$e->getMessage());
                }
            });
        }

        return response('OK', 200)->header('Content-Type', 'text/plain; charset=utf-8');
    }
}
