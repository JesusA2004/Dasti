<?php

namespace Tests\Feature\Store;

use App\Models\Customer;
use App\Models\Order;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Mail;
use Laravel\Sanctum\PersonalAccessToken;
use Tests\TestCase;

class AccountTest extends TestCase
{
    use RefreshDatabase;

    public function test_register_validation_and_duplicate(): void
    {
        $base = ['name' => 'Ana López', 'email' => 'ana@example.com', 'phone' => '7771234567', 'password' => 'clave-segura-1'];
        $cases = [
            [['name' => 'An'], 'Escribe tu nombre completo.'],
            [['email' => 'x@y'], 'Escribe un correo válido.'],
            [['phone' => '123'], 'Escribe un teléfono de 10 dígitos.'],
            [['password' => 'corta'], 'Tu contraseña debe tener al menos 8 caracteres.'],
        ];
        foreach ($cases as [$over, $msg]) {
            $this->postJson('/api/store/account/register', array_merge($base, $over))->assertStatus(400)->assertExactJson(['ok' => false, 'message' => $msg]);
        }
        $r = $this->postJson('/api/store/account/register', array_merge($base, ['email' => 'ANA@Example.com', 'phone' => '']))->assertOk();
        $r->assertJson(['ok' => true, 'codeSent' => false, 'customer' => ['name' => 'Ana López', 'email' => 'ana@example.com', 'phone' => '', 'emailVerified' => false]]);
        $this->assertMatchesRegularExpression('/^CL-[0-9A-F]{12}$/', $r->json('customer.id'));
        $this->assertMatchesRegularExpression('/^\d{4}-\d\d-\d\dT\d\d:\d\d:\d\d\.\d{3}Z$/', $r->json('customer.createdAt'));
        $this->postJson('/api/store/account/register', $base)->assertStatus(409)
            ->assertJsonPath('message', 'Ya existe una cuenta con ese correo. Inicia sesión o recupera tu contraseña.');
        // la contraseña se guarda con hash
        $this->assertNotSame('clave-segura-1', Customer::first()->password);
    }

    public function test_login_me_and_token_expiry(): void
    {
        [$token] = $this->register();
        $this->postJson('/api/store/account/login', ['email' => 'ana@example.com', 'password' => 'mala-clave'])->assertStatus(401)
            ->assertExactJson(['ok' => false, 'message' => 'Correo o contraseña incorrectos.']);
        $this->postJson('/api/store/account/login', ['email' => 'nadie@example.com', 'password' => 'x'])->assertStatus(401)
            ->assertExactJson(['ok' => false, 'message' => 'Correo o contraseña incorrectos.']);
        $login = $this->postJson('/api/store/account/login', ['email' => ' ANA@example.com ', 'password' => 'clave-segura-1'])->assertOk();

        $this->api('GET', '/api/store/account/me', [], $login->json('token'))->assertOk()
            ->assertHeaderContains('Cache-Control', 'no-store')
            ->assertJson(['ok' => true, 'canVerify' => false, 'customer' => ['email' => 'ana@example.com']]);
        $this->api('GET', '/api/store/account/me')->assertStatus(401)->assertExactJson(['ok' => false, 'message' => 'Inicia sesión para continuar.']);
        $this->api('GET', '/api/store/account/me', [], 'basura')->assertStatus(401);

        // vence a los 30 días
        $t = PersonalAccessToken::findToken($token);
        $this->assertEqualsWithDelta(30, now()->diffInDays($t->expires_at), 0.01);
        $this->travel(31)->days();
        $this->api('GET', '/api/store/account/me', [], $token)->assertStatus(401);
    }

