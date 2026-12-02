<?php

namespace Tests\Feature\Store;

use App\Services\Store\Coupons;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Carbon;
use Tests\TestCase;

class CouponsTest extends TestCase
{
    use RefreshDatabase;

    private function q(string $code, array $extra = [], ?string $token = null, int $qty = 1, string $product = 'nfc-individual')
    {
        return $this->quote(array_merge(['items' => [$this->item($product, 'lista', $qty)], 'shipping' => ['method' => 'pickup'], 'couponCode' => $code], $extra), $token);
    }

    public function test_typed_percent_coupon_and_normalization(): void
    {
        $this->addCoupon(['code' => 'PRUEBA15', 'label' => '15% de prueba', 'value' => 15]);
        $r = $this->q(' prueba 15 ', [], null, 2)->assertOk();
        $r->assertJsonPath('breakdown.discount', ['code' => 'PRUEBA15', 'label' => '15% de prueba', 'amount' => 134.7, 'auto' => false]);
        $r->assertJsonPath('breakdown.total', 763.3);
        $r->assertJsonPath('breakdown.couponError', null);
        $this->assertTrue($this->getJson('/api/store/config')->json('config.couponsEnabled'));
    }

    public function test_invalid_or_inactive_codes_return_coupon_error_in_quote(): void
    {
        $this->q('NOEXISTE')->assertOk()->assertJsonPath('breakdown.couponError', 'Ese código no existe o ya no está vigente.')->assertJsonPath('breakdown.discount', null);
        // BIENVENIDA10 existe pero está apagado
        $this->q('BIENVENIDA10')->assertJsonPath('breakdown.couponError', 'Ese código no existe o ya no está vigente.');
    }

    public function test_dates_in_mexico_city(): void
    {
        Carbon::setTestNow(Carbon::parse('2026-12-02 05:00:00', 'UTC')); // 1 dic 23:00 en CDMX
        $this->addCoupon(['code' => 'FUTURO', 'startsAt' => '2026-12-02']);
        $this->addCoupon(['code' => 'VIEJO', 'endsAt' => '2026-11-30']);
        $this->addCoupon(['code' => 'HOY', 'startsAt' => '2026-12-01', 'endsAt' => '2026-12-01']);
        $this->assertSame('2026-12-01', Coupons::todayMx());
        $this->q('FUTURO')->assertJsonPath('breakdown.couponError', 'Ese código todavía no está vigente.');
        $this->q('VIEJO')->assertJsonPath('breakdown.couponError', 'Ese código ya venció.');
        $this->q('HOY')->assertJsonPath('breakdown.discount.code', 'HOY');
        Carbon::setTestNow();
    }

    public function test_min_subtotal_product_ids_and_fixed(): void
    {
        $this->addCoupon(['code' => 'MIN1500', 'minSubtotal' => 1500]);
        $this->q('MIN1500')->assertJsonPath('breakdown.couponError', 'Este código aplica en compras desde $1,500.');

        $this->addCoupon(['code' => 'SOLOCONECTA', 'productIds' => ['nfc-conecta']]);
        $this->q('SOLOCONECTA')->assertJsonPath('breakdown.couponError', 'Este código no aplica a los productos de tu carrito.');
        $this->q('SOLOCONECTA', [], null, 1, 'nfc-conecta')->assertJsonPath('breakdown.discount.amount', 149.9);

        $this->addCoupon(['code' => 'MENOS100', 'type' => 'fixed', 'value' => 100, 'label' => '']);
        $this->q('MENOS100')->assertJsonPath('breakdown.discount.amount', 100)->assertJsonPath('breakdown.discount.label', 'MENOS100');
    }

    public function test_minimum_charge_of_ten_pesos(): void
    {
        $this->addCoupon(['code' => 'TODO', 'type' => 'fixed', 'value' => 5000]);
        $r = $this->q('TODO');
        $r->assertJsonPath('breakdown.discount.amount', 439)->assertJsonPath('breakdown.total', 10);
    }

    public function test_account_only_and_auto_promotions(): void
    {
        $this->addCoupon(['code' => 'CUENTA', 'accountOnly' => true]);
        $this->addCoupon(['code' => 'PROMOCUENTA', 'label' => '10% en tu compra con tu cuenta', 'auto' => true, 'accountOnly' => true, 'value' => 10]);
        $this->q('CUENTA')->assertJsonPath('breakdown.couponError', 'Inicia sesión en tu cuenta para usar este código.');
        // la promo automática no aparece sin sesión
        $this->q('')->assertJsonPath('breakdown.discount', null);
        // una promo automática no se puede escribir como código
        $this->q('PROMOCUENTA')->assertJsonPath('breakdown.couponError', 'Ese código no existe o ya no está vigente.');

        [$token] = $this->register();
        $this->q('', [], $token)->assertJsonPath('breakdown.discount', ['code' => 'PROMOCUENTA', 'label' => '10% en tu compra con tu cuenta', 'amount' => 44.9, 'auto' => true]);

        // un solo descuento: gana el mayor (código de 15% vs promo de 10%)
        $this->addCoupon(['code' => 'QUINCE', 'value' => 15]);
        $this->q('QUINCE', [], $token)->assertJsonPath('breakdown.discount.code', 'QUINCE');
        $this->addCoupon(['code' => 'CINCO', 'value' => 5]);
        $this->q('CINCO', [], $token)->assertJsonPath('breakdown.discount.code', 'PROMOCUENTA');

        $promos = $this->getJson('/api/store/config')->json('config.promotions');
        $this->assertSame([['label' => '10% en tu compra con tu cuenta', 'type' => 'percent', 'value' => 10, 'minSubtotal' => 0, 'endsAt' => null, 'accountOnly' => true]], $promos);
    }

    public function test_usage_limits_count_paid_orders(): void
    {
        $this->addCoupon(['code' => 'UNAVEZ', 'perCustomer' => 1]);
        $this->addCoupon(['code' => 'DOS', 'maxUses' => 2]);
        $this->addCoupon(['code' => 'PRIMERA', 'firstOrderOnly' => true]);
        $discount = fn ($code) => ['breakdown' => ['discount' => ['code' => $code, 'label' => $code, 'amount' => 10, 'auto' => false]]];

        $this->q('PRIMERA', ['email' => 'ana@example.com'])->assertJsonPath('breakdown.discount.code', 'PRIMERA');
        // un pedido pendiente no cuenta
        $this->paidOrder(['status' => 'pending'] + $discount('UNAVEZ'));
        $this->q('UNAVEZ', ['email' => 'ana@example.com'])->assertJsonPath('breakdown.discount.code', 'UNAVEZ');

        $this->paidOrder($discount('UNAVEZ'));
        $this->q('UNAVEZ', ['email' => 'ANA@example.com'])->assertJsonPath('breakdown.couponError', 'Ya usaste este código.');
        $this->q('UNAVEZ', ['email' => 'otro@example.com'])->assertJsonPath('breakdown.discount.code', 'UNAVEZ');
        $this->q('PRIMERA', ['email' => 'ana@example.com'])->assertJsonPath('breakdown.couponError', 'Este código es sólo para tu primera compra.');

        $this->paidOrder(['status' => 'review', 'customer' => ['email' => 'b@example.com']] + $discount('DOS'));
        $this->q('DOS')->assertJsonPath('breakdown.discount.code', 'DOS');
        $this->paidOrder(['customer' => ['email' => 'c@example.com']] + $discount('DOS'));
        $this->q('DOS')->assertJsonPath('breakdown.couponError', 'Este código ya se agotó.');
    }
}
