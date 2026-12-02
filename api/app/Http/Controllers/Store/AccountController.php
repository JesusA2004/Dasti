<?php

namespace App\Http\Controllers\Store;

use App\Http\Controllers\Controller;
use App\Models\Customer;
use App\Models\Order;
use App\Services\Store\CodeService;
use App\Services\Store\OrderPresenter;
use App\Services\Store\StoreMailer;
use App\Support\Js;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Facades\Log;

/**
 * Cuentas de clientes (Mi cuenta) en /api/store/account (port de server/store/accounts.js).
 * Sesión: token Sanctum (Bearer, 30 días). Cambiar o restablecer la contraseña
 * revoca todos los tokens y entrega uno nuevo.
 */
class AccountController extends Controller
{
    private static function fail(int $status, string $message): JsonResponse
    {
        return StoreController::fail($status, $message);
    }

    private static function validPassword(mixed $p): bool
    {
        return is_string($p) && mb_strlen($p) >= 8 && mb_strlen($p) <= 128;
    }

    private static function badPhone(string $phone): bool
    {
        return $phone !== '' && strlen(preg_replace('/\D/', '', $phone)) < 10;
    }

    /** Verifica la contraseña (bcrypt, o scrypt heredado del API Node → se migra a bcrypt). */
    public static function checkPassword(Customer $c, string $password): bool
    {
        if ($c->password) {
            return Hash::check($password, $c->password);
        }
        if ($c->legacy_salt && $c->legacy_hash && function_exists('sodium_crypto_pwhash_scryptsalsa208sha256')) {
            // Node: crypto.scryptSync(password, salt, 64) con N=16384, r=8, p=1
            $hash = bin2hex(sodium_crypto_pwhash_scryptsalsa208sha256(64, $password, $c->legacy_salt, 524288, 33554432));
            if (hash_equals($c->legacy_hash, $hash)) {
                $c->forceFill(['password' => $password, 'legacy_salt' => null, 'legacy_hash' => null])->save();

                return true;
            }
        }

        return false;
    }

    private static function customer(Request $request): Customer
    {
        return $request->attributes->get('customer');
    }

    /** Revoca todas las sesiones y entrega un token nuevo. */
    private static function rotateTokens(Customer $c): string
    {
        $c->tokens()->delete();

        return $c->issueToken();
    }

    public function register(Request $request): JsonResponse
    {
        $b = $request->json()->all();
        $name = Js::clean($b['name'] ?? null, 100);
        $email = strtolower(Js::clean($b['email'] ?? null, 120));
        $phone = Js::clean($b['phone'] ?? null, 30);
        $password = $b['password'] ?? null;
        if (mb_strlen($name) < 3) {
            return self::fail(400, 'Escribe tu nombre completo.');
        }
        if (! Js::isEmail($email)) {
            return self::fail(400, 'Escribe un correo válido.');
        }
        if (self::badPhone($phone)) {
            return self::fail(400, 'Escribe un teléfono de 10 dígitos.');
        }
        if (! self::validPassword($password)) {
            return self::fail(400, 'Tu contraseña debe tener al menos 8 caracteres.');
        }
        if (Customer::where('email', $email)->exists()) {
            return self::fail(409, 'Ya existe una cuenta con ese correo. Inicia sesión o recupera tu contraseña.');
        }
        $customer = new Customer;
        $customer->forceFill([
            'id' => Customer::newId(),
            'name' => $name,
            'email' => $email,
            'phone' => $phone,
            'password' => $password,
        ])->save();

        $codeSent = false;
        try {
            $codeSent = StoreMailer::sendCode($customer, 'verify');
        } catch (\Throwable $e) {
            Log::error('[account] verify mail: '.$e->getMessage());
        }

        return response()->json(['ok' => true, 'token' => $customer->issueToken(), 'customer' => $customer->profile(), 'codeSent' => $codeSent]);
    }

    public function login(Request $request): JsonResponse
    {
        $b = $request->json()->all();
        $email = strtolower(Js::clean($b['email'] ?? null, 120));
        $password = is_string($b['password'] ?? null) ? $b['password'] : '';
        $c = $email !== '' ? Customer::where('email', $email)->first() : null;
        // Mismo mensaje y costo de cómputo exista o no la cuenta
        $ok = $c ? self::checkPassword($c, $password) : (Hash::make($password) && false);
        if (! $ok) {
            return self::fail(401, 'Correo o contraseña incorrectos.');
        }

        return response()->json(['ok' => true, 'token' => $c->issueToken(), 'customer' => $c->profile()]);
    }

    public function me(Request $request): JsonResponse
    {
        return response()->json(['ok' => true, 'customer' => self::customer($request)->profile(), 'canVerify' => StoreMailer::available()])
            ->header('Cache-Control', 'no-store');
    }

