<?php

namespace Tests\Feature\Store;

use App\Mail\PlainMessage;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Mail;
use Tests\TestCase;

class AdminTest extends TestCase
{
    use RefreshDatabase;

    public function test_login_and_token_checks(): void
    {
        $this->postJson('/api/store/admin/login', ['password' => 'mala'])->assertStatus(401)->assertExactJson(['ok' => false, 'message' => 'Contraseña incorrecta.']);
        $this->api('GET', '/api/store/admin/config')->assertStatus(401)->assertExactJson(['ok' => false, 'message' => 'Sesión no válida.']);
        $this->api('GET', '/api/store/admin/config', [], 'a.b')->assertStatus(401);
        // un token de cliente no sirve para el panel
        [$customerToken] = $this->register();
        $this->api('GET', '/api/store/admin/orders', [], $customerToken)->assertStatus(401);

        $token = $this->adminToken();
        $this->assertMatchesRegularExpression('/^[\w-]+\.[\w-]+$/', $token);
        $this->api('GET', '/api/store/admin/config', [], $token)->assertOk()
            ->assertJson(['ok' => true, 'mpConfigured' => false, 'webhookSigned' => false])
            ->assertJsonPath('config.coupons.0.code', 'BIENVENIDA10');

        // 12 horas
        $this->travel(12 * 60 + 1)->minutes();
        $this->api('GET', '/api/store/admin/config', [], $token)->assertStatus(401)->assertJsonPath('message', 'Tu sesión expiró. Vuelve a entrar.');
    }

    public function test_panel_disabled_without_password(): void
    {
        config(['store.admin_password' => '']);
        $this->postJson('/api/store/admin/login', ['password' => ''])->assertStatus(503);
        $this->api('GET', '/api/store/admin/orders', [], 'x.y')->assertStatus(503);
    }

    public function test_config_update_conflict_and_validation(): void
    {
        $token = $this->adminToken();
        $full = $this->api('GET', '/api/store/admin/config', [], $token)->json('config');
        $this->assertNull($full['updatedAt']);

        $full['shipping']['tiers'][1]['cost'] = 67;
        $full['payments']['mercadoPago']['passToCustomer'] = true;
        $r = $this->api('PUT', '/api/store/admin/config', ['config' => $full, 'updatedAt' => null], $token)->assertOk();
        $saved = $r->json('config');
        $this->assertSame(67, $saved['shipping']['tiers'][1]['cost']);
        $this->assertFalse($saved['payments']['mercadoPago']['passToCustomer']); // siempre false
        $this->assertMatchesRegularExpression('/^\d{4}-\d\d-\d\dT\d\d:\d\d:\d\d\.\d{3}Z$/', $saved['updatedAt']);
        $this->getJson('/api/store/config')->assertJsonPath('config.shipping.tiers.1.cost', 67)->assertJsonPath('config.updatedAt', $saved['updatedAt']);

        // versión vieja → 409
        $this->api('PUT', '/api/store/admin/config', ['config' => $full, 'updatedAt' => null], $token)->assertStatus(409)
            ->assertExactJson(['ok' => false, 'message' => 'La configuración cambió en otra sesión. Recarga antes de guardar.']);
        // sin updatedAt no se comprueba
        $this->api('PUT', '/api/store/admin/config', ['config' => $saved], $token)->assertOk();

        $cur = $this->api('GET', '/api/store/admin/config', [], $token)->json('config');
        $cases = [
            ['Rango 1, km: debe ser un número entre 0.1 y 2000.', function ($c) { $c['shipping']['tiers'][0]['upToKm'] = 0; return $c; }],
            ['Producto 1 (id): usa sólo minúsculas, números y guiones.', function ($c) { $c['products'][0]['id'] = 'Mal Id'; return $c; }],
            ['Hay productos con el mismo id.', function ($c) { $c['products'][1]['id'] = $c['products'][0]['id']; return $c; }],
            ['Producto 1: agrega al menos un precio.', function ($c) { $c['products'][0]['variants'] = []; return $c; }],
            ['Cupón 1: el código usa de 3 a 24 letras, números o guiones.', function ($c) { $c['coupons'][0]['code'] = 'MAL CODIGO!'; return $c; }],
            ['BIENVENIDA10, porcentaje: debe ser un número entre 1 y 90.', function ($c) { $c['coupons'][0]['value'] = 95; return $c; }],
            ['BIENVENIDA10: la fecha de fin es anterior a la de inicio.', function ($c) { $c['coupons'][0]['startsAt'] = '2026-02-01'; $c['coupons'][0]['endsAt'] = '2026-01-01'; return $c; }],
            ['BIENVENIDA10, fin: usa el formato AAAA-MM-DD.', function ($c) { $c['coupons'][0]['endsAt'] = '01/01/2026'; return $c; }],
            ['Comisión %: debe ser un número entre 0 y 30.', function ($c) { $c['payments']['mercadoPago']['percent'] = 'abc'; return $c; }],
            ['Latitud de origen: debe ser un número entre -90 y 90.', function ($c) { $c['shipping']['origin'] = ['label' => 'x']; return $c; }],
        ];
        foreach ($cases as [$msg, $mut]) {
            $this->api('PUT', '/api/store/admin/config', ['config' => $mut($cur), 'updatedAt' => $cur['updatedAt']], $token)
                ->assertJson(["message" => $msg])->assertStatus(400);
        }
        $this->api('PUT', '/api/store/admin/config', ['config' => 'nada', 'updatedAt' => $cur['updatedAt']], $token)->assertStatus(400)->assertJsonPath('message', 'Configuración inválida.');

        // saneado: imágenes fuera de /img/ se descartan, < > se eliminan, tiers se ordenan, códigos en mayúsculas
        $c = $cur;
        $c['products'][0]['image'] = 'https://malicioso.test/x.png';
        $c['products'][0]['name'] = '<b>Tarjeta</b>';
        $c['shipping']['tiers'] = array_reverse($c['shipping']['tiers']);
        $c['coupons'][0]['code'] = 'bienvenida 10';
        $c['coupons'][0]['productIds'] = ['nfc-individual', 'no-existe'];
        $out = $this->api('PUT', '/api/store/admin/config', ['config' => $c, 'updatedAt' => $cur['updatedAt']], $token)->assertOk()->json('config');
        $this->assertNull($out['products'][0]['image']);
        $this->assertSame('bTarjeta/b', $out['products'][0]['name']);
        $this->assertSame([12, 25, 50], array_column($out['shipping']['tiers'], 'upToKm'));
        $this->assertSame('BIENVENIDA10', $out['coupons'][0]['code']);
        $this->assertSame(['nfc-individual'], $out['coupons'][0]['productIds']);
    }

