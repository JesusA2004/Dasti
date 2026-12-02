<?php

namespace Tests\Feature\Store;

use App\Exceptions\StoreError;
use App\Services\Store\Pricing;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class PricingTest extends TestCase
{
    use RefreshDatabase;

    public function test_haversine_and_mp_fee_helpers(): void
    {
        // Jiutepec → Cuernavaca ≈ 6.7 km en línea recta
        $d = Pricing::haversineKm(['lat' => 18.8817, 'lng' => -99.1772], ['lat' => 18.9242, 'lng' => -99.2216]);
        $this->assertEqualsWithDelta(6.69, $d, 0.05);
        $fee = ['percent' => 3.49, 'fixed' => 4, 'ivaPct' => 16];
        $this->assertSame(45.12, Pricing::mpFeeOn(1000, $fee)); // (34.9 + 4) × 1.16
        $gross = Pricing::grossUp(1000, $fee);
        $this->assertEqualsWithDelta(1000, $gross - Pricing::mpFeeOn($gross, $fee), 0.02);
    }

    public function test_pickup_quote_and_public_breakdown_hides_fees(): void
    {
        $r = $this->quote(['items' => [$this->item('nfc-individual', 'lista', 2)], 'shipping' => ['method' => 'pickup']]);
        $r->assertOk()->assertJson(['ok' => true, 'breakdown' => [
            'subtotal' => 898, 'total' => 898, 'paymentFee' => 0, 'discount' => null, 'couponError' => null,
            'shipping' => ['method' => 'pickup', 'available' => true, 'cost' => 0, 'label' => 'Recoger con DASTI', 'distanceKm' => 0],
            'lines' => [['productId' => 'nfc-individual', 'variantId' => 'lista', 'unitPrice' => 449, 'qty' => 2, 'total' => 898]],
        ]]);
        $this->assertArrayNotHasKey('estimatedMpFee', $r->json('breakdown'));
        $this->assertArrayNotHasKey('estimatedNet', $r->json('breakdown'));
    }

    public function test_delivery_by_zone_uses_tiers(): void
    {
        $cfg = $this->cfg();
        // Cuernavaca: 6.69 km × 1.3 ≈ 8.7 km → Zona local ($0)
        $s = Pricing::computeShipping(['method' => 'delivery', 'zoneId' => 'cuernavaca'], $cfg, 449);
        $this->assertSame(['method' => 'delivery', 'available' => true, 'cost' => 0, 'distanceKm' => 8.64, 'label' => 'Zona local'], $s);
        // Cuautla: más lejos → Zona metropolitana o Morelos centro
        $s = Pricing::computeShipping(['method' => 'delivery', 'zoneId' => 'cuautla'], $cfg, 449);
        $this->assertTrue($s['available']);
        $this->assertSame('Morelos centro', $s['label']);
        $this->assertSame(120, $s['cost']);
        // Coordenadas directas
        $s = Pricing::computeShipping(['method' => 'delivery', 'lat' => 18.95, 'lng' => -99.25], $cfg, 449);
        $this->assertTrue($s['available']);
    }

    public function test_delivery_errors_and_out_of_range(): void
    {
        $cfg = $this->cfg();
        $this->assertSame('Zona no reconocida.', Pricing::computeShipping(['method' => 'delivery', 'zoneId' => 'nada'], $cfg, 0)['reason']);
        $this->assertSame('Indica tu zona o ubicación.', Pricing::computeShipping(['method' => 'delivery'], $cfg, 0)['reason']);
        // CDMX: fuera del último rango
        $s = Pricing::computeShipping(['method' => 'delivery', 'lat' => 19.4326, 'lng' => -99.1332], $cfg, 0);
        $this->assertFalse($s['available']);
        $this->assertMatchesRegularExpression('/^Tu ubicación está a ~\d+ km\. Para esa distancia usa envío nacional o escríbenos\.$/', $s['reason']);

        $r = $this->quote(['items' => [$this->item()], 'shipping' => ['method' => 'delivery', 'lat' => 19.4326, 'lng' => -99.1332]]);
        $r->assertStatus(400)->assertJson(['ok' => false]);
        $this->assertStringStartsWith('Tu ubicación está a ~', $r->json('message'));
    }

    public function test_national_and_free_over(): void
    {
        $r = $this->quote(['items' => [$this->item()], 'shipping' => ['method' => 'national']]);
        $r->assertOk()->assertJsonPath('breakdown.shipping.cost', 180)->assertJsonPath('breakdown.total', 629);

        $this->setCfg(function ($c) {
            $c['shipping']['freeOver'] = 400;

            return $c;
        });
        // freeOver no aplica a nacional salvo que se indique
        $this->quote(['items' => [$this->item()], 'shipping' => ['method' => 'national']])->assertJsonPath('breakdown.shipping.cost', 180);
        $this->quote(['items' => [$this->item()], 'shipping' => ['method' => 'delivery', 'zoneId' => 'cuautla']])->assertJsonPath('breakdown.shipping.cost', 0);
        $this->setCfg(function ($c) {
            $c['shipping']['freeOverAppliesToNational'] = true;

            return $c;
        });
        $this->quote(['items' => [$this->item()], 'shipping' => ['method' => 'national']])->assertJsonPath('breakdown.shipping.cost', 0);
    }

    public function test_disabled_methods_and_cart_errors(): void
    {
        $this->setCfg(function ($c) {
            $c['shipping']['pickup']['enabled'] = false;
            $c['shipping']['national']['enabled'] = false;
            $c['products'][1]['sellOnline'] = false;
            $c['products'][2]['active'] = false;

            return $c;
        });
        $cases = [
            [[], ['method' => 'pickup'], 'Tu carrito está vacío.'],
            [[$this->item()], ['method' => 'pickup'], 'La recolección no está disponible.'],
            [[$this->item()], ['method' => 'national'], 'Los envíos nacionales no están disponibles en línea.'],
            [[$this->item('nfc-impulso')], ['method' => 'delivery', 'zoneId' => 'jiutepec'], 'Combo Impulso se cotiza directamente con DASTI.'],
            [[$this->item('nfc-conecta')], ['method' => 'delivery', 'zoneId' => 'jiutepec'], 'Uno de los productos ya no está disponible.'],
            [[$this->item('nfc-individual', 'x')], ['method' => 'delivery', 'zoneId' => 'jiutepec'], 'Selecciona una opción para Tarjeta NFC individual.'],
            [[$this->item('nfc-individual', 'lista', 11)], ['method' => 'delivery', 'zoneId' => 'jiutepec'], 'Cantidad no válida para Tarjeta NFC individual.'],
            [[$this->item('nfc-individual', 'lista', 'abc')], ['method' => 'delivery', 'zoneId' => 'jiutepec'], 'Cantidad no válida para Tarjeta NFC individual.'],
        ];
        foreach ($cases as [$items, $ship, $msg]) {
            $this->quote(['items' => $items, 'shipping' => $ship])->assertStatus(400)->assertExactJson(['ok' => false, 'message' => $msg]);
        }
        // qty "2" como texto y 2.7 se truncan como en JS
        $this->quote(['items' => [$this->item('nfc-individual', 'lista', '2')], 'shipping' => ['method' => 'delivery', 'zoneId' => 'jiutepec']])->assertJsonPath('breakdown.subtotal', 898);
        $this->quote(['items' => [$this->item('nfc-individual', 'lista', 2.7)], 'shipping' => ['method' => 'delivery', 'zoneId' => 'jiutepec']])->assertJsonPath('breakdown.lines.0.qty', 2);
    }

    public function test_store_disabled(): void
    {
        $this->setCfg(function ($c) {
            $c['store']['enabled'] = false;

            return $c;
        });
        $this->expectException(StoreError::class);
        Pricing::computeOrder([$this->item()], ['method' => 'pickup'], $this->cfg());
    }

    public function test_public_config_has_no_secrets(): void
    {
        $r = $this->getJson('/api/store/config')->assertOk()->assertHeaderContains('Cache-Control', 'no-store');
        $c = $r->json('config');
        $this->assertFalse($c['payments']['mercadoPago']['enabled']); // sin MP_ACCESS_TOKEN
        $this->assertFalse($c['payments']['mercadoPago']['configured']);
        $this->assertSame(['id' => 'cuernavaca', 'name' => 'Cuernavaca'], $c['shipping']['zones'][0]);
        $this->assertSame('Jiutepec, Morelos', $c['shipping']['originLabel']);
        $this->assertArrayNotHasKey('coupons', $c);
        $this->assertArrayNotHasKey('origin', $c['shipping']);
        $this->assertFalse($c['couponsEnabled']); // BIENVENIDA10 está apagado
        $this->assertCount(4, $c['products']);
    }
}