    public function test_update_profile_and_password_revokes_sessions(): void
    {
        [$token] = $this->register();
        $other = $this->postJson('/api/store/account/login', ['email' => 'ana@example.com', 'password' => 'clave-segura-1'])->json('token');

        $this->api('PUT', '/api/store/account/me', ['name' => 'A', 'phone' => ''], $token)->assertStatus(400)->assertJsonPath('message', 'Escribe tu nombre completo.');
        $r = $this->api('PUT', '/api/store/account/me', ['name' => 'Ana María', 'phone' => '7779998888'], $token)->assertOk();
        $r->assertJsonPath('customer.phone', '7779998888')->assertJsonPath('token', $token);

        $this->api('PUT', '/api/store/account/me', ['name' => 'Ana María', 'phone' => '', 'currentPassword' => 'mala', 'newPassword' => 'nueva-clave-22'], $token)
            ->assertStatus(400)->assertJsonPath('message', 'Tu contraseña actual no es correcta.');
        $this->api('PUT', '/api/store/account/me', ['name' => 'Ana María', 'phone' => '', 'currentPassword' => 'clave-segura-1', 'newPassword' => 'corta'], $token)
            ->assertStatus(400)->assertJsonPath('message', 'La nueva contraseña debe tener al menos 8 caracteres.');
        $r = $this->api('PUT', '/api/store/account/me', ['name' => 'Ana María', 'phone' => '', 'currentPassword' => 'clave-segura-1', 'newPassword' => 'nueva-clave-22'], $token)->assertOk();
        $new = $r->json('token');
        $this->assertNotSame($token, $new);
        $this->api('GET', '/api/store/account/me', [], $token)->assertStatus(401);
        $this->api('GET', '/api/store/account/me', [], $other)->assertStatus(401);
        $this->api('GET', '/api/store/account/me', [], $new)->assertOk();
        $this->postJson('/api/store/account/login', ['email' => 'ana@example.com', 'password' => 'nueva-clave-22'])->assertOk();
    }

    public function test_email_verification_with_codes(): void
    {
        [$token] = $this->register();
        // sin SMTP: no se pueden enviar códigos
        $this->api('POST', '/api/store/account/verify/send', [], $token)->assertStatus(503)
            ->assertJsonPath('message', 'Por ahora no podemos enviar correos. Escríbenos por WhatsApp.');

        Mail::fake();
        config(['store.mail_enabled' => true]);
        $this->api('GET', '/api/store/account/me', [], $token)->assertJsonPath('canVerify', true);
        $this->api('POST', '/api/store/account/verify/send', [], $token)->assertOk()->assertExactJson(['ok' => true]);
        $code = $this->sentCode('ana@example.com');
        $this->assertNotNull($code);
        $c = Customer::first();
        $this->assertSame(hash('sha256', $code), $c->verify_code_hash); // sólo el hash

        $wrong = $code === '000000' ? '111111' : '000000';
        $this->api('POST', '/api/store/account/verify', ['code' => $wrong], $token)->assertStatus(400)
            ->assertExactJson(['ok' => false, 'message' => 'El código no es correcto o ya venció.']);
        $this->api('POST', '/api/store/account/verify', ['code' => " {$code} "], $token)->assertOk()->assertJsonPath('customer.emailVerified', true);
        $this->api('POST', '/api/store/account/verify/send', [], $token)->assertExactJson(['ok' => true, 'alreadyVerified' => true]);
    }

    public function test_codes_expire_and_allow_five_tries(): void
    {
        Mail::fake();
        config(['store.mail_enabled' => true]);
        [$token] = $this->register();
        $code = $this->sentCode('ana@example.com');
        $this->assertNotNull($code); // el registro envía el código
        $wrong = $code === '000000' ? '111111' : '000000';
        for ($i = 0; $i < 5; $i++) {
            $this->api('POST', '/api/store/account/verify', ['code' => $wrong], $token)->assertStatus(400);
        }
        $this->api('POST', '/api/store/account/verify', ['code' => $code], $token)->assertStatus(400);

        Mail::fake();
        $this->api('POST', '/api/store/account/verify/send', [], $token)->assertOk();
        $code = $this->sentCode('ana@example.com');
        $this->travel(16)->minutes();
        $this->api('POST', '/api/store/account/verify', ['code' => $code], $token)->assertStatus(400);
    }

