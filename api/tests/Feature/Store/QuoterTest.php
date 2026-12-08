<?php

namespace Tests\Feature\Store;

use App\Models\StoreSetting;
use App\Services\Store\Defaults;
use App\Services\Store\QuoterCatalog;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class QuoterTest extends TestCase
{
    use RefreshDatabase;

    private static function tier(array $quoter, string $service, string $tier): ?int
    {
        foreach ($quoter['services'] as $s) {
            if ($s['id'] === $service) {
                foreach ($s['tiers'] as $t) {
                    if ($t['id'] === $tier) {
                        return $t['price'];
                    }
                }
            }
        }

        return null;
    }

    public function test_public_config_exposes_default_quoter_prices(): void
    {
        $q = $this->getJson('/api/store/config')->assertOk()->json('config.quoter');
        $this->assertSame(6000, self::tier($q, 'web', 'landing'));
        $this->assertSame(32000, self::tier($q, 'equipment', 'alto-rendimiento'));
        $this->assertSame([['id' => 'estandar', 'price' => 7500], ['id' => 'prioritaria', 'price' => 9000]], $q['services'][2]['monthly']);
        $this->assertSame([1, 3, 6, 11, 21], array_column($q['volumeDiscounts'], 'minQty'));
        $this->assertSame([0, 5, 8, 10, 15], array_column($q['volumeDiscounts'], 'percent'));
    }

    public function test_existing_config_without_quoter_gets_defaults_merged(): void
    {
        $old = Defaults::config();
        unset($old['quoter']);
        $old['updatedAt'] = '2026-12-01T10:00:00.000Z';
        $old['shipping']['national']['cost'] = 222;
        StoreSetting::create(['id' => 1, 'config' => $old, 'updated_at' => null]);

        $token = $this->adminToken();
        $cfg = $this->api('GET', '/api/store/admin/config', [], $token)->assertOk()->json('config');
        $this->assertSame(222, $cfg['shipping']['national']['cost']);
        $this->assertEquals(QuoterCatalog::defaults(), $cfg['quoter']);

        // Una pantalla que guarda sin `quoter` no lo borra
        $body = $cfg;
        unset($body['quoter']);
        $saved = $this->api('PUT', '/api/store/admin/config', ['config' => $body, 'updatedAt' => $cfg['updatedAt']], $token)->assertOk()->json('config');
        $this->assertEquals(QuoterCatalog::defaults(), $saved['quoter']);
    }

    public function test_partial_saved_quoter_keeps_edits_and_fills_missing(): void
    {
        $cfg = Defaults::config();
        $cfg['quoter'] = [
            'services' => [
                ['id' => 'web', 'tiers' => [['id' => 'landing', 'price' => 7000], ['id' => 'ya-no-existe', 'price' => 1]], 'note' => 'Hosting aparte'],
                ['id' => 'servicio-viejo', 'tiers' => []],
            ],
        ];
        StoreSetting::create(['id' => 1, 'config' => $cfg, 'updated_at' => null]);

        $q = $this->getJson('/api/store/config')->json('config.quoter');
        $this->assertSame(7000, self::tier($q, 'web', 'landing'));
        $this->assertSame(12000, self::tier($q, 'web', 'corporativo'));
        $this->assertNull(self::tier($q, 'web', 'ya-no-existe'));
        $this->assertSame('Hosting aparte', $q['services'][0]['note']);
        $this->assertNotContains('servicio-viejo', array_column($q['services'], 'id'));
        $this->assertCount(9, $q['services']);
        $this->assertCount(5, $q['volumeDiscounts']);
    }

    public function test_admin_edits_quoter_and_validation(): void
    {
        $token = $this->adminToken();
        $cur = $this->api('GET', '/api/store/admin/config', [], $token)->json('config');

        $c = $cur;
        $c['quoter']['services'][0]['tiers'][0]['price'] = 6500;
        $c['quoter']['services'][2]['monthly'][1]['price'] = '9900';
        $c['quoter']['services'][2]['note'] = '  <b>Cuenta adicional</b>: $80/mes.  ';
        $c['quoter']['volumeDiscounts'] = [['minQty' => 10, 'percent' => 12], ['minQty' => 1, 'percent' => 0], ['minQty' => 4, 'percent' => 6]];
        $saved = $this->api('PUT', '/api/store/admin/config', ['config' => $c, 'updatedAt' => $cur['updatedAt']], $token)->assertOk()->json('config');
        $this->assertSame(6500, self::tier($saved['quoter'], 'web', 'landing'));
        $this->assertSame(9900, $saved['quoter']['services'][2]['monthly'][1]['price']);
        $this->assertSame('bCuenta adicional/b: $80/mes.', $saved['quoter']['services'][2]['note']);
        $this->assertSame([1, 4, 10], array_column($saved['quoter']['volumeDiscounts'], 'minQty'));

        $this->getJson('/api/store/config')->assertJsonPath('config.quoter.services.0.tiers.0.price', 6500)
            ->assertJsonPath('config.quoter.volumeDiscounts.2.percent', 12);

        $cases = [
            ['Cotizador, Desarrollo web: precio de la opción 1: debe ser un número entre 0 y 5000000.', fn ($c) => self::set($c, 'services.0.tiers.0.price', -1)],
            ['Cotizador, Desarrollo web: precio de la opción 1: debe ser un número entre 0 y 5000000.', fn ($c) => self::set($c, 'services.0.tiers.0.price', 'abc')],
            ['Cotizador, Correos corporativos: mensualidad 1: debe ser un número entre 0 y 5000000.', fn ($c) => self::set($c, 'services.2.monthly.0.price', 9e9)],
            ['Descuento por volumen, escalón 1: porcentaje: debe ser un número entre 0 y 50.', fn ($c) => self::set($c, 'volumeDiscounts.0.percent', 60)],
            ['Descuento por volumen, escalón 2: equipos: debe ser un número entre 1 y 9999.', fn ($c) => self::set($c, 'volumeDiscounts.1.minQty', 0)],
            ['Descuento por volumen: hay dos escalones que empiezan en la misma cantidad de equipos.', fn ($c) => self::set($c, 'volumeDiscounts.1.minQty', 1)],
            ['Cotizador: la tabla de descuentos por volumen no es válida.', fn ($c) => self::set($c, 'volumeDiscounts', 'x')],
            ['Cotizador: datos inválidos.', function ($c) { $c['quoter'] = 'x'; return $c; }],
        ];
        foreach ($cases as [$msg, $mut]) {
            $this->api('PUT', '/api/store/admin/config', ['config' => $mut($saved), 'updatedAt' => $saved['updatedAt']], $token)
                ->assertStatus(400)->assertJsonPath('message', $msg);
        }

        // nota larga se recorta; sin descuentos es válido
        $c = self::set($saved, 'services.0.note', str_repeat('a', 900));
        $c['quoter']['volumeDiscounts'] = [];
        $out = $this->api('PUT', '/api/store/admin/config', ['config' => $c, 'updatedAt' => $saved['updatedAt']], $token)->assertOk()->json('config');
        $this->assertSame(400, mb_strlen($out['quoter']['services'][0]['note']));
        $this->assertSame([], $out['quoter']['volumeDiscounts']);
        $this->getJson('/api/store/config')->assertJsonPath('config.quoter.volumeDiscounts', []);
    }

    private static function set(array $cfg, string $path, mixed $value): array
    {
        $ref = &$cfg['quoter'];
        foreach (explode('.', $path) as $k) {
            $ref = &$ref[$k];
        }
        $ref = $value;

        return $cfg;
    }
}