    public function updateMe(Request $request): JsonResponse
    {
        $c = self::customer($request);
        $b = $request->json()->all();
        $name = Js::clean($b['name'] ?? null, 100);
        $phone = Js::clean($b['phone'] ?? null, 30);
        if (mb_strlen($name) < 3) {
            return self::fail(400, 'Escribe tu nombre completo.');
        }
        if (self::badPhone($phone)) {
            return self::fail(400, 'Escribe un teléfono de 10 dígitos.');
        }
        $c->name = $name;
        $c->phone = $phone;
        $rotate = false;
        if (array_key_exists('newPassword', $b)) {
            $current = $b['currentPassword'] ?? '';
            if (! self::checkPassword($c, is_scalar($current) ? (string) $current : '')) {
                return self::fail(400, 'Tu contraseña actual no es correcta.');
            }
            if (! self::validPassword($b['newPassword'])) {
                return self::fail(400, 'La nueva contraseña debe tener al menos 8 caracteres.');
            }
            $c->password = $b['newPassword'];
            $c->legacy_salt = null;
            $c->legacy_hash = null;
            $rotate = true; // cierra otras sesiones
        }
        $c->save();
        $token = $rotate ? self::rotateTokens($c) : (string) $request->bearerToken();

        return response()->json(['ok' => true, 'customer' => $c->profile(), 'token' => $token]);
    }

    public function sendVerify(Request $request): JsonResponse
    {
        $c = self::customer($request);
        if ($c->isVerified()) {
            return response()->json(['ok' => true, 'alreadyVerified' => true]);
        }
        try {
            if (! StoreMailer::sendCode($c, 'verify')) {
                return self::fail(503, 'Por ahora no podemos enviar correos. Escríbenos por WhatsApp.');
            }

            return response()->json(['ok' => true]);
        } catch (\Throwable $e) {
            Log::error('[account] verify mail: '.$e->getMessage());

            return self::fail(502, 'No pudimos enviar el código. Intenta de nuevo.');
        }
    }

    public function verify(Request $request): JsonResponse
    {
        $c = self::customer($request);
        if (! CodeService::check($c, 'verify', $request->json('code'))) {
            return self::fail(400, 'El código no es correcto o ya venció.');
        }
        $c->email_verified_at = now();
        CodeService::clear($c, 'verify');
        $c->save();

        return response()->json(['ok' => true, 'customer' => $c->profile()]);
    }

    public function forgot(Request $request): JsonResponse
    {
        $email = strtolower(Js::clean($request->json('email'), 120));
        if (! Js::isEmail($email)) {
            return self::fail(400, 'Escribe un correo válido.');
        }
        if (! StoreMailer::available()) {
            return self::fail(503, 'Por ahora no podemos enviar correos. Escríbenos por WhatsApp y te ayudamos.');
        }
        $c = Customer::where('email', $email)->first();
        if ($c) {
            try {
                StoreMailer::sendCode($c, 'reset');
            } catch (\Throwable $e) {
                Log::error('[account] reset mail: '.$e->getMessage());
            }
        }

        // Misma respuesta exista o no la cuenta
        return response()->json(['ok' => true]);
    }

    public function reset(Request $request): JsonResponse
    {
        $b = $request->json()->all();
        $email = strtolower(Js::clean($b['email'] ?? null, 120));
        $c = $email !== '' ? Customer::where('email', $email)->first() : null;
        if (! $c || ! CodeService::check($c, 'reset', $b['code'] ?? null)) {
            return self::fail(400, 'El código no es correcto o ya venció.');
        }
        if (! self::validPassword($b['password'] ?? null)) {
            return self::fail(400, 'Tu contraseña debe tener al menos 8 caracteres.');
        }
        $c->password = $b['password'];
        $c->legacy_salt = null;
        $c->legacy_hash = null;
        if (! $c->isVerified()) {
            $c->email_verified_at = now(); // recibió el código en ese correo
        }
        CodeService::clear($c, 'reset');
        $c->save();

        return response()->json(['ok' => true, 'token' => self::rotateTokens($c), 'customer' => $c->profile()]);
    }

    public function orders(Request $request): JsonResponse
    {
        $c = self::customer($request);
        $orders = Order::query()
            ->where(function ($q) use ($c) {
                $q->where('account_id', $c->id);
                if ($c->isVerified()) {
                    $q->orWhere('customer_email', $c->email);
                }
            })
            ->where(fn ($q) => $q->where('status', '!=', 'pending')->orWhere('created_at', '>', now()->subDay()))
            ->orderByDesc('created_at')
            ->limit(100)
            ->get()
            ->map(fn (Order $o) => [...OrderPresenter::publicOrder($o), 'key' => $o->key])
            ->all();

        return response()->json(['ok' => true, 'orders' => $orders])->header('Cache-Control', 'no-store');
    }
}