    public function test_forgot_and_reset_password(): void
    {
        [$token] = $this->register();
        $this->postJson('/api/store/account/password/forgot', ['email' => 'x'])->assertStatus(400)->assertJsonPath('message', 'Escribe un correo válido.');
        $this->postJson('/api/store/account/password/forgot', ['email' => 'ana@example.com'])->assertStatus(503)
            ->assertJsonPath('message', 'Por ahora no podemos enviar correos. Escríbenos por WhatsApp y te ayudamos.');

        Mail::fake();
        config(['store.mail_enabled' => true]);
        // misma respuesta exista o no la cuenta
        $this->postJson('/api/store/account/password/forgot', ['email' => 'nadie@example.com'])->assertOk()->assertExactJson(['ok' => true]);
        Mail::assertNothingSent();
        $this->postJson('/api/store/account/password/forgot', ['email' => 'ana@example.com'])->assertOk()->assertExactJson(['ok' => true]);
        $code = $this->sentCode('ana@example.com');

        $this->postJson('/api/store/account/password/reset', ['email' => 'nadie@example.com', 'code' => $code, 'password' => 'otra-clave-33'])
            ->assertStatus(400)->assertJsonPath('message', 'El código no es correcto o ya venció.');
        $this->postJson('/api/store/account/password/reset', ['email' => 'ana@example.com', 'code' => $code, 'password' => 'corta'])
            ->assertStatus(400)->assertJsonPath('message', 'Tu contraseña debe tener al menos 8 caracteres.');
        // (ese intento consumió uno de 5, el código sigue sirviendo)
        $r = $this->postJson('/api/store/account/password/reset', ['email' => 'ana@example.com', 'code' => $code, 'password' => 'otra-clave-33'])->assertOk();
        $r->assertJsonPath('customer.emailVerified', true);
        $this->api('GET', '/api/store/account/me', [], $token)->assertStatus(401);
        $this->api('GET', '/api/store/account/me', [], $r->json('token'))->assertOk();
        // el código ya no se puede reutilizar
        $this->postJson('/api/store/account/password/reset', ['email' => 'ana@example.com', 'code' => $code, 'password' => 'otra-clave-44'])->assertStatus(400);
    }

    public function test_legacy_scrypt_password_is_accepted_and_migrated(): void
    {
        $salt = '0123456789abcdef0123456789abcdef';
        $c = new Customer;
        $c->forceFill([
            'id' => 'CL-AAAAAAAAAAAA', 'name' => 'Legado', 'email' => 'legado@example.com', 'phone' => '',
            // crypto.scryptSync('secreto-1', salt, 64) en Node
            'legacy_salt' => $salt,
            'legacy_hash' => '020923e7f6b15104544824ed2f5a899e69be40cc587a37a5904ed53e637253c65fde05cb0d763c6f2aef5bd5f05ed84a1174ab5007f9f7fada42270f53ddbb29',
        ])->save();
        $this->postJson('/api/store/account/login', ['email' => 'legado@example.com', 'password' => 'otra'])->assertStatus(401);
        $this->postJson('/api/store/account/login', ['email' => 'legado@example.com', 'password' => 'secreto-1'])->assertOk();
        $c->refresh();
        $this->assertNull($c->legacy_hash);
        $this->assertNotNull($c->password);
        $this->postJson('/api/store/account/login', ['email' => 'legado@example.com', 'password' => 'secreto-1'])->assertOk();
    }

    public function test_my_orders(): void
    {
        [$token, $id] = $this->register();
        $this->paidOrder(['id' => 'DST-MIA-0001', 'accountId' => $id, 'customer' => ['email' => 'otra@example.com']]);
        $this->paidOrder(['id' => 'DST-INV-0002']); // invitado con el mismo correo: sólo si está verificado
        $this->paidOrder(['id' => 'DST-OLD-0003', 'accountId' => $id, 'status' => 'pending', 'createdAt' => now()->subDays(2)->toISOString()]);
        $this->paidOrder(['id' => 'DST-NEW-0004', 'accountId' => $id, 'status' => 'pending']);
        $this->paidOrder(['id' => 'DST-AJE-0005', 'customer' => ['email' => 'zz@example.com']]);

        $r = $this->api('GET', '/api/store/account/orders', [], $token)->assertOk();
        $ids = collect($r->json('orders'))->pluck('id')->sort()->values()->all();
        $this->assertSame(['DST-MIA-0001', 'DST-NEW-0004'], $ids);
        $this->assertSame(str_repeat('ab', 12), $r->json('orders.0.key'));

        Customer::find($id)->forceFill(['email_verified_at' => now()])->save();
        $ids = collect($this->api('GET', '/api/store/account/orders', [], $token)->json('orders'))->pluck('id')->sort()->values()->all();
        $this->assertSame(['DST-INV-0002', 'DST-MIA-0001', 'DST-NEW-0004'], $ids);
        $this->assertSame(5, Order::count());
    }
}
