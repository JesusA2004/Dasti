<?php

namespace Tests\Feature\Store;

use App\Mail\PlainMessage;
use App\Models\Order;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Http;
use Illuminate\Support\Facades\Mail;
use Tests\TestCase;

class WebhookAndTrackingTest extends TestCase
{
    use RefreshDatabase;

    protected function setUp(): void
    {
        parent::setUp();
        $this->withoutDefer();
    }

    private function pending(): Order
    {
        return $this->paidOrder(['id' => 'DST-ABC-1234', 'status' => 'pending', 'billing' => ['mode' => 'invoice', 'rfc' => 'LOAA800101AB1', 'name' => 'ANA', 'regimen' => '612', 'regimenLabel' => 'x', 'zip' => '62000', 'usoCfdi' => 'G03', 'usoCfdiLabel' => 'y', 'email' => 'ana@example.com']]);
    }

    private function payment(array $over = []): array
    {
        return array_merge([
            'id' => 987654, 'status' => 'approved', 'status_detail' => 'accredited', 'payment_method_id' => 'visa',
            'payment_type_id' => 'credit_card', 'transaction_amount' => 449, 'installments' => 1,
            'date_approved' => '2026-12-02T10:00:00.000-06:00', 'external_reference' => 'DST-ABC-1234',
        ], $over);
    }

    private function sign(string $secret, string $dataId, string $requestId, string $ts): string
    {
        return "ts={$ts},v1=".hash_hmac('sha256', "id:{$dataId};request-id:{$requestId};ts:{$ts};", $secret);
    }

    public function test_signature_validation(): void
    {
        config(['store.mp_webhook_secret' => 'whsec', 'store.mp_access_token' => 'TEST']);
        Http::fake(['api.mercadopago.com/v1/payments/987654' => Http::response($this->payment())]);
        $this->pending();

        $this->postJson('/api/store/webhook?type=payment&data.id=987654', ['type' => 'payment', 'data' => ['id' => '987654']])->assertStatus(401);
        $this->postJson('/api/store/webhook?type=payment&data.id=987654', [], ['x-signature' => 'ts=1,v1=deadbeef', 'x-request-id' => 'r1'])->assertStatus(401);
        // firma calculada sobre otro id
        $this->postJson('/api/store/webhook?type=payment&data.id=987654', [], ['x-signature' => $this->sign('whsec', '111', 'r1', '1700000000'), 'x-request-id' => 'r1'])->assertStatus(401);
        $this->assertSame('pending', Order::find('DST-ABC-1234')->status);

        $this->postJson('/api/store/webhook?type=payment&data.id=987654', [], ['x-signature' => $this->sign('whsec', '987654', 'r1', '1700000000'), 'x-request-id' => 'r1'])
            ->assertOk();
        $o = Order::find('DST-ABC-1234');
        $this->assertSame('approved', $o->status);
        $this->assertSame(987654, $o->payment['id']);
        $this->assertSame('recibido', $o->fulfillment['status']);
        $this->assertCount(1, $o->fulfillment['history']);
    }

    public function test_body_data_id_and_no_secret(): void
    {
        config(['store.mp_access_token' => 'TEST']);
        Http::fake(['api.mercadopago.com/v1/payments/987654' => Http::response($this->payment(['transaction_amount' => 300]))]);
        $this->pending();
        // sin secreto, se acepta; importe distinto → "review"
        $this->postJson('/api/store/webhook', ['type' => 'payment', 'data' => ['id' => 987654]])->assertOk();
        $this->assertSame('review', Order::find('DST-ABC-1234')->status);
        // otros tipos se ignoran
        $this->postJson('/api/store/webhook?topic=merchant_order&id=1')->assertOk();
    }

    public function test_paid_order_sends_ticket_and_notice_once(): void
    {
        Mail::fake();
        config(['store.mp_access_token' => 'TEST', 'store.mail_enabled' => true]);
        Http::fake(['api.mercadopago.com/v1/payments/987654' => Http::response($this->payment())]);
        $this->pending();
        $this->postJson('/api/store/webhook', ['type' => 'payment', 'data' => ['id' => '987654']])->assertOk();
        $this->postJson('/api/store/webhook', ['type' => 'payment', 'data' => ['id' => '987654']])->assertOk();
        Mail::assertSent(PlainMessage::class, 2);
        Mail::assertSent(PlainMessage::class, fn ($m) => $m->kind === 'ticket' && $m->hasTo('ana@example.com')
            && $m->subjectLine === 'Tu ticket de compra DASTI · DST-ABC-1234'
            && str_contains($m->body, 'Total pagado: $449.00 MXN (IVA incluido)')
            && str_contains($m->body, 'Factura: la emitiremos con los datos fiscales que nos compartiste y la enviaremos a ana@example.com.'));
        Mail::assertSent(PlainMessage::class, fn ($m) => $m->kind === 'paid-notice' && $m->hasTo('dasti@example.test')
            && str_contains($m->body, "FACTURA SOLICITADA\nRFC: LOAA800101AB1")
            && str_contains($m->body, 'Comisión Mercado Pago estimada (absorbe DASTI): $20.15'));
    }

    public function test_order_lookup_by_key_and_payment_search(): void
    {
        $this->pending();
        $this->getJson('/api/store/orders/DST-ABC-1234?k=mal')->assertStatus(404)->assertExactJson(['ok' => false, 'message' => 'No encontramos ese pedido.']);
        $this->getJson('/api/store/orders/DST-ABC-1234')->assertStatus(404);
        $key = str_repeat('ab', 12);
        $r = $this->getJson("/api/store/orders/DST-ABC-1234?k={$key}")->assertOk()->assertHeaderContains('Cache-Control', 'no-store');
        $o = $r->json('order');
        $this->assertSame(['id', 'status', 'createdAt', 'customerName', 'breakdown', 'delivery', 'billing', 'payment', 'fulfillment'], array_keys($o));
        $this->assertSame('Ana', $o['customerName']);
        $this->assertSame(['mode' => 'invoice', 'rfc' => 'LOAA•••••AB1', 'email' => 'ana@example.com'], $o['billing']);
        $this->assertArrayNotHasKey('estimatedMpFee', $o['breakdown']);
        $this->assertArrayNotHasKey('key', $o);

        // con MP configurado, consulta el pago si no está aprobado
        config(['store.mp_access_token' => 'TEST']);
        Http::fake(['api.mercadopago.com/v1/payments/search*' => Http::response(['results' => [$this->payment()]])]);
        $this->getJson("/api/store/orders/DST-ABC-1234?k={$key}")->assertJsonPath('order.status', 'approved')
            ->assertJsonPath('order.fulfillment.label', 'Pedido recibido')
            ->assertJsonPath('order.payment.method', 'visa');
    }

    public function test_track_by_id_and_email(): void
    {
        $this->pending();
        $this->postJson('/api/store/track', ['orderId' => 'dst-abc-1234', 'email' => 'otro@example.com'])->assertStatus(404)
            ->assertExactJson(['ok' => false, 'message' => 'No encontramos un pedido con ese número y correo.']);
        $this->postJson('/api/store/track', ['orderId' => ' dst-abc-1234 ', 'email' => 'ANA@example.com'])->assertOk()
            ->assertJsonPath('order.id', 'DST-ABC-1234')->assertJsonPath('key', str_repeat('ab', 12));
    }
}
