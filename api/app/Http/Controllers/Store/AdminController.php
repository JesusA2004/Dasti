<?php

namespace App\Http\Controllers\Store;

use App\Exceptions\StoreError;
use App\Http\Controllers\Controller;
use App\Models\Customer;
use App\Models\Order;
use App\Models\StoreSetting;
use App\Services\Store\AdminToken;
use App\Services\Store\ConfigValidator;
use App\Services\Store\MercadoPago;
use App\Services\Store\OrderPresenter;
use App\Services\Store\SettingsRepository;
use App\Services\Store\StoreMailer;
use App\Support\Js;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;

/** Panel /admin/tienda en /api/store/admin (Authorization: Bearer <token de 12 h>). */
class AdminController extends Controller
{
    public function __construct(private SettingsRepository $settings) {}

    private static function fail(int $status, string $message): JsonResponse
    {
        return StoreController::fail($status, $message);
    }

    public function login(Request $request): JsonResponse
    {
        if ((string) config('store.admin_password') === '') {
            return self::fail(503, 'Panel deshabilitado: define STORE_ADMIN_PASSWORD en api/.env.');
        }
        $given = $request->json('password');
        if (! AdminToken::passwordMatches(is_string($given) ? $given : '')) {
            return self::fail(401, 'Contraseña incorrecta.');
        }

        return response()->json(['ok' => true, 'token' => AdminToken::issue()]);
    }

    public function config(): JsonResponse
    {
        return response()->json([
            'ok' => true,
            'config' => $this->settings->get(),
            'mpConfigured' => MercadoPago::configured(),
            'webhookSigned' => (string) config('store.mp_webhook_secret') !== '',
        ])->header('Cache-Control', 'no-store');
    }

    public function saveConfig(Request $request): JsonResponse
    {
        $body = $request->json()->all();
        $this->settings->get(); // asegura que exista la fila

        try {
            return DB::transaction(function () use ($body) {
                $prev = StoreSetting::lockForUpdate()->find(1)->config;
                if (array_key_exists('updatedAt', $body) && $body['updatedAt'] !== ($prev['updatedAt'] ?? null)) {
                    return self::fail(409, 'La configuración cambió en otra sesión. Recarga antes de guardar.');
                }
                $next = ConfigValidator::validate($body['config'] ?? null, $prev);
                $saved = $this->settings->save($next);

                return response()->json(['ok' => true, 'config' => $saved]);
            });
        } catch (StoreError $e) {
            return self::fail(400, $e->getMessage());
        }
    }

    public function orders(): JsonResponse
    {
        $orders = Order::query()->orderByDesc('created_at')->limit(200)->get()
            ->map(fn (Order $o) => OrderPresenter::adminOrder($o))->all();

        return response()->json(['ok' => true, 'orders' => $orders])->header('Cache-Control', 'no-store');
    }

    public function fulfillment(Request $request, string $id): JsonResponse
    {
        $order = Order::find(Js::clean($id, 40));
        if (! $order) {
            return self::fail(404, 'Pedido no encontrado.');
        }
        $b = $request->json()->all();
        $status = Js::clean($b['status'] ?? null, 20);
        if (! isset(OrderPresenter::FULFILLMENT[$status])) {
            return self::fail(400, 'Estado no válido.');
        }
        $url = Js::clean($b['trackingUrl'] ?? null, 300);
        if ($url !== '' && ! str_starts_with($url, 'https://')) {
            return self::fail(400, 'El enlace de rastreo debe empezar con https://');
        }
        $prev = $order->fulfillment ?: ['history' => []];
        $changed = ($prev['status'] ?? null) !== $status;
        $note = Js::clean($b['note'] ?? null, 300);
        $now = Js::nowIso();
        $history = $prev['history'] ?? [];
        if ($changed) {
            $history[] = ['status' => $status, 'at' => $now, 'note' => $note];
        }
        $order->fulfillment = [
            'status' => $status,
            'carrier' => Js::clean($b['carrier'] ?? null, 60),
            'trackingNumber' => Js::clean($b['trackingNumber'] ?? null, 80),
            'trackingUrl' => $url,
            'note' => $note,
            'history' => $history,
        ];
        $order->timestamps = false;
        $order->updated_at = Js::parseIso($now);
        $order->save();
        if ($changed && ($b['notify'] ?? null) !== false) {
            StoreMailer::notifyFulfillment($order);
        }

        return response()->json(['ok' => true, 'order' => OrderPresenter::adminOrder($order)]);
    }

    public function customers(): JsonResponse
    {
        $paid = Order::query()->whereIn('status', Order::PAID)->get(['account_id', 'customer_email']);
        $customers = Customer::query()->orderBy('created_at')->get()->map(fn (Customer $c) => [
            'id' => $c->id,
            'name' => $c->name,
            'email' => $c->email,
            'phone' => (string) $c->phone,
            'emailVerified' => $c->isVerified(),
            'createdAt' => Js::iso($c->created_at),
            'paidOrders' => $paid->filter(fn ($o) => $o->account_id === $c->id || $o->customer_email === $c->email)->count(),
        ])->all();

        return response()->json(['ok' => true, 'customers' => $customers])->header('Cache-Control', 'no-store');
    }
}
