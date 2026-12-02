<?php

namespace Tests\Feature\Store;

use App\Models\Order;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Http\Client\Request;
use Illuminate\Support\Facades\Http;
use Tests\TestCase;

class CheckoutTest extends TestCase
{
    use RefreshDatabase;

    private function body(array $over = []): array
    {
        return array_replace_recursive([
            'items' => [$this->item('nfc-individual', 'lista', 2)],
            'shipping' => ['method' => 'pickup'],
            'customer' => ['name' => 'Ana López', 'email' => 'Ana@Example.com', 'phone' => '777 123 4567', 'address' => '', 'notes' => ''],
            'billing' => ['mode' => 'ticket'],
        ], $over);
    }

    private function fakeMp(): void
    {
        config(['store.mp_access_token' => 'TEST-123']);
        Http::fake([
            'api.mercadopago.com/checkout/preferences' => Http::response(['id' => 'pref-1', 'init_point' => 'https://mp.test/init/pref-1'], 201),
        ]);
    }

    public function test_requires_mercado_pago_configuration(): void
    {
        $this->postJson('/api/store/checkout', $this->body())->assertStatus(503)
            ->assertExactJson(['ok' => false, 'message' => 'El pago en línea aún no está configurado. Escríbenos por WhatsApp para completar tu pedido.']);
        $this->setCfg(function ($c) {
            $c['payments']['mercadoPago']['enabled'] = false;

            return $c;
        });
        $this->postJson('/api/store/checkout', $this->body())->assertStatus(400)
            ->assertJsonPath('message', 'El pago en línea no está disponible por el momento.');
    }

    public function test_customer_and_billing_validation(): void
    {
        $this->fakeMp();
        $cases = [
            [['customer' => ['name' => 'An']], 'Escribe tu nombre completo.'],
            [['customer' => ['email' => 'nope']], 'Escribe un correo válido.'],
            [['customer' => ['phone' => '12345']], 'Escribe un teléfono de 10 dígitos.'],
            [['billing' => ['mode' => 'invoice', 'rfc' => 'XXX']], 'Revisa tu RFC: debe tener 12 (empresa) o 13 (persona física) caracteres.'],
            [['billing' => ['mode' => 'invoice', 'rfc' => 'LOAA800101AB1', 'name' => 'A']], 'Escribe tu nombre o razón social tal como aparece en tu Constancia de Situación Fiscal.'],
            [['billing' => ['mode' => 'invoice', 'rfc' => 'LOAA800101AB1', 'name' => 'Ana', 'regimen' => '999']], 'Selecciona tu régimen fiscal.'],
            [['billing' => ['mode' => 'invoice', 'rfc' => 'LOAA800101AB1', 'name' => 'Ana', 'regimen' => '612', 'zip' => '123']], 'El código postal fiscal debe tener 5 dígitos.'],
            [['billing' => ['mode' => 'invoice', 'rfc' => 'LOAA800101AB1', 'name' => 'Ana', 'regimen' => '612', 'zip' => '62000', 'usoCfdi' => 'X']], 'Selecciona el uso de CFDI.'],
            [['shipping' => ['method' => 'national']], 'Escribe tu dirección de entrega completa.'],
            [['couponCode' => 'NOEXISTE'], 'Ese código no existe o ya no está vigente.'],
            [['items' => []], 'Tu carrito está vacío.'],
        ];
        foreach ($cases as [$over, $msg]) {
            $body = $this->body($over);
            if (array_key_exists('items', $over)) {
                $body['items'] = $over['items'];
            }
            $this->postJson('/api/store/checkout', $body)->assertStatus(400)->assertExactJson(['ok' => false, 'message' => $msg]);
        }
        Http::assertNothingSent();
        $this->assertSame(0, Order::count());
    }

