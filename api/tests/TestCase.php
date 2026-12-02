<?php

namespace Tests;

use App\Mail\PlainMessage;
use App\Models\Customer;
use App\Models\Order;
use App\Services\Store\Defaults;
use App\Services\Store\SettingsRepository;
use Illuminate\Foundation\Testing\TestCase as BaseTestCase;
use Illuminate\Support\Facades\Mail;

abstract class TestCase extends BaseTestCase
{
    protected function cfg(): array
    {
        return app(SettingsRepository::class)->get();
    }

    /** Modifica la configuración guardada con un callback. */
    protected function setCfg(callable $fn): array
    {
        $cfg = $fn($this->cfg());
        app(SettingsRepository::class)->replace($cfg);

        return $cfg;
    }

    protected function addCoupon(array $coupon): void
    {
        $this->setCfg(function ($cfg) use ($coupon) {
            $cfg['coupons'][] = array_merge([
                'label' => '', 'type' => 'percent', 'value' => 10, 'auto' => false, 'minSubtotal' => 0, 'productIds' => [],
                'startsAt' => '', 'endsAt' => '', 'maxUses' => 0, 'perCustomer' => 0, 'accountOnly' => false,
                'firstOrderOnly' => false, 'active' => true,
            ], $coupon);

            return $cfg;
        });
    }

    protected function item(string $productId = 'nfc-individual', string $variantId = 'lista', mixed $qty = 1): array
    {
        return ['productId' => $productId, 'variantId' => $variantId, 'qty' => $qty];
    }

    protected function quote(array $body, ?string $token = null)
    {
        return $this->api('POST', '/api/store/quote', $body, $token);
    }

    /** Petición JSON con token opcional (reinicia los guards para no arrastrar la sesión anterior). */
    protected function api(string $method, string $uri, array $data = [], ?string $token = null)
    {
        $this->app['auth']->forgetGuards();

        return $this->json($method, $uri, $data, $token ? ['Authorization' => "Bearer {$token}"] : []);
    }

    protected function adminToken(): string
    {
        return $this->postJson('/api/store/admin/login', ['password' => 'test-admin'])->json('token');
    }

    /** Registra un cliente y devuelve [token, customerId]. */
    protected function register(string $email = 'ana@example.com', string $password = 'clave-segura-1'): array
    {
        $r = $this->postJson('/api/store/account/register', ['name' => 'Ana López', 'email' => $email, 'phone' => '7771234567', 'password' => $password]);
        $r->assertOk();
        $this->app['auth']->forgetGuards();

        return [$r->json('token'), $r->json('customer.id')];
    }

    protected function paidOrder(array $over = []): Order
    {
        $doc = array_replace_recursive([
            'id' => 'DST-T'.strtoupper(bin2hex(random_bytes(3))),
            'key' => str_repeat('ab', 12),
            'status' => 'approved',
            'createdAt' => now()->subHour()->toISOString(),
            'updatedAt' => now()->toISOString(),
            'accountId' => null,
            'customer' => ['name' => 'Ana López', 'email' => 'ana@example.com', 'phone' => '7771234567', 'address' => '', 'notes' => ''],
            'billing' => ['mode' => 'ticket'],
            'shippingRequest' => ['method' => 'pickup'],
            'breakdown' => [
                'lines' => [['productId' => 'nfc-individual', 'variantId' => 'lista', 'name' => 'Tarjeta NFC individual', 'variant' => 'Lista para usar', 'unitPrice' => 449, 'qty' => 1, 'total' => 449]],
                'subtotal' => 449, 'discount' => null,
                'shipping' => ['method' => 'pickup', 'available' => true, 'cost' => 0, 'label' => 'Recoger con DASTI', 'distanceKm' => 0],
                'paymentFee' => 0, 'total' => 449, 'estimatedNet' => 428.85, 'estimatedMpFee' => 20.15,
            ],
            'payment' => null,
        ], $over);
        if (array_key_exists('discount', $over['breakdown'] ?? [])) {
            $doc['breakdown']['discount'] = $over['breakdown']['discount'];
        }
        $o = Order::fromDocument($doc);
        $o->save();

        return $o;
    }

    /** Extrae el código de 6 dígitos del último correo enviado a $email. */
    protected function sentCode(string $email): ?string
    {
        $code = null;
        Mail::assertSent(PlainMessage::class, function (PlainMessage $m) use ($email, &$code) {
            if ($m->hasTo($email) && preg_match('/^\s{4}(\d{6})$/m', $m->body, $mm)) {
                $code = $mm[1];

                return true;
            }

            return false;
        });

        return $code;
    }

    protected function defaults(): array
    {
        return Defaults::config();
    }
}
