<?php

namespace App\Services\Store;

/**
 * Configuración inicial de la tienda (port de server/store/defaults.js).
 * Se guarda en store_settings la primera vez; después se edita desde /admin/tienda.
 * Precios de tarjetas NFC: finales, IVA incluido (src/data/nfc.ts).
 *
 * IMPORTANTE: tarifas de envío y coordenadas de origen son VALORES INICIALES
 * para que DASTI los ajuste en el panel antes de publicar.
 */
final class Defaults
{
    private static function nfcVariants(int $lista, int $imprimimos, int $disenamos): array
    {
        return [
            ['id' => 'lista', 'label' => 'Lista para usar', 'price' => $lista],
            ['id' => 'imprimimos', 'label' => 'Imprimimos tu diseño', 'price' => $imprimimos],
            ['id' => 'disenamos', 'label' => 'Diseñamos para ti', 'price' => $disenamos],
        ];
    }

    public static function config(): array
    {
        return [
            'version' => 1,
            'updatedAt' => null,
            'store' => [
                'enabled' => true,
                'notice' => '',
            ],
            'payments' => [
                'mercadoPago' => [
                    'enabled' => true,
                    'percent' => 3.49,
                    'fixed' => 4,
                    'ivaPct' => 16,
                    'passToCustomer' => false,
                    'maxInstallments' => 1,
                    'statementDescriptor' => 'DASTI',
                ],
            ],
            'shipping' => [
                'origin' => ['lat' => 18.8817, 'lng' => -99.1772, 'label' => 'Jiutepec, Morelos'],
                'roadFactor' => 1.3,
                'freeOver' => 0,
                'freeOverAppliesToNational' => false,
                'pickup' => [
                    'enabled' => true,
                    'label' => 'Recoger con DASTI',
                    'instructions' => 'Coordinamos contigo día, hora y punto de entrega en Jiutepec o Cuernavaca después de tu pago.',
                ],
                'delivery' => [
                    'enabled' => true,
                    'label' => 'Entrega a domicilio (Morelos)',
                ],
                'tiers' => [
                    ['upToKm' => 12, 'cost' => 0, 'label' => 'Zona local'],
                    ['upToKm' => 25, 'cost' => 60, 'label' => 'Zona metropolitana'],
                    ['upToKm' => 50, 'cost' => 120, 'label' => 'Morelos centro'],
                ],
                'national' => [
                    'enabled' => true,
                    'label' => 'Envío nacional por paquetería',
                    'cost' => 180,
                    'eta' => '3 a 6 días hábiles tras la producción',
                ],
                'zones' => [
                    ['id' => 'cuernavaca', 'name' => 'Cuernavaca', 'lat' => 18.9242, 'lng' => -99.2216],
                    ['id' => 'jiutepec', 'name' => 'Jiutepec', 'lat' => 18.8817, 'lng' => -99.1772],
                    ['id' => 'temixco', 'name' => 'Temixco', 'lat' => 18.8517, 'lng' => -99.2236],
                    ['id' => 'emiliano-zapata', 'name' => 'Emiliano Zapata', 'lat' => 18.8436, 'lng' => -99.1836],
                    ['id' => 'xochitepec', 'name' => 'Xochitepec', 'lat' => 18.78, 'lng' => -99.23],
                    ['id' => 'tepoztlan', 'name' => 'Tepoztlán', 'lat' => 18.9853, 'lng' => -99.0997],
                    ['id' => 'huitzilac', 'name' => 'Huitzilac', 'lat' => 19.0283, 'lng' => -99.2669],
                    ['id' => 'yautepec', 'name' => 'Yautepec', 'lat' => 18.8833, 'lng' => -99.0667],
                    ['id' => 'cuautla', 'name' => 'Cuautla', 'lat' => 18.8125, 'lng' => -98.955],
                    ['id' => 'jojutla', 'name' => 'Jojutla', 'lat' => 18.6153, 'lng' => -99.18],
                ],
            ],
            'coupons' => [
                [
                    'code' => 'BIENVENIDA10',
                    'label' => '10% en tu primera compra',
                    'type' => 'percent',
                    'value' => 10,
                    'auto' => false,
                    'minSubtotal' => 0,
                    'productIds' => [],
                    'startsAt' => '',
                    'endsAt' => '',
                    'maxUses' => 0,
                    'perCustomer' => 1,
                    'accountOnly' => true,
                    'firstOrderOnly' => true,
                    'active' => false,
                ],
            ],
            'products' => [
                [
                    'id' => 'nfc-individual',
                    'category' => 'Tarjetas NFC',
                    'name' => 'Tarjeta NFC individual',
                    'summary' => '1 tarjeta NFC + QR personalizado con su soporte de madera.',
                    'includes' => ['NFC + QR funcional', 'Configuración inicial incluida', '1 soporte de madera'],
                    'image' => '/img/products/nfc/3d/google-maps-modelo-01.webp',
                    'active' => true,
                    'sellOnline' => true,
                    'maxQty' => 10,
                    'variants' => self::nfcVariants(449, 479, 499),
                ],
                [
                    'id' => 'nfc-impulso',
                    'category' => 'Tarjetas NFC',
                    'name' => 'Combo Impulso',
                    'summary' => '2 tarjetas NFC + QR. Tú eliges para qué usar cada una.',
                    'includes' => ['2 tarjetas NFC + QR', 'Configuración inicial incluida', '2 soportes de madera'],
                    'image' => '/img/products/nfc/3d/instagram-modelo-01.webp',
                    'active' => true,
                    'sellOnline' => true,
                    'maxQty' => 10,
                    'variants' => self::nfcVariants(799, 849, 899),
                ],
                [
                    'id' => 'nfc-conecta',
                    'category' => 'Tarjetas NFC',
                    'name' => 'Combo Conecta',
                    'summary' => '4 tarjetas NFC + QR para redes, WhatsApp, Google Maps o web.',
                    'includes' => ['4 tarjetas NFC + QR', 'Configuración inicial incluida', '4 soportes de madera'],
                    'image' => '/img/products/nfc/3d/whatsapp-modelo-01.webp',
                    'active' => true,
                    'sellOnline' => true,
                    'maxQty' => 10,
                    'variants' => self::nfcVariants(1499, 1599, 1699),
                ],
                [
                    'id' => 'nfc-presencia-total',
                    'category' => 'Tarjetas NFC',
                    'name' => 'Combo Presencia Total',
                    'summary' => '6 tarjetas NFC + QR con funciones distintas para tu negocio.',
                    'includes' => ['6 tarjetas NFC + QR', 'Configuración inicial incluida', '6 soportes de madera'],
                    'image' => '/img/products/nfc/3d/menu-digital-modelo-01.webp',
                    'active' => true,
                    'sellOnline' => true,
                    'maxQty' => 10,
                    'variants' => self::nfcVariants(2099, 2249, 2399),
                ],
            ],
            // Precios del cotizador de servicios (/cotizador)
            'quoter' => QuoterCatalog::defaults(),
        ];
    }
}