    public function test_orders_fulfillment_and_customers(): void
    {
        Mail::fake();
        config(['store.mail_enabled' => true]);
        $token = $this->adminToken();
        [, $cid] = $this->register();
        $this->paidOrder(['id' => 'DST-ADM-0001', 'accountId' => $cid, 'fulfillment' => ['status' => 'recibido', 'history' => [['status' => 'recibido', 'at' => '2026-12-01T10:00:00.000Z']]]]);
        $this->paidOrder(['id' => 'DST-ADM-0002', 'status' => 'pending', 'customer' => ['email' => 'x@example.com']]);

        $orders = $this->api('GET', '/api/store/admin/orders', [], $token)->assertOk()->json('orders');
        $this->assertCount(2, $orders);
        $this->assertArrayNotHasKey('key', $orders[0]);
        $this->assertArrayHasKey('estimatedMpFee', $orders[0]['breakdown']);

        $url = '/api/store/admin/orders/DST-ADM-0001/fulfillment';
        $this->api('PATCH', '/api/store/admin/orders/NOPE/fulfillment', ['status' => 'enviado'], $token)->assertStatus(404)->assertJsonPath('message', 'Pedido no encontrado.');
        $this->api('PATCH', $url, ['status' => 'raro'], $token)->assertStatus(400)->assertJsonPath('message', 'Estado no válido.');
        $this->api('PATCH', $url, ['status' => 'enviado', 'trackingUrl' => 'http://inseguro.com'], $token)->assertStatus(400)
            ->assertJsonPath('message', 'El enlace de rastreo debe empezar con https://');

        $r = $this->api('PATCH', $url, ['status' => 'enviado', 'carrier' => 'Estafeta', 'trackingNumber' => '123', 'trackingUrl' => 'https://estafeta.com/r', 'note' => 'Va en camino'], $token)->assertOk();
        $f = $r->json('order.fulfillment');
        $this->assertSame('enviado', $f['status']);
        $this->assertCount(2, $f['history']);
        $this->assertSame('Va en camino', $f['history'][1]['note']);
        $this->assertArrayNotHasKey('key', $r->json('order'));
        Mail::assertSent(PlainMessage::class, fn ($m) => $m->kind === 'fulfillment' && $m->hasTo('ana@example.com')
            && $m->subjectLine === 'Tu pedido DASTI DST-ADM-0001: En camino'
            && str_contains($m->body, 'Paquetería: Estafeta · Guía: 123')
            && str_contains($m->body, 'Consulta tu pedido: https://dasti.test/tienda/pedido/DST-ADM-0001?k='.str_repeat('ab', 12)));

        // mismo estado: no agrega historial ni avisa; notify:false tampoco avisa
        Mail::fake();
        $this->api('PATCH', $url, ['status' => 'enviado', 'note' => 'otra'], $token)->assertOk()->assertJsonCount(2, 'order.fulfillment.history');
        $this->api('PATCH', $url, ['status' => 'entregado', 'notify' => false], $token)->assertOk()->assertJsonCount(3, 'order.fulfillment.history');
        Mail::assertNothingSent();

        // la vista pública refleja el seguimiento
        $this->getJson('/api/store/orders/DST-ADM-0001?k='.str_repeat('ab', 12))->assertJsonPath('order.fulfillment.label', 'Entregado')
            ->assertJsonPath('order.fulfillment.history.1.label', 'En camino');

        $customers = $this->api('GET', '/api/store/admin/customers', [], $token)->assertOk()->json('customers');
        $this->assertSame([['id' => $cid, 'name' => 'Ana López', 'email' => 'ana@example.com', 'phone' => '7771234567', 'emailVerified' => false, 'createdAt' => $customers[0]['createdAt'], 'paidOrders' => 1]], $customers);
    }
}
