<?php

namespace Tests\Feature;

use App\Mail\PlainMessage;
use Illuminate\Support\Facades\Mail;
use Tests\TestCase;

class ContactTest extends TestCase
{
    private array $valid = [
        'name' => 'Ana López', 'company' => 'Café <Centro>', 'phone' => '7771234567', 'email' => 'ana@example.com',
        'service' => 'Desarrollo web', 'message' => "Hola,\nquiero una página.", 'website_url' => '',
    ];

    public function test_sends_mail_with_same_texts(): void
    {
        Mail::fake();
        $this->postJson('/api/contact', $this->valid)->assertOk()->assertExactJson(['ok' => true, 'message' => 'Mensaje enviado correctamente']);
        Mail::assertSent(PlainMessage::class, function (PlainMessage $m) {
            return $m->hasTo('dasti@example.test')
                && $m->hasReplyTo('ana@example.com')
                && $m->subjectLine === 'Nuevo mensaje desde el sitio web de DASTI'
                && str_contains($m->body, "Nombre: Ana López\nEmpresa: Café Centro\nTeléfono: 7771234567")
                && str_contains($m->body, "Mensaje:\nHola,\nquiero una página.")
                && str_contains($m->htmlBody, 'Nuevo mensaje desde dasti.cloud');
        });
    }

    public function test_honeypot_is_silently_accepted(): void
    {
        Mail::fake();
        $this->postJson('/api/contact', ['website_url' => 'http://spam'] + $this->valid)->assertOk()->assertJsonPath('ok', true);
        Mail::assertNothingSent();
    }

    public function test_validation_messages(): void
    {
        Mail::fake();
        $this->postJson('/api/contact', ['name' => ' <> '] + $this->valid)->assertStatus(400)->assertExactJson(['ok' => false, 'message' => 'El nombre es requerido.']);
        $this->postJson('/api/contact', ['phone' => '', 'email' => ''] + $this->valid)->assertStatus(400)
            ->assertJsonPath('message', 'Proporciona un teléfono o correo para contactarte.');
        $this->postJson('/api/contact', ['message' => '   '] + $this->valid)->assertStatus(400)->assertJsonPath('message', 'El mensaje es requerido.');
        // sin cabecera Accept también responde JSON
        $this->call('POST', '/api/contact', [], [], [], ['CONTENT_TYPE' => 'application/json'], '{}')
            ->assertStatus(400)->assertExactJson(['ok' => false, 'message' => 'El nombre es requerido.']);
        Mail::assertNothingSent();
    }

    public function test_mail_failure_returns_500(): void
    {
        Mail::shouldReceive('to')->andThrow(new \RuntimeException('SMTP caído'));
        $this->postJson('/api/contact', $this->valid)->assertStatus(500)
            ->assertExactJson(['ok' => false, 'message' => 'No se pudo enviar el mensaje. Intenta de nuevo o contáctanos por WhatsApp.']);
    }

    public function test_rate_limit_and_json_errors(): void
    {
        Mail::fake();
        for ($i = 0; $i < 10; $i++) {
            $this->postJson('/api/contact', $this->valid)->assertOk();
        }
        $this->postJson('/api/contact', $this->valid)->assertStatus(429)->assertExactJson(['ok' => false, 'message' => 'Demasiadas solicitudes. Intenta más tarde.']);
        $this->get('/api/no-existe')->assertStatus(404)->assertExactJson(['ok' => false, 'message' => 'Ruta no encontrada.']);
        $this->get('/api/contact')->assertStatus(404)->assertJsonPath('ok', false); // como Express: sólo POST
    }

    public function test_cors_for_dev_origin(): void
    {
        $this->call('OPTIONS', '/api/store/config', [], [], [], ['HTTP_ORIGIN' => 'http://localhost:5180', 'HTTP_ACCESS_CONTROL_REQUEST_METHOD' => 'GET'])
            ->assertHeader('Access-Control-Allow-Origin', 'http://localhost:5180');
        $r = $this->call('OPTIONS', '/api/store/config', [], [], [], ['HTTP_ORIGIN' => 'https://evil.test', 'HTTP_ACCESS_CONTROL_REQUEST_METHOD' => 'GET']);
        $this->assertNotSame('https://evil.test', $r->headers->get('Access-Control-Allow-Origin'));
    }
}