    public function test_creates_order_and_preference(): void
    {
        $this->fakeMp();
        config(['store.public_api_url' => 'https://api.dasti.test']);
        $r = $this->postJson('/api/store/checkout', $this->body([
            'shipping' => ['method' => 'delivery', 'zoneId' => 'cuautla'],
            'customer' => ['address' => 'Calle 1, Col. Centro, Cuautla, 62740'],
            'billing' => ['mode' => 'invoice', 'rfc' => 'loaa800101ab1', 'name' => 'Ana López', 'regimen' => 612, 'zip' => '62000', 'usoCfdi' => 'g03', 'email' => ''],
        ]));
        $r->assertOk()->assertJson(['ok' => true, 'initPoint' => 'https://mp.test/init/pref-1']);
        $id = $r->json('orderId');
        $this->assertMatchesRegularExpression('/^DST-[0-9A-Z]+-[0-9A-F]{4}$/', $id);
        $this->assertMatchesRegularExpression('/^[0-9a-f]{24}$/', $r->json('key'));

        $o = Order::find($id);
        $this->assertSame('pending', $o->status);
        $this->assertSame('ana@example.com', $o->customer_email);
        $this->assertSame('pref-1', $o->preference_id);
        $this->assertSame('LOAA800101AB1', $o->billing['rfc']);
        $this->assertSame('Personas Físicas con Actividades Empresariales y Profesionales', $o->billing['regimenLabel']);
        $this->assertSame('ana@example.com', $o->billing['email']);
        $this->assertSame(1018, $o->breakdown['total']); // 898 + 120
        $this->assertArrayHasKey('estimatedMpFee', $o->breakdown);
        $this->assertArrayNotHasKey('couponError', $o->breakdown);

        Http::assertSent(function (Request $req) use ($id, $r) {
            $p = $req->data();

            return $req->hasHeader('Authorization', 'Bearer TEST-123')
                && $req->hasHeader('X-Idempotency-Key', $id)
                && $p['external_reference'] === $id
                && $p['notification_url'] === 'https://api.dasti.test/api/store/webhook'
                && $p['back_urls']['success'] === "https://dasti.test/tienda/pedido/{$id}?k=".$r->json('key')
                && $p['items'][0] === ['id' => 'nfc-individual:lista', 'title' => 'Tarjeta NFC individual · Lista para usar', 'quantity' => 2, 'unit_price' => 449, 'currency_id' => 'MXN']
                && $p['items'][1]['id'] === 'envio' && $p['items'][1]['unit_price'] === 120
                && $p['payment_methods']['excluded_payment_types'] === [['id' => 'ticket'], ['id' => 'atm'], ['id' => 'bank_transfer']];
        });
    }

    public function test_discount_sends_single_line_item(): void
    {
        $this->fakeMp();
        $this->addCoupon(['code' => 'PRUEBA15', 'label' => '15% de prueba', 'value' => 15]);
        $r = $this->postJson('/api/store/checkout', $this->body(['couponCode' => 'prueba15']))->assertOk();
        $id = $r->json('orderId');
        Http::assertSent(function (Request $req) use ($id) {
            $items = $req->data()['items'];

            return count($items) === 1
                && $items[0]['id'] === 'pedido'
                && $items[0]['title'] === "Pedido DASTI {$id} · 2 artículo(s), 15% de prueba"
                && $items[0]['unit_price'] == 763.3;
        });
        $this->assertSame('PRUEBA15', Order::find($id)->breakdown['discount']['code']);
    }

    public function test_mercado_pago_failure_returns_502_and_no_order(): void
    {
        config(['store.mp_access_token' => 'TEST-123']);
        Http::fake(['*' => Http::response(['message' => 'invalid'], 400)]);
        $this->postJson('/api/store/checkout', $this->body())->assertStatus(502)
            ->assertExactJson(['ok' => false, 'message' => 'Mercado Pago no respondió. Intenta de nuevo en un momento.']);
        $this->assertSame(0, Order::count());
    }

    public function test_checkout_links_account_when_logged_in(): void
    {
        $this->fakeMp();
        [$token, $id] = $this->register();
        $r = $this->api('POST', '/api/store/checkout', $this->body(), $token)->assertOk();
        $this->assertSame($id, Order::find($r->json('orderId'))->account_id);
    }
}
