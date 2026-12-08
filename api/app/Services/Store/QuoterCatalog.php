<?php

namespace App\Services\Store;

use App\Exceptions\StoreError;
use App\Support\Js;

/**
 * Precios del cotizador de servicios (/cotizador), editables en /admin/tienda → Cotizador.
 *
 * Vive dentro de la configuración de la tienda (config.quoter). La estructura del
 * catálogo (servicios, opciones, nombres, iconos) está en el sitio, en
 * src/data/quoter.ts; aquí sólo se guardan los valores editables, ligados por id:
 *
 *   quoter = {
 *     services: [{ id, tiers: [{ id, price }], monthly: [{ id, price }], note }],
 *     volumeDiscounts: [{ minQty, percent }],   // equipos de cómputo
 *   }
 *
 * Las opciones «por alcance» (sin precio fijo) no se guardan.
 * DEFAULTS = precios autorizados del 8 dic 2026; deben coincidir con src/data/quoter.ts.
 */
final class QuoterCatalog
{
    public const MAX_PRICE = 5000000;

    public const MAX_DISCOUNT = 50;

    public const MAX_NOTE = 400;

    public const MAX_DISCOUNT_ROWS = 10;

    /** id => [nombre (sólo para mensajes), opciones con precio, mensualidades, nota] */
    private const SERVICES = [
        'web' => [
            'name' => 'Desarrollo web',
            'tiers' => ['landing' => 6000, 'corporativo' => 12000, 'corporativo-avanzado' => 18000, 'personalizado' => 25000],
            'monthly' => [],
            'note' => '',
        ],
        'software' => [
            'name' => 'Software a medida',
            'tiers' => ['basico' => 25000, 'administrativo' => 45000, 'modulos' => 80000],
            'monthly' => [],
            'note' => '',
        ],
        'email' => [
            'name' => 'Correos corporativos',
            'tiers' => ['implementacion' => 20000],
            'monthly' => ['estandar' => 7500, 'prioritaria' => 9000],
            'note' => 'La administración mensual es obligatoria e incluye soporte continuo, gestión de cuentas y renovaciones. Cuenta adicional: $70/mes. 10 GB adicionales: $150/mes.',
        ],
        'network' => [
            'name' => 'Redes e infraestructura',
            'tiers' => ['diagnostico' => 1500, 'configuracion' => 3500, 'mesh-basico' => 10500, 'mesh-oficina' => 15800, 'mesh-empresarial' => 24000, 'nodo-adicional' => 5000],
            'monthly' => [],
            'note' => 'Los sistemas mesh permiten cubrir toda la empresa con una sola red WiFi inteligente y roaming automático.',
        ],
        'equipment' => [
            'name' => 'Equipos de cómputo',
            'tiers' => ['actualizacion-basica' => 6500, 'actualizacion-avanzada' => 10500, 'administrativo' => 15500, 'multitarea' => 23000, 'alto-rendimiento' => 32000],
            'monthly' => [],
            'note' => 'Descuento por volumen aplicado sobre integración y configuración. Precios sujetos a existencia: la memoria RAM y los SSD han subido mucho en 2026 y confirmamos el precio al cotizar.',
        ],
        'printers' => [
            'name' => 'Impresoras y periféricos',
            'tiers' => ['instalacion' => 350, 'red' => 500, 'diagnostico' => 600],
            'monthly' => [],
            'note' => 'Sujeto a existencia, marca, modelo y requerimientos del cliente.',
        ],
        'support' => [
            'name' => 'Soporte técnico',
            'tiers' => ['diagnostico' => 350, 'mantenimiento' => 600, 'impresora' => 350, 'correo' => 250, 'optimizacion' => 800, 'especializado' => 1200],
            'monthly' => [],
            'note' => '',
        ],
        'automation' => [
            'name' => 'Automatización e integración',
            'tiers' => ['basica' => 7500, 'reportes' => 15000, 'apis' => 25000, 'sistemas' => 35000],
            'monthly' => [],
            'note' => '',
        ],
        'chatbot' => [
            'name' => 'Chatbots y asistentes digitales',
            'tiers' => ['basico' => 8000, 'comercial' => 15000, 'avanzado' => 28000],
            'monthly' => [],
            'note' => '',
        ],
    ];

    /** Desde N equipos → % de descuento. */
    private const VOLUME_DISCOUNTS = [[1, 0], [3, 5], [6, 8], [11, 10], [21, 15]];

    public static function defaults(): array
    {
        $services = [];
        foreach (self::SERVICES as $id => $s) {
            $services[] = [
                'id' => $id,
                'tiers' => self::pairs($s['tiers']),
                'monthly' => self::pairs($s['monthly']),
                'note' => $s['note'],
            ];
        }

        return [
            'services' => $services,
            'volumeDiscounts' => array_map(fn ($d) => ['minQty' => $d[0], 'percent' => $d[1]], self::VOLUME_DISCOUNTS),
        ];
    }

