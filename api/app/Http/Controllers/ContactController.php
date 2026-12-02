<?php

namespace App\Http\Controllers;

use App\Mail\PlainMessage;
use App\Support\Js;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Log;
use Illuminate\Support\Facades\Mail;

/** POST /api/contact — formulario de contacto del sitio (port de server/server.js). */
class ContactController extends Controller
{
    private static function sanitize(mixed $v): string
    {
        return Js::clean($v, 1000);
    }

    private static function now(): string
    {
        return Js::mxDate(null, \IntlDateFormatter::FULL);
    }

    private static function buildText(array $d): string
    {
        $lines = ['Nuevo mensaje desde dasti.cloud', 'Fecha: '.self::now(), '', "Nombre: {$d['name']}"];
        if ($d['company']) {
            $lines[] = "Empresa: {$d['company']}";
        }
        if ($d['phone']) {
            $lines[] = "Teléfono: {$d['phone']}";
        }
        if ($d['email']) {
            $lines[] = "Correo: {$d['email']}";
        }
        if ($d['service']) {
            $lines[] = "Servicio de interés: {$d['service']}";
        }
        array_push($lines, '', "Mensaje:\n{$d['message']}", '', 'Origen: Formulario web DASTI · dasti.cloud');

        return implode("\n", $lines);
    }

    private static function buildHtml(array $d): string
    {
        $now = e(self::now());
        $row = fn (string $label, string $value) => $value !== ''
            ? '<div class="field"><div class="label">'.$label.'</div><div class="value">'.e($value).'</div></div>'
            : '';

        return <<<HTML
<!DOCTYPE html>
<html lang="es">
<head>
<meta charset="UTF-8">
<style>
  body{font-family:Arial,sans-serif;background:#f1f5f9;margin:0;padding:24px}
  .wrap{max-width:600px;margin:0 auto;background:#fff;border-radius:12px;overflow:hidden;box-shadow:0 2px 12px rgba(0,0,0,.1)}
  .hd{background:#0F172A;padding:28px 32px}
  .hd h1{color:#fff;margin:0;font-size:20px;font-weight:700}
  .hd p{color:#94a3b8;margin:6px 0 0;font-size:13px}
  .bd{padding:28px 32px}
  .field{margin-bottom:18px;padding-bottom:16px;border-bottom:1px solid #f1f5f9}
  .field:last-child{border-bottom:none;margin-bottom:0;padding-bottom:0}
  .label{font-size:11px;font-weight:700;text-transform:uppercase;letter-spacing:.08em;color:#94a3b8;margin-bottom:5px}
  .value{font-size:15px;color:#1e293b;white-space:pre-wrap;line-height:1.5}
  .ft{background:#f8fafc;padding:14px 32px;border-top:1px solid #e2e8f0;font-size:12px;color:#94a3b8}
</style>
</head>
<body>
<div class="wrap">
  <div class="hd">
    <h1>Nuevo mensaje desde dasti.cloud</h1>
    <p>Formulario de contacto &middot; {$now}</p>
  </div>
  <div class="bd">
    {$row('Nombre', $d['name'])}
    {$row('Empresa', $d['company'])}
    {$row('Teléfono', $d['phone'])}
    {$row('Correo', $d['email'])}
    {$row('Servicio de interés', $d['service'])}
    {$row('Mensaje', $d['message'])}
  </div>
  <div class="ft">Origen: Formulario web DASTI &middot; dasti.cloud</div>
</div>
</body>
</html>
HTML;
    }

    public function __invoke(Request $request): JsonResponse
    {
        $body = $request->json()->all();

        // Honeypot: los bots que llenan el campo oculto se aceptan y se descartan en silencio
        if (! empty($body['website_url'])) {
            return response()->json(['ok' => true, 'message' => 'Mensaje enviado correctamente']);
        }

        $d = [
            'name' => self::sanitize($body['name'] ?? null),
            'company' => self::sanitize($body['company'] ?? null),
            'phone' => self::sanitize($body['phone'] ?? null),
            'email' => self::sanitize($body['email'] ?? null),
            'service' => self::sanitize($body['service'] ?? null),
            'message' => self::sanitize($body['message'] ?? null),
        ];

        if ($d['name'] === '') {
            return response()->json(['ok' => false, 'message' => 'El nombre es requerido.'], 400);
        }
        if ($d['phone'] === '' && $d['email'] === '') {
            return response()->json(['ok' => false, 'message' => 'Proporciona un teléfono o correo para contactarte.'], 400);
        }
        if ($d['message'] === '') {
            return response()->json(['ok' => false, 'message' => 'El mensaje es requerido.'], 400);
        }

        try {
            $to = (string) config('store.mail_to') ?: (string) config('mail.from.address');
            Mail::to($to)->send(new PlainMessage(
                'Nuevo mensaje desde el sitio web de DASTI',
                self::buildText($d),
                self::buildHtml($d),
                $d['email'] !== '' && filter_var($d['email'], FILTER_VALIDATE_EMAIL) ? $d['email'] : null,
                'contact',
            ));

            return response()->json(['ok' => true, 'message' => 'Mensaje enviado correctamente']);
        } catch (\Throwable $e) {
            Log::error('[contact] Mail error: '.$e->getMessage());

            return response()->json(['ok' => false, 'message' => 'No se pudo enviar el mensaje. Intenta de nuevo o contáctanos por WhatsApp.'], 500);
        }
    }
}
