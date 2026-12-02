<?php

namespace App\Services\Store;

use App\Exceptions\StoreError;
use App\Support\Js;

/** Facturación (CFDI 4.0): ticket o factura con datos fiscales validados. */
class Billing
{
    public const REGIMENES = [
        '601' => 'General de Ley Personas Morales',
        '603' => 'Personas Morales con Fines no Lucrativos',
        '605' => 'Sueldos y Salarios e Ingresos Asimilados a Salarios',
        '606' => 'Arrendamiento',
        '612' => 'Personas Físicas con Actividades Empresariales y Profesionales',
        '616' => 'Sin obligaciones fiscales',
        '621' => 'Incorporación Fiscal',
        '625' => 'Plataformas Tecnológicas',
        '626' => 'Régimen Simplificado de Confianza',
    ];

    public const USOS_CFDI = [
        'G01' => 'Adquisición de mercancías',
        'G03' => 'Gastos en general',
        'S01' => 'Sin efectos fiscales',
        'CP01' => 'Pagos',
    ];

    public const RFC_RE = '/^([A-ZÑ&]{3,4})\d{6}([A-Z\d]{3})$/u';

    /** Devuelve ['mode'=>'ticket'] o ['mode'=>'invoice', ...] o lanza StoreError. */
    public static function parse(mixed $raw, string $customerEmail): array
    {
        if (! is_array($raw) || ($raw['mode'] ?? null) !== 'invoice') {
            return ['mode' => 'ticket'];
        }
        $rfc = preg_replace('/\s|-/u', '', mb_strtoupper(Js::clean($raw['rfc'] ?? null, 13)));
        $name = mb_strtoupper(Js::clean($raw['name'] ?? null, 200));
        $regimenRaw = $raw['regimen'] ?? '';
        $regimen = Js::trim(is_scalar($regimenRaw) ? (string) $regimenRaw : '');
        $zip = Js::clean($raw['zip'] ?? null, 5);
        $usoCfdi = mb_strtoupper(Js::clean($raw['usoCfdi'] ?? null, 4));
        $emailRaw = $raw['email'] ?? null;
        $email = strtolower(Js::clean(($emailRaw !== null && $emailRaw !== '') ? $emailRaw : $customerEmail, 120));

        if (! preg_match(self::RFC_RE, $rfc)) {
            throw new StoreError('Revisa tu RFC: debe tener 12 (empresa) o 13 (persona física) caracteres.');
        }
        if (mb_strlen($name) < 3) {
            throw new StoreError('Escribe tu nombre o razón social tal como aparece en tu Constancia de Situación Fiscal.');
        }
        if (! isset(self::REGIMENES[$regimen])) {
            throw new StoreError('Selecciona tu régimen fiscal.');
        }
        if (! preg_match('/^\d{5}$/', $zip)) {
            throw new StoreError('El código postal fiscal debe tener 5 dígitos.');
        }
        if (! isset(self::USOS_CFDI[$usoCfdi])) {
            throw new StoreError('Selecciona el uso de CFDI.');
        }
        if (! Js::isEmail($email)) {
            throw new StoreError('Escribe un correo válido para recibir tu factura.');
        }

        return [
            'mode' => 'invoice',
            'rfc' => $rfc,
            'name' => $name,
            'regimen' => $regimen,
            'regimenLabel' => self::REGIMENES[$regimen],
            'zip' => $zip,
            'usoCfdi' => $usoCfdi,
            'usoCfdiLabel' => self::USOS_CFDI[$usoCfdi],
            'email' => $email,
        ];
    }

    public static function maskRfc(?string $rfc): string
    {
        return $rfc ? mb_substr($rfc, 0, 4).'•••••'.mb_substr($rfc, -3) : '';
    }
}