    /**
     * Completa una sección guardada con los valores por defecto, sin perder lo editado:
     * servicios u opciones nuevos toman su precio sugerido; ids que ya no existen se
     * descartan. Una configuración sin `quoter` recibe los valores por defecto completos.
     * No lanza errores: lo que no tenga forma válida se reemplaza por el valor sugerido.
     */
    public static function merge(mixed $saved): array
    {
        $saved = is_array($saved) ? $saved : [];
        $savedServices = self::indexById($saved['services'] ?? null);

        $services = [];
        foreach (self::defaults()['services'] as $def) {
            $prev = $savedServices[$def['id']] ?? [];
            $prevTiers = self::indexById($prev['tiers'] ?? null);
            $prevMonthly = self::indexById($prev['monthly'] ?? null);
            $services[] = [
                'id' => $def['id'],
                'tiers' => array_map(fn ($t) => ['id' => $t['id'], 'price' => self::storedPrice($prevTiers[$t['id']]['price'] ?? null, $t['price'])], $def['tiers']),
                'monthly' => array_map(fn ($m) => ['id' => $m['id'], 'price' => self::storedPrice($prevMonthly[$m['id']]['price'] ?? null, $m['price'])], $def['monthly']),
                'note' => is_string($prev['note'] ?? null) ? Js::clean($prev['note'], self::MAX_NOTE) : $def['note'],
            ];
        }

        $discounts = self::defaults()['volumeDiscounts'];
        if (is_array($saved['volumeDiscounts'] ?? null) && array_is_list($saved['volumeDiscounts'])) {
            try {
                $discounts = self::validateDiscounts($saved['volumeDiscounts']);
            } catch (StoreError) {
                // se quedan los sugeridos
            }
        }

        return ['services' => $services, 'volumeDiscounts' => $discounts];
    }

    /**
     * Valida lo enviado desde el panel. Sin `quoter` en la petición se conserva lo
     * anterior (así otras pantallas pueden guardar sin conocer esta sección).
     */
    public static function validate(mixed $input, mixed $previous): array
    {
        $base = self::merge($previous);
        if ($input === null || $input === Js::UNDEFINED) {
            return $base;
        }
        if (! is_array($input)) {
            throw new StoreError('Cotizador: datos inválidos.');
        }

        $incoming = self::indexById($input['services'] ?? null);
        $services = [];
        foreach ($base['services'] as $svc) {
            $in = $incoming[$svc['id']] ?? null;
            if ($in === null) {
                $services[] = $svc;

                continue;
            }
            $name = self::SERVICES[$svc['id']]['name'];
            $inTiers = self::indexById($in['tiers'] ?? null);
            $inMonthly = self::indexById($in['monthly'] ?? null);
            $tiers = [];
            foreach ($svc['tiers'] as $i => $t) {
                $tiers[] = ['id' => $t['id'], 'price' => array_key_exists($t['id'], $inTiers)
                    ? self::price(Js::get($inTiers[$t['id']], 'price'), "Cotizador, {$name}: precio de la opción ".($i + 1))
                    : $t['price']];
            }
            $monthly = [];
            foreach ($svc['monthly'] as $i => $m) {
                $monthly[] = ['id' => $m['id'], 'price' => array_key_exists($m['id'], $inMonthly)
                    ? self::price(Js::get($inMonthly[$m['id']], 'price'), "Cotizador, {$name}: mensualidad ".($i + 1))
                    : $m['price']];
            }
            $services[] = [
                'id' => $svc['id'],
                'tiers' => $tiers,
                'monthly' => $monthly,
                'note' => array_key_exists('note', $in) ? Js::clean($in['note'], self::MAX_NOTE) : $svc['note'],
            ];
        }

        $discounts = $base['volumeDiscounts'];
        if (array_key_exists('volumeDiscounts', $input)) {
            if (! is_array($input['volumeDiscounts']) || ! array_is_list($input['volumeDiscounts'])) {
                throw new StoreError('Cotizador: la tabla de descuentos por volumen no es válida.');
            }
            $discounts = self::validateDiscounts($input['volumeDiscounts']);
        }

        return ['services' => $services, 'volumeDiscounts' => $discounts];
    }

    private static function validateDiscounts(array $rows): array
    {
        if (count($rows) > self::MAX_DISCOUNT_ROWS) {
            throw new StoreError('Cotizador: usa como máximo '.self::MAX_DISCOUNT_ROWS.' escalones de descuento.');
        }
        $out = [];
        foreach ($rows as $i => $row) {
            $n = $i + 1;
            $row = is_array($row) ? $row : [];
            $out[] = [
                'minQty' => self::intIn(Js::get($row, 'minQty'), 1, 9999, "Descuento por volumen, escalón {$n}: equipos"),
                'percent' => self::intIn(Js::get($row, 'percent'), 0, self::MAX_DISCOUNT, "Descuento por volumen, escalón {$n}: porcentaje"),
            ];
        }
        usort($out, fn ($a, $b) => $a['minQty'] <=> $b['minQty']);
        if (count(array_unique(array_column($out, 'minQty'))) !== count($out)) {
            throw new StoreError('Descuento por volumen: hay dos escalones que empiezan en la misma cantidad de equipos.');
        }

        return $out;
    }

    private static function price(mixed $v, string $label): int
    {
        return self::intIn($v, 0, self::MAX_PRICE, $label);
    }

    private static function intIn(mixed $v, int $min, int $max, string $label): int
    {
        $n = Js::number($v);
        if (! is_finite($n) || $n < $min || $n > $max) {
            throw new StoreError("{$label}: debe ser un número entre {$min} y {$max}.");
        }

        return (int) round($n);
    }

    private static function storedPrice(mixed $v, int $fallback): int
    {
        return Js::isFiniteNumber($v) && $v >= 0 && $v <= self::MAX_PRICE ? (int) round((float) $v) : $fallback;
    }

    /** @param array<string,int> $map */
    private static function pairs(array $map): array
    {
        $out = [];
        foreach ($map as $id => $price) {
            $out[] = ['id' => (string) $id, 'price' => $price];
        }

        return $out;
    }

    /** Lista [{id, …}] → [id => elemento]; ignora lo que no tenga id de texto. */
    private static function indexById(mixed $list): array
    {
        $out = [];
        if (! is_array($list) || ! array_is_list($list)) {
            return $out;
        }
        foreach ($list as $item) {
            if (is_array($item) && is_string($item['id'] ?? null) && ! isset($out[$item['id']])) {
                $out[$item['id']] = $item;
            }
        }

        return $out;
    }
}
