<?php

namespace App\Models;

use App\Support\Js;
use Illuminate\Foundation\Auth\User as Authenticatable;
use Illuminate\Support\Str;
use Laravel\Sanctum\HasApiTokens;

/**
 * Cliente de la tienda («Mi cuenta»). Id de texto CL-XXXXXXXXXXXX, igual que el API Node.
 */
class Customer extends Authenticatable
{
    use HasApiTokens;

    public $incrementing = false;

    protected $keyType = 'string';

    protected $dateFormat = 'Y-m-d H:i:s.v';

    protected $fillable = ['id', 'name', 'email', 'phone', 'password'];

    protected $hidden = ['password', 'legacy_salt', 'legacy_hash', 'verify_code_hash', 'reset_code_hash', 'remember_token'];

    protected function casts(): array
    {
        return [
            'password' => 'hashed',
            'email_verified_at' => 'datetime',
            'verify_code_expires_at' => 'datetime',
            'reset_code_expires_at' => 'datetime',
            'verify_code_tries' => 'integer',
            'reset_code_tries' => 'integer',
            'created_at' => 'datetime',
            'updated_at' => 'datetime',
        ];
    }

    public function getRememberTokenName()
    {
        return ''; // sin "remember me"
    }

    public static function newId(): string
    {
        return 'CL-'.strtoupper(bin2hex(random_bytes(6)));
    }

    public function orders()
    {
        return $this->hasMany(Order::class, 'account_id');
    }

    public function isVerified(): bool
    {
        return $this->email_verified_at !== null;
    }

    /** `profile(c)` del API Node. */
    public function profile(): array
    {
        return [
            'id' => $this->id,
            'name' => $this->name,
            'email' => $this->email,
            'phone' => (string) $this->phone,
            'emailVerified' => $this->isVerified(),
            'createdAt' => Js::iso($this->created_at),
        ];
    }

    /** Token Bearer de 30 días (Sanctum). */
    public function issueToken(): string
    {
        return $this->createToken('store', ['customer'], now()->addDays(30))->plainTextToken;
    }

    public static function normalizeEmail(string $email): string
    {
        return Str::lower($email);
    }
}
